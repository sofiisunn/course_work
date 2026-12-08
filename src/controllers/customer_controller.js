import {deactivateCustomer, restoreCustomer} from "../services/customer_deactivate_service.js";

// деактивація клієнта
export async function deactivateCustomerController(req, res) {
    try {
        const customer_id = Number(req.params.id);

        const customer = await deactivateCustomer(customer_id);
        res.status(200).json(customer);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

// відновлення клієнта
export async function restoreCustomerController(req, res) {
    try {
        const customer_id = Number(req.params.id);

        const customer = await restoreCustomer(customer_id);
        res.status(200).json(customer);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}