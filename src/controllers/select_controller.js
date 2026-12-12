import {getProductsByBrand, getActiveCustomers, getSkincareProducts} from "../services/select_service.js";

// отримання товарів за брендом
export async function getProductsByBrandController(req, res) {
    try {
        const brand_id = Number(req.query.brand_id);
        const limit = Number(req.query.limit ?? 10);
        const offset = Number(req.query.offset ?? 0);

        const products = await getProductsByBrand(brand_id, limit, offset);
        res.status(200).json(products);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

// отримання активних клієнтів
export async function getActiveCustomersController(req, res) {
    try {
        const limit = Number(req.query.limit ?? 10);
        const offset = Number(req.query.offset ?? 0);

        const customers = await getActiveCustomers(limit, offset);
        res.status(200).json(customers);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

// отримання товарів для догляду за обличчям
export async function getSkincareProductsController(req, res) {
    try {
        const care_types = req.query.care_types?.split(",") ?? [];

        const products = await getSkincareProducts(care_types);
        res.status(200).json(products);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}