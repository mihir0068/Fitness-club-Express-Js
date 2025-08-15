import express from "express";
import { memberController } from "../controller/index.js";
import { validateJwt } from "../middlewares/jwt.middleware.js";
import { getNonDeletedMembers } from "../utils/commonUtils.js";

const router = express.Router();

router.use(validateJwt);
router.use(getNonDeletedMembers);

router.post("/", memberController.createMember); // creating new member
router.get("/:gymId", memberController.getMembers); // getting member by gym id
router.get("/", memberController.getAllMembers); // getting all the member across the gym
router.get("/filter", memberController.filterMembers); // filter & search member
router.get("/plan/:id", memberController.getMemberPlanById); // get member's plan to see particular plan
router.get("/get/:id", memberController.getMemberDetails); // getting member full details with the latest plan 
router.put("/:id", memberController.updateMember); // update member's basic details
router.put("/plan", memberController.updateMemberPlan) // update membership plan
router.delete("/:id", memberController.deleteMember); // delete member
router.post("/get/pending/amount", memberController.getPendingAmount)
export default router;
