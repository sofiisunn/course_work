import { Router } from "express";
import {getProductsByBrandController, getActiveCustomersController} from "../controllers/select_controller.js";

const router = Router();

// отримання товарів за брендом
router.get("/products", getProductsByBrandController);

// отримання активних клієнтів
router.get("/customers", getActiveCustomersController);

export default router;