import { Router } from "express";
import {getProductsByBrandController, getActiveCustomersController, getSkincareProductsController} from "../controllers/select_controller.js";

const router = Router();

// отримання товарів за брендом
router.get("/products", getProductsByBrandController);

// отримання активних клієнтів
router.get("/customers", getActiveCustomersController);

// отримання товарів для догляду за обличчям
router.get("/skincare-products", getSkincareProductsController);

export default router;