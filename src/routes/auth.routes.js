import express from "express";
import { authController } from "../controller/index.js";
import { validateJwt } from "../middlewares/jwt.middleware.js";
const router = express.Router();

router.post("/sendOtp", authController.sendOtp);
router.post("/verifyOtp", authController.verifyOtp);
router.post("/register", authController.registerUser);
router.post("/login", authController.loginUser);
router.post("/set/pin", validateJwt, authController.setPin);

export default router;  
