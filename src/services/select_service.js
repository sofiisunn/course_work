import {getProductsByBrandFromDatabase, getActiveCustomersFromDatabase, getSkincareProductsFromDatabase} from "../repositories/select_repository.js";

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

// отримання товарів для догляду за обличчям
export async function getSkincareProducts(care_types) {
    const allowedCareTypes = [
        "Cleansing",
        "Moisturizing",
        "Acne care",
        "Eye care",
        "Anti age care"
    ];

    if (!Array.isArray(care_types) || care_types.length === 0) {
        throw new Error("At least one care type must be selected");
    }

    if (!care_types.every(type => allowedCareTypes.includes(type))) {
        throw new Error("Invalid care type");
    }

    return getSkincareProductsFromDatabase(care_types);
}