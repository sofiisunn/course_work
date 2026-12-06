import { prisma } from "../db.js";

export async function deactivateCustomer(customer_id) {
    // перевірка вхідних даних
    if (!Number.isInteger(customer_id) || customer_id <= 0) {
        throw new Error("customer_id is required and must be a positive integer");
    }

    // транзакція деактивації користувача
    return prisma.$transaction(async (tx) => {

        // перевірка наявності користувача та його поточного статусу
        const customer = await tx.customer.findUnique({
            where: {
                customer_id: customer_id
            },
            select: {
                customer_id: true,
                customer_deleted_at: true
            }
        });
        if (!customer) {
            throw new Error("Customer not found");
        }   

        // перевірка, чи користувач вже деактивований
        if (customer.customer_deleted_at !== null) {
            throw new Error("Customer is already deactivated");
        }

        // збереження дати деактивації користувача
        const deactivation = await tx.customer.updateMany({
            where: {
                customer_id: customer_id,
                customer_deleted_at: null
            },
            data: {
                customer_deleted_at: new Date()
            }
        });

        // перевірка, чи користувач не був деактивований іншим запитом
        if (deactivation.count !== 1) {
            throw new Error("Customer was deactivated or changed by another request");
        }

        // отримання оновлених даних
        const updatedCustomer = await tx.customer.findUnique({
            where: {
                customer_id: customer_id
            },
            select: {
                customer_id: true,
                customer_deleted_at: true
            }
        });

        return updatedCustomer;
    });
}

export async function restoreCustomer(customer_id) {   
    // перевірка вхідних даних
    if (!Number.isInteger(customer_id) || customer_id <= 0) {
        throw new Error("customer_id is required and must be a positive integer");
    }

    // транзакція відновлення користувача
    return prisma.$transaction(async (tx) => {

        // перевірка наявності користувача та його поточного статусу
        const customer = await tx.customer.findUnique({
            where: {
                customer_id: customer_id
            },              
            select: {
                customer_id: true,
                customer_deleted_at: true
            }   
        });
        if (!customer) {
            throw new Error("Customer not found");
        }

        // перевірка, чи користувач деактивований
        if (customer.customer_deleted_at === null) {
            throw new Error("Customer is not deactivated");
        }

        // відновлення користувача
        const restoration = await tx.customer.updateMany({
            where: {
                customer_id: customer_id,
                customer_deleted_at: customer.customer_deleted_at
            },
            data: {
                customer_deleted_at: null
            }
        });

        // перевірка, чи користувач не був відновлений іншим запитом
        if (restoration.count !== 1) {
            throw new Error("Customer was restored or changed by another request");
        }

        // отримання оновлених даних
        const updatedCustomer = await tx.customer.findUnique({
            where: {
                customer_id: customer_id
            },
            select: {
                customer_id: true,
                customer_deleted_at: true
            }
        });
        return updatedCustomer;
    });
}