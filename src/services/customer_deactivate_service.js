import {
    deactivateCustomerInDatabase,
    restoreCustomerInDatabase
} from "../repositories/customer_repository.js";

export async function deactivateCustomer(customer_id) {
    // перевірка вхідних даних
    if (!Number.isInteger(customer_id) || customer_id <= 0) {
        throw new Error("customer_id is required and must be a positive integer");
    }

    return deactivateCustomerInDatabase(customer_id);
}

export async function restoreCustomer(customer_id) {
    // перевірка вхідних даних
    if (!Number.isInteger(customer_id) || customer_id <= 0) {
        throw new Error("customer_id is required and must be a positive integer");
    }

    return restoreCustomerInDatabase(customer_id);
}