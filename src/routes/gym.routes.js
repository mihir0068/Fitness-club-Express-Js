import express from "express";
import { gymController } from "../controller/index.js";
import { validateJwt } from "../middlewares/jwt.middleware.js";

const router = express.Router();
router.use(validateJwt);

router.post("/", validateJwt, gymController.addGym);
router.put("/:id", validateJwt, gymController.updateGym);
router.delete("/:id", validateJwt, gymController.deleteGym);
router.get("/", validateJwt, gymController.getAllGyms);

export default router;
