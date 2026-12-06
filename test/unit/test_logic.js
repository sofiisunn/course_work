import { test } from "node:test";
import assert from "node:assert/strict";

import { createOrder } from "../../src/services/order_service.js";

test("should reject order data that is not an object", async () => {
    await assert.rejects(
        createOrder(null),
        { message: "orderData is required and must be an object" }
    );
});

test("should reject an invalid customer ID", async () => {
    await assert.rejects(
        createOrder({
            customer_id: 0,
            orders_delivery_address: "Kyiv",
            items: [{ product_id: 1, quantity: 1 }]
        }),
        { message: "customer_id is required and must be a positive integer" }
    );
});

test("should reject an empty delivery address", async () => {
    await assert.rejects(
        createOrder({
            customer_id: 1,
            orders_delivery_address: " ",
            items: [{ product_id: 1, quantity: 1 }]
        }),
        { message: "orders_delivery_address is required and must be a non-empty string" }
    );
});