import { getTopProductsByRevenueFromDatabase } from "../repositories/analytics_repository.js";

export async function getTopProductsByRevenue(limit = 10) {
    // перевірка вхідних даних
    if (!Number.isInteger(limit) || limit <= 0) {
        throw new Error("limit must be a positive integer");
    }

    return getTopProductsByRevenueFromDatabase(limit);
}