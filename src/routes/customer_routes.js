import { Router } from "express";
import {deactivateCustomerController, restoreCustomerController} from "../controllers/customer_controller.js";

const router = Router();

// деактивація клієнта
router.patch("/:id/deactivate", deactivateCustomerController);

// відновлення клієнта
router.patch("/:id/restore", restoreCustomerController);

export default router;