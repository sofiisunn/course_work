import { Router } from "express";
import { getTopProductsByRevenueController } from "../controllers/analytics_controller.js";

const router = Router();

// отримання товарів за продажами
router.get("/top-products", getTopProductsByRevenueController);

export default router;