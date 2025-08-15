import prisma from "../config/db.js";
import { ExpenseResponse } from "../payload/response/expenseResponse.js";
import ApiResponse from "../utils/apiResponse.js";
import { parseDDMMYYYYToDate } from "../utils/dateRangeUtil.js";

export const createExpense = async (req, res, next) => {
    try {
        let { expenseAmount, expenseDesc, expenseDate, expenseType, gymId } = req.body;

        if (!expenseAmount || !expenseDesc || !expenseDate || !expenseType || !gymId) {
            return res.status(400).json(ApiResponse.error("All fields are required", 400));
        }

        const parsedExpenseAmount = parseFloat(expenseAmount);
        const parsedGymId = parseInt(gymId, 10);
        const parsedExpenseDate = parseDDMMYYYYToDate(expenseDate);

        if (isNaN(parsedExpenseAmount) || isNaN(parsedGymId)) {
            return res.status(400).json(ApiResponse.error("Invalid number format", 400));
        }

        const expense = await prisma.generalExpenses.create({
            data: {
                expenseAmount: parsedExpenseAmount,
                expenseDesc: expenseDesc.trim(),
                expenseDate: parsedExpenseDate,
                expenseType: expenseType.trim(),
                gymId: parsedGymId
            }
        });

        const expenseResponse = new ExpenseResponse(expense);
        res.status(201).json(ApiResponse.success("Expense created successfully", expenseResponse));
    } catch (err) {
        next(err);
    }
};


export const getAllExpenses = async (req, res, next) => {
    try {
        const expenses = await prisma.generalExpenses.findMany();

        const expenseResponse = expenses.map(expense => new ExpenseResponse(expense));
        res.status(200).json(ApiResponse.success("Expenses fetched successfully", expenseResponse));
    } catch (err) {
        next(err);
    }
};

export const getExpenseById = async (req, res, next) => {
    try {
        const { id } = req.params;

        const expense = await prisma.generalExpenses.findUnique({
            where: { id: Number(id) }
        });

        if (!expense) {
            return res.status(404).json(ApiResponse.error("Expense not found", 404));
        }

        const expenseResponse = new ExpenseResponse(expense);
        res.status(200).json(ApiResponse.success("Expense fetched successfully", expenseResponse));
    } catch (err) {
        next(err);
    }
};

export const getExpenseByGymId = async (req, res, next) => {
    try {
        const { id } = req.params;

        const expense = await prisma.generalExpenses.findMany({
            where: { gymId: Number(id) }
        });

        if (!expense) {
            return res.status(404).json(ApiResponse.error("Expense not found", 404));
        }

        const expenseResponses = expense.map(exp => new ExpenseResponse(exp));
        res.status(200).json(ApiResponse.success("Expense fetched successfully", expenseResponses));
    } catch (err) {
        next(err);
    }
};


export const updateExpense = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { expenseAmount, expenseDesc, expenseDate, expenseType, gymId } = req.body;

        const expense = await prisma.generalExpenses.update({
            where: { id: Number(id) },
            data: {
                expenseAmount,
                expenseDesc,
                expenseDate: expenseDate ? new Date(expenseDate) : undefined,
                expenseType,
                gymId
            }
        });

        const expenseResponse = new ExpenseResponse(expense);
        res.status(200).json(ApiResponse.success("Expense updated successfully", expenseResponse));
    } catch (err) {
        next(err);
    }
};

export const deleteExpense = async (req, res, next) => {
    try {
        const { id } = req.params;

        await prisma.generalExpenses.delete({
            where: { id: Number(id) }
        });

        res.status(200).json(ApiResponse.success("Expense deleted successfully"));
    } catch (err) {
        next(err);
    }
};
