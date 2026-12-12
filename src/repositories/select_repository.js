import { prisma } from "../db.js";
import { Prisma } from "../../generated/prisma/client.ts";

// запит для отримання товарів за брендом
export async function getProductsByBrandFromDatabase(brand_id, limit, offset) {
    return prisma.$queryRaw`
        SELECT p.product_id, p.product_title, p.product_price, p.product_stock_quantity, b.brand_title
        FROM product AS p
        INNER JOIN brand AS b ON b.brand_id = p.brand_id
        WHERE p.product_stock_quantity > 0 AND p.brand_id = ${brand_id}
        ORDER BY p.product_price DESC, p.product_id
        LIMIT ${limit}
        OFFSET ${offset}
    `;
}

// запит для отримання активних клієнтів
export async function getActiveCustomersFromDatabase(limit, offset) {
    return prisma.$queryRaw`
        SELECT c.customer_id, c.customer_first_name || ' ' || c.customer_last_name AS customer_full_name, c.customer_email, o.orders_id, o.orders_date, o.orders_status
        FROM customer AS c
        LEFT JOIN orders AS o ON c.customer_id = o.customer_id
        WHERE c.customer_deleted_at IS NULL
        ORDER BY c.customer_id, o.orders_id
        LIMIT ${limit}
        OFFSET ${offset}
    `;
}

// запит для отримання товарів для догляду за обличчям
export async function getSkincareProductsFromDatabase(care_types) {
    return prisma.$queryRaw`
        SELECT
            p.product_id,
            p.product_title,
            p.product_price,
            p.product_stock_quantity,
            p.product_care_type,
            p.product_volume_value,
            p.product_volume_unit,
            p.product_application_method,
            b.brand_title
        FROM product AS p
        INNER JOIN brand AS b ON b.brand_id = p.brand_id
        WHERE p.product_care_type IN (${Prisma.join(care_types)})
          AND p.product_stock_quantity > 0
        ORDER BY p.product_care_type, p.product_price, p.product_id
    `;
}