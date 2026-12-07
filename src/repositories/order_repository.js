import { prisma } from "../db.js";

// перевірка клієнта
async function checkCustomer(tx, customer_id) {
    const customer = await tx.customer.findUnique({
        where: {
            customer_id: customer_id,
            customer_deleted_at: null
        }
    });

    if (!customer) {
        throw new Error("Customer not found or deactivated");
    }
}

// отримання товарів
async function getProducts(tx, productIds) {
    const products = await tx.product.findMany({
        where: {
            product_id: {
                in: productIds
            }
        },
        select: {
            product_id: true,
            product_price: true,
            product_stock_quantity: true
        }
    });

    if (products.length !== productIds.length) {
        throw new Error("One or more products not found");
    }

    return products;
}

// перевірка залишків
function checkStock(products, itemsMap) {
    for (const product of products) {
        const quantity = itemsMap.get(product.product_id);

        if (quantity > product.product_stock_quantity) {
            throw new Error("Not enough stock for product with ID " + product.product_id);
        }
    }
}

// створення замовлення
async function insertOrder(tx, customer_id, address) {
    return tx.orders.create({
        data: {
            customer_id: customer_id,
            orders_delivery_address: address
        }
    });
}

// зменшення залишків
async function decreaseStock(tx, itemsMap) {
    for (const [product_id, quantity] of itemsMap) {
        const result = await tx.product.updateMany({
            where: {
                product_id: product_id,
                product_stock_quantity: {
                    gte: quantity
                }
            },
            data: {
                product_stock_quantity: {
                    decrement: quantity
                }
            }
        });

        if (result.count !== 1) {
            throw new Error("Not enough stock for product with ID " + product_id);
        }
    }
}

// створення позицій замовлення
async function insertOrderItems(tx, orderId, products, itemsMap) {
    const orderItems = products.map(product => ({
        orders_id: orderId,
        product_id: product.product_id,
        order_item_quantity: itemsMap.get(product.product_id),
        order_item_price: product.product_price
    }));

    await tx.order_item.createMany({
        data: orderItems
    });
}

// отримання замовлення за ID
async function getOrderById(orderId) {
    return prisma.orders.findUnique({
        where: {
            orders_id: orderId
        },
        include: {
            customer: true,
            order_item: {
                include: {
                    product: true
                }
            }
        }
    });
}

// транзакція створення замовлення
export async function createOrderInDatabase(customer_id, address, itemsMap) {
    const orderId = await prisma.$transaction(async (tx) => {
        await checkCustomer(tx, customer_id);

        const products = await getProducts(tx, [...itemsMap.keys()]);

        checkStock(products, itemsMap);

        const order = await insertOrder(tx, customer_id, address);

        await decreaseStock(tx, itemsMap);

        await insertOrderItems(tx, order.orders_id, products, itemsMap);

        return order.orders_id;
    });

    return getOrderById(orderId);
}

// отримання поточного статусу замовлення
export async function getOrderStatus(orders_id) {
    return prisma.orders.findUnique({
        where: {
            orders_id: orders_id
        },
        select: {
            orders_id: true,
            orders_status: true
        }
    });
}

// повернення товарів на склад
async function restoreStock(tx, orders_id) {
    const orderItems = await tx.order_item.findMany({
        where: {
            orders_id: orders_id
        },
        select: {
            product_id: true,
            order_item_quantity: true
        }
    });

    for (const item of orderItems) {
        await tx.product.update({
            where: {
                product_id: item.product_id
            },
            data: {
                product_stock_quantity: {
                    increment: item.order_item_quantity
                }
            }
        });
    }
}

// транзакція оновлення статусу замовлення
export async function updateOrderStatusInDatabase(orders_id, currentStatus, newStatus) {
    await prisma.$transaction(async (tx) => {
        const statusUpdate = await tx.orders.updateMany({
            where: {
                orders_id: orders_id,
                orders_status: currentStatus
            },
            data: {
                orders_status: newStatus
            }
        });

        if (statusUpdate.count !== 1) {
            throw new Error("Order status was changed by another user");
        }

        if (newStatus === "Cancelled") {
            await restoreStock(tx, orders_id);
        }
    });

    return getOrderById(orders_id);
}

// транзакція видалення замовлення
export async function deleteCancelledOrderInDatabase(orders_id) {
    return prisma.$transaction(async (tx) => {
        // отримання замовлення
        const order = await tx.orders.findUnique({
            where: {
                orders_id: orders_id
            },
            select: {
                orders_id: true,
                orders_status: true
            }
        });

        if (!order) {
            throw new Error("Order not found");
        }

        if (order.orders_status !== "Cancelled") {
            throw new Error("Only cancelled orders can be deleted");
        }

        // видалення замовлення
        const deletion = await tx.orders.deleteMany({
            where: {
                orders_id: orders_id,
                orders_status: "Cancelled"
            }
        });

        if (deletion.count !== 1) {
            throw new Error("Order was deleted or changed by another request");
        }

        return {
            orders_id: orders_id,
            message: "Order deleted successfully"
        };
    });
}