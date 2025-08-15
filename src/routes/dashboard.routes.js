import express from "express";
import { dashboardController } from "../controller/index.js";
import { validateJwt } from "../middlewares/jwt.middleware.js";
const router = express.Router();

router.use(validateJwt);
router.post("/", dashboardController.getDashboardStats2);
router.post("/reports", dashboardController.getReports);


export default router;
