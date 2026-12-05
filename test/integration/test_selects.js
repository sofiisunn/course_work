import { test, before, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";

import { prisma } from "../../src/db.js";
import {getProductsByBrand, getActiveCustomers} from "../../src/services/select_service.js";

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

test("should return products by brand", async () => {
    const products = await getProductsByBrand(brand.brand_id);

    assert.equal(products.length, 1);
    assert.equal(products[0].product_title, "Test Product");
    assert.equal(products[0].brand_title, "Test Brand");
});

test("should not return products that are out of stock", async () => {
    await prisma.product.create({
        data: {
            brand_id: brand.brand_id,
            product_title: "Out of Stock Product",
            product_price: 200,
            product_volume_value: 50,
            product_volume_unit: "ml",
            product_stock_quantity: 0
        }
    });

    const products = await getProductsByBrand(brand.brand_id);

    assert.equal(products.length, 1);
    assert.equal(products[0].product_title, "Test Product");
});

test("should return active customers", async () => {
    const customers = await getActiveCustomers();

    assert.equal(customers.length, 1);
    assert.equal(customers[0].customer_full_name, "Test Customer");
    assert.equal(customers[0].customer_email, "customer@example.com");
    assert.equal(customers[0].orders_id, null);
});

test("should apply pagination when getting products by brand", async () => {
    await prisma.product.create({
        data: {
            brand_id: brand.brand_id,
            product_title: "Second Product",
            product_price: 200,
            product_volume_value: 50,
            product_volume_unit: "ml",
            product_stock_quantity: 5
        }
    });

    const firstPage = await getProductsByBrand(brand.brand_id, 1, 0);
    const secondPage = await getProductsByBrand(brand.brand_id, 1, 1);

    assert.equal(firstPage.length, 1);
    assert.equal(secondPage.length, 1);

    assert.equal(firstPage[0].product_title, "Second Product");
    assert.equal(secondPage[0].product_title, "Test Product");
});

test("should apply pagination when getting active customers", async () => {
    await prisma.customer.create({
        data: {
            customer_first_name: "Another",
            customer_last_name: "Customer",
            customer_email: "another@example.com",
            customer_phone_number: "+380000000003",
            customer_birth_date: new Date("2001-01-01")
        }
    });

    const firstPage = await getActiveCustomers(1, 0);
    const secondPage = await getActiveCustomers(1, 1);

    assert.equal(firstPage.length, 1);
    assert.equal(secondPage.length, 1);

    assert.equal(firstPage[0].customer_email, "customer@example.com");
    assert.equal(secondPage[0].customer_email, "another@example.com");
});

test("should reject invalid parameters when getting products by brand", async () => {
    await assert.rejects(
        getProductsByBrand(0),
        { message: "brand_id is required and must be a positive integer" }
    );

    await assert.rejects(
        getProductsByBrand(brand.brand_id, 0),
        { message: "limit must be a positive integer" }
    );

    await assert.rejects(
        getProductsByBrand(brand.brand_id, 10, -1),
        { message: "offset must be a non-negative integer" }
    );
});

test("should reject invalid parameters when getting active customers", async () => {
    await assert.rejects(
        getActiveCustomers(0),
        { message: "limit must be a positive integer" }
    );

    await assert.rejects(
        getActiveCustomers(10, -1),
        { message: "offset must be a non-negative integer" }
    );
});

afterEach(clearTestDatabase);

after(async () => {
    await prisma.$disconnect();
});