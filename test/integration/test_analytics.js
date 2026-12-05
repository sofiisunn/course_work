import { test, before, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";

import { prisma } from "../../src/db.js";
import { getTopProductsByRevenue } from "../../src/services/analytics_service.js";

assert.ok(process.env.DATABASE_URL, "DATABASE_URL is required");

let supplier;
let brand;
let customer;
let product;

const databaseName = new URL(process.env.DATABASE_URL).pathname.slice(1);

async function clearTestDatabase() {
    await prisma.$executeRaw`
        TRUNCATE TABLE
            review,
            product_category,
            order_item,
            orders,
            product,
            customer, 
            brand,
            supplier,
            category
        RESTART IDENTITY CASCADE
    `;
}

assert.equal(
    databaseName,
    "cosmetic_shop_test",
    "Tests must run against the test database"
);

before(clearTestDatabase);

beforeEach(async () => {
    supplier = await prisma.supplier.create({
        data: {
            supplier_name: "Test Supplier",
            supplier_phone_number: "+380000000001",
            supplier_email: "supplier@example.com"
        }
    });

    brand = await prisma.brand.create({
        data: {
            brand_title: "Test Brand",
            supplier_id: supplier.supplier_id
        }
    });

    customer = await prisma.customer.create({
        data: {
            customer_first_name: "Test",
            customer_last_name: "Customer",
            customer_email: "customer@example.com",
            customer_phone_number: "+380000000002",
            customer_birth_date: new Date("2000-01-01")
        }
    });

    product = await prisma.product.create({
        data: {
            brand_id: brand.brand_id,
            product_title: "Test Product",
            product_price: 100.00,
            product_volume_value: 100,
            product_volume_unit: "ml",
            product_stock_quantity: 10
        }
    });
});

test("should calculate top products by revenue", async () => {
    for (let i = 0; i < 5; i++) {
        const order = await prisma.orders.create({
            data: {
                customer_id: customer.customer_id,
                orders_status: "Delivered",
                orders_delivery_address: "Test Address"
            }
        });

        await prisma.order_item.create({
            data: {
                orders_id: order.orders_id,
                product_id: product.product_id,
                order_item_quantity: 1,
                order_item_price: 100
            }
        });
    }

    const products = await getTopProductsByRevenue();

    assert.equal(products.length, 1);
    assert.equal(products[0].product_title, "Test Product");
    assert.equal(products[0].brand_title, "Test Brand");
    assert.equal(Number(products[0].total_orders), 5);
    assert.equal(Number(products[0].total_quantity_sold), 5);
    assert.equal(Number(products[0].total_revenue), 500);
    assert.equal(Number(products[0].average_item_price), 100);
    assert.equal(Number(products[0].product_rank), 1);
});

test("should exclude products with fewer than 5 delivered orders", async () => {
    for (let i = 0; i < 4; i++) {
        const order = await prisma.orders.create({
            data: {
                customer_id: customer.customer_id,
                orders_status: "Delivered",
                orders_delivery_address: "Test Address"
            }
        });

        await prisma.order_item.create({
            data: {
                orders_id: order.orders_id,
                product_id: product.product_id,
                order_item_quantity: 1,
                order_item_price: 100
            }
        });
    }

    const products = await getTopProductsByRevenue();

    assert.equal(products.length, 0);
});

test("should exclude orders that are not delivered", async () => {
    for (let i = 0; i < 5; i++) {
        const order = await prisma.orders.create({
            data: {
                customer_id: customer.customer_id,
                orders_status: "New",
                orders_delivery_address: "Test Address"
            }
        });

        await prisma.order_item.create({
            data: {
                orders_id: order.orders_id,
                product_id: product.product_id,
                order_item_quantity: 1,
                order_item_price: 100
            }
        });
    }

    const products = await getTopProductsByRevenue();

    assert.equal(products.length, 0);
});

test("should rank products by revenue", async () => {
    const secondProduct = await prisma.product.create({
        data: {
            brand_id: brand.brand_id,
            product_title: "Second Product",
            product_price: 200,
            product_volume_value: 50,
            product_volume_unit: "ml",
            product_stock_quantity: 10
        }
    });

    for (let i = 0; i < 5; i++) {
        const firstOrder = await prisma.orders.create({
            data: {
                customer_id: customer.customer_id,
                orders_status: "Delivered",
                orders_delivery_address: "Test Address"
            }
        });

        await prisma.order_item.create({
            data: {
                orders_id: firstOrder.orders_id,
                product_id: product.product_id,
                order_item_quantity: 1,
                order_item_price: 100
            }
        });

        const secondOrder = await prisma.orders.create({
            data: {
                customer_id: customer.customer_id,
                orders_status: "Delivered",
                orders_delivery_address: "Test Address"
            }
        });

        await prisma.order_item.create({
            data: {
                orders_id: secondOrder.orders_id,
                product_id: secondProduct.product_id,
                order_item_quantity: 1,
                order_item_price: 200
            }
        });
    }

    const products = await getTopProductsByRevenue();

    assert.equal(products.length, 2);
    assert.equal(products[0].product_title, "Second Product");
    assert.equal(Number(products[0].total_revenue), 1000);
    assert.equal(Number(products[0].product_rank), 1);

    assert.equal(products[1].product_title, "Test Product");
    assert.equal(Number(products[1].total_revenue), 500);
    assert.equal(Number(products[1].product_rank), 2);
});

test("should limit the number of returned products", async () => {
    const secondProduct = await prisma.product.create({
        data: {
            brand_id: brand.brand_id,
            product_title: "Second Product",
            product_price: 200,
            product_volume_value: 50,
            product_volume_unit: "ml",
            product_stock_quantity: 10
        }
    });

    for (const currentProduct of [product, secondProduct]) {
        for (let i = 0; i < 5; i++) {
            const order = await prisma.orders.create({
                data: {
                    customer_id: customer.customer_id,
                    orders_status: "Delivered",
                    orders_delivery_address: "Test Address"
                }
            });

            await prisma.order_item.create({
                data: {
                    orders_id: order.orders_id,
                    product_id: currentProduct.product_id,
                    order_item_quantity: 1,
                    order_item_price: currentProduct.product_price
                }
            });
        }
    }

    const products = await getTopProductsByRevenue(1);

    assert.equal(products.length, 1);
    assert.equal(products[0].product_title, "Second Product");
});

test("should reject invalid limit", async () => {
    await assert.rejects(
        getTopProductsByRevenue(0),
        { message: "limit must be a positive integer" }
    );

    await assert.rejects(
        getTopProductsByRevenue(-1),
        { message: "limit must be a positive integer" }
    );

    await assert.rejects(
        getTopProductsByRevenue(1.5),
        { message: "limit must be a positive integer" }
    );
});

afterEach(clearTestDatabase);

after(async () => {
    await prisma.$disconnect();
});