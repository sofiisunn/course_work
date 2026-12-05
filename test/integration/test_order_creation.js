import { test, before, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";

import { prisma } from "../../src/db.js";
import { createOrder } from "../../src/services/order_service.js";

assert.ok(process.env.DATABASE_URL, "DATABASE_URL is required");

let supplier;
let brand;
let customer;
let product;

const databaseName = new URL(process.env.DATABASE_URL).pathname.slice(1);

async function clearTestDatabase(){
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

test("should create an order successfully", async () => {
    const order = await createOrder({
        customer_id: customer.customer_id,
        orders_delivery_address: "Kyiv, Khreshchatyk, 15",
        items: [
            {
                product_id: product.product_id,
                quantity: 2
            }
        ]
    });

    assert.ok(order.orders_id);
    assert.equal(order.order_item.length, 1);
    assert.equal(order.order_item[0].order_item_quantity, 2);
    assert.equal(order.order_item[0].order_item_price.toString(), "100");

    const updatedProduct = await prisma.product.findUnique({
        where: {
            product_id: product.product_id
        }
    });

    assert.equal(updatedProduct.product_stock_quantity, 8);
});

test("should not create an order with insufficient stock", async () => {
    await assert.rejects(
        createOrder({
            customer_id: customer.customer_id,
            orders_delivery_address: "Kyiv, Khreshchatyk, 15",
            items: [
                {
                    product_id: product.product_id,
                    quantity: 11
                }
            ]
        }),
        {
            message: `Not enough stock for product with ID ${product.product_id}`
        }
    );

    const orderCount = await prisma.orders.count({
        where: {
            customer_id: customer.customer_id
        }
    });

    const updatedProduct = await prisma.product.findUnique({
        where: {
            product_id: product.product_id
        }
    });

    assert.equal(orderCount, 0);
    assert.equal(updatedProduct.product_stock_quantity, 10);
});

test("should combine duplicate products in order", async () => {
    const order = await createOrder({
        customer_id: customer.customer_id,
        orders_delivery_address: "Kyiv, Khreshchatyk, 15",
        items: [
            { product_id: product.product_id, quantity: 2 },
            { product_id: product.product_id, quantity: 3 }
        ]
    });

    assert.equal(order.order_item.length, 1);
    assert.equal(order.order_item[0].order_item_quantity, 5);

    const updatedProduct = await prisma.product.findUnique({
        where: { product_id: product.product_id }
    });

    assert.equal(updatedProduct.product_stock_quantity, 5);
});

test("should reject invalid order data", async () => {
    await assert.rejects(
        createOrder({
            customer_id: 0,
            orders_delivery_address: "Kyiv",
            items: [{ product_id: product.product_id, quantity: 1 }]
        }),
        { message: "customer_id is required and must be a positive integer" }
    );

    await assert.rejects(
        createOrder({
            customer_id: customer.customer_id,
            orders_delivery_address: "Kyiv",
            items: []
        }),
        { message: "items is required and must be a non-empty array" }
    );

    await assert.rejects(
        createOrder({
            customer_id: customer.customer_id,
            orders_delivery_address: "Kyiv",
            items: [{ product_id: product.product_id, quantity: 0 }]
        }),
        { message: "Each item's quantity is required and must be a positive integer" }
    );

    const orderCount = await prisma.orders.count({
        where: {
            customer_id: customer.customer_id
        }
    });
    assert.equal(orderCount, 0);
});

test("should prevent overselling when orders are created simultaneously", async () => {
    const orderData = {
        customer_id: customer.customer_id,
        orders_delivery_address: "Kyiv, Khreshchatyk, 15",
        items: [
            {
                product_id: product.product_id,
                quantity: 7
            }
        ]
    };

    const results = await Promise.allSettled([
        createOrder(orderData),
        createOrder(orderData)
    ]);

    assert.equal(
        results.filter(result => result.status === "fulfilled").length,
        1
    );

    assert.equal(
        results.filter(result => result.status === "rejected").length,
        1
    );

    const rejectedResult = results.find(
        result => result.status === "rejected"
    );

    assert.equal(
        rejectedResult.reason.message,
        `Not enough stock for product with ID ${product.product_id}`
    );

    const orderCount = await prisma.orders.count({
        where: { customer_id: customer.customer_id }
    });

    const updatedProduct = await prisma.product.findUnique({
        where: { product_id: product.product_id }
    });

    assert.equal(orderCount, 1);
    assert.equal(updatedProduct.product_stock_quantity, 3);
});

test("should rollback order and restore stock when inserting order items fails", async () => {
    await prisma.$executeRawUnsafe(`
        ALTER TABLE order_item
        ADD CONSTRAINT test_reject_order_item_quantity
        CHECK (order_item_quantity < 3)
    `);

    try {
        await assert.rejects(
            createOrder({
                customer_id: customer.customer_id,
                orders_delivery_address: "Kyiv",
                items: [
                    {
                        product_id: product.product_id,
                        quantity: 3
                    }
                ]
            })
        );

        const orders = await prisma.orders.findMany();

        const updatedProduct = await prisma.product.findUnique({
            where: {
                product_id: product.product_id
            }
        });

        assert.equal(orders.length, 0);
        assert.equal(updatedProduct.product_stock_quantity, 10);
    } finally {
        await prisma.$executeRawUnsafe(`
            ALTER TABLE order_item
            DROP CONSTRAINT IF EXISTS test_reject_order_item_quantity
        `);
    }
});

afterEach(clearTestDatabase);

after(async () => {
    await prisma.$disconnect();
});