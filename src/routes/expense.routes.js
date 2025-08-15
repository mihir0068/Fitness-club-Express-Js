import express from "express";
import { expenseController } from "../controller/index.js";

import { validateJwt } from "../middlewares/jwt.middleware.js";

const router = express.Router();

router.use(validateJwt);
router.get("/", expenseController.getAllExpenses);
router.get("/:id", expenseController.getExpenseById);
router.get("/gym/:id", expenseController.getExpenseByGymId);
router.post("/", expenseController.createExpense);
router.put("/:id", expenseController.updateExpense);
router.delete("/:id", expenseController.deleteExpense);

export default router;
