import {
    getProductsByBrandFromDatabase,
    getActiveCustomersFromDatabase
} from "../repositories/select_repository.js";

export async function getProductsByBrand(brand_id, limit = 10, offset = 0) {
    // перевірка вхідних даних
    if (!Number.isInteger(brand_id) || brand_id <= 0) {
        throw new Error("brand_id is required and must be a positive integer");
    }
    if (!Number.isInteger(limit) || limit <= 0) {
        throw new Error("limit must be a positive integer");
    }
    if (!Number.isInteger(offset) || offset < 0) {
        throw new Error("offset must be a non-negative integer");
    }

    return getProductsByBrandFromDatabase(brand_id, limit, offset);
}

export async function getActiveCustomers(limit = 10, offset = 0) {
    // перевірка вхідних даних
    if (!Number.isInteger(limit) || limit <= 0) {
        throw new Error("limit must be a positive integer");
    }
    if (!Number.isInteger(offset) || offset < 0) {
        throw new Error("offset must be a non-negative integer");
    }

    return getActiveCustomersFromDatabase(limit, offset);
}