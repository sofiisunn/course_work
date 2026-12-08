import {createOrder, updateOrderStatus, deleteCancelledOrder} from "../services/order_service.js";

// створення замовлення
export async function createOrderController(req, res) {
    try {
        const order = await createOrder(req.body);
        res.status(201).json(order);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

// оновлення статусу замовлення
export async function updateOrderStatusController(req, res) {
    try {
        const orders_id = Number(req.params.id);
        const { newStatus } = req.body;

        const order = await updateOrderStatus(orders_id, newStatus);
        res.status(200).json(order);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

// видалення скасованого замовлення
export async function deleteCancelledOrderController(req, res) {
    try {
        const orders_id = Number(req.params.id);

        const result = await deleteCancelledOrder(orders_id);
        res.status(200).json(result);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}