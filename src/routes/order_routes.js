import { Router } from "express";
import {createOrderController, updateOrderStatusController, deleteCancelledOrderController} from "../controllers/order_controller.js";

const router = Router();

// створення замовлення
router.post("/", createOrderController);

// оновлення статусу замовлення
router.patch("/:id/status", updateOrderStatusController);

// видалення скасованого замовлення
router.delete("/:id", deleteCancelledOrderController);

export default router;