import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import {
    gymRoutes,
    authRoutes, 
    memberRoutes,
    dashboardRoutes,
    expenseRoutes,
    planRoutes
} from "./routes/index.js";
import { globalErrorHandler } from "./Exception/globalErrorHandler.js";
import "./middlewares/JobScheduler.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());

app.use(globalErrorHandler);

app.use("/api/plans", planRoutes);
app.use("/api/members", memberRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/gyms", gymRoutes)
app.use("/api/auth", authRoutes);
app.use("/api/expense", expenseRoutes);


app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: err.message });
});

export default app;
