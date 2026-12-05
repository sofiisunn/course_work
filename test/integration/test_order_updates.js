import { test, before, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";

import { prisma } from "../../src/db.js";
import { createOrder } from "../../src/services/order_service.js";
import { updateOrderStatus } from "../../src/services/order_update_service.js";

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

test("should update order status successfully", async () => {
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

    const updatedOrder = await updateOrderStatus(
        order.orders_id,
        "In_Progress"
    );

    assert.equal(updatedOrder.orders_status, "In_Progress");

    const savedOrder = await prisma.orders.findUnique({
        where: {
            orders_id: order.orders_id
        }
    });

    assert.equal(savedOrder.orders_status, "In_Progress");
});

test("should restore product stock when order is cancelled", async () => {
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

    await updateOrderStatus(order.orders_id, "Cancelled");

    const savedProduct = await prisma.product.findUnique({
        where: {
            product_id: product.product_id
        }
    });

    const savedOrder = await prisma.orders.findUnique({
        where: {
            orders_id: order.orders_id
        }
    });

    assert.equal(savedOrder.orders_status, "Cancelled");
    assert.equal(savedProduct.product_stock_quantity, 10);
});

test("should reject invalid order status transition", async () => {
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

    await updateOrderStatus(order.orders_id, "In_Progress");
    await updateOrderStatus(order.orders_id, "Shipped");
    await updateOrderStatus(order.orders_id, "Delivered");

    await assert.rejects(
        updateOrderStatus(order.orders_id, "Cancelled")
    );
});

afterEach(clearTestDatabase);

after(async () => {
    await prisma.$disconnect();
});