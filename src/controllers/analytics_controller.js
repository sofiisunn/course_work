import { getTopProductsByRevenue } from "../services/analytics_service.js";

// отримання товарів за продажами
export async function getTopProductsByRevenueController(req, res) {
    try {
        const limit = Number(req.query.limit ?? 10);

        const products = await getTopProductsByRevenue(limit);
        res.status(200).json(products);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}