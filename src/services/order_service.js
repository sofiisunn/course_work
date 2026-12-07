import {createOrderInDatabase, getOrderStatus, updateOrderStatusInDatabase, deleteCancelledOrderInDatabase} from "../repositories/order_repository.js";
const MAX_QUANTITY = 2147483647;

// можливі статуси замовлення
const ORDER_STATUSES = new Set([
    "New",
    "In_Progress",
    "Shipped",
    "Delivered",
    "Cancelled"
]);

// дозволені переходи між статусами
const ALLOWED_TRANSITIONS = new Map([
    ["New", new Set(["In_Progress", "Cancelled"])],
    ["In_Progress", new Set(["Shipped", "Cancelled"])],
    ["Shipped", new Set(["Delivered"])],
    ["Delivered", new Set()],
    ["Cancelled", new Set()]
]);

// перевірка даних для оновлення статусу
async function validateStatusUpdate(orders_id, newStatus) {
    if (!Number.isInteger(orders_id) || orders_id <= 0) {
        throw new Error("orders_id is required and must be a positive integer");
    }

    if (!ORDER_STATUSES.has(newStatus)) {
        throw new Error("Invalid order status");
    }

    const order = await getOrderStatus(orders_id);

    if (!order) {
        throw new Error("Order not found");
    }

    const allowedStatuses = ALLOWED_TRANSITIONS.get(order.orders_status);

    if (!allowedStatuses || !allowedStatuses.has(newStatus)) {
        throw new Error("Invalid status transition");
    }

    return order;
}

// створення замовлення
export async function createOrder(orderData) {
    // перевірка вхідних даних
    if (!orderData || typeof orderData !== "object" || Array.isArray(orderData)) {
        throw new Error("orderData is required and must be an object");
    }

    const { customer_id, orders_delivery_address, items } = orderData;

    if (!Number.isInteger(customer_id) || customer_id <= 0) {
        throw new Error("customer_id is required and must be a positive integer");
    }

    if (!orders_delivery_address || typeof orders_delivery_address !== "string" || orders_delivery_address.trim() === "") {
        throw new Error("orders_delivery_address is required and must be a non-empty string");
    }

    if (!Array.isArray(items) || items.length === 0) {
        throw new Error("items is required and must be a non-empty array");
    }

    // перевірка кожного товару
    for (const item of items) {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            throw new Error("Each item is required and must be an object");
        }

        if (!Number.isInteger(item.product_id) || item.product_id <= 0) {
            throw new Error("Each item's product_id is required and must be a positive integer");
        }

        if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
            throw new Error("Each item's quantity is required and must be a positive integer");
        }
    }

    // об'єднання однакових товарів
    const itemsMap = new Map();

    for (const item of items) {
        if (itemsMap.has(item.product_id)) {
            itemsMap.set(item.product_id, itemsMap.get(item.product_id) + item.quantity);
        } else {
            itemsMap.set(item.product_id, item.quantity);
        }
    }

    // перевірка загальної кількості товарів
    for (const [product_id, quantity] of itemsMap) {
        if (quantity > MAX_QUANTITY) {
            throw new Error("Quantity for product with ID " + product_id + " exceeds the maximum allowed value");
        }
    }

    // створення замовлення в базі даних
    return createOrderInDatabase(
        customer_id,
        orders_delivery_address,
        itemsMap
    );
}

// оновлення статусу замовлення
export async function updateOrderStatus(orders_id, newStatus) {
    const order = await validateStatusUpdate(orders_id, newStatus);

    return updateOrderStatusInDatabase(
        orders_id,
        order.orders_status,
        newStatus
    );
}

// видалення скасованого замовлення
export async function deleteCancelledOrder(orders_id) {
    if (!Number.isInteger(orders_id) || orders_id <= 0) {
        throw new Error("orders_id is required and must be a positive integer");
    }

    return deleteCancelledOrderInDatabase(orders_id);
}