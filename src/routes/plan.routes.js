import express from "express";
import { planController } from "../controller/index.js";
import { validateJwt } from "../middlewares/jwt.middleware.js";
const router = express.Router();

router.use(validateJwt);

router.post("/", planController.createPlan);
router.get("/:gymId", planController.getPlans);
router.put("/:id", planController.updatePlan);
router.delete("/:id", planController.deletePlan);

export default router;
