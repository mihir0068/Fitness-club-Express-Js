import prisma from "../config/db.js";
import PlanResponseDto from "../payload/response/PlanResponse.js";
import ApiResponse from "../utils/apiResponse.js";
import { parseDDMMYYYYToDate } from "../utils/dateRangeUtil.js";

export const createPlan = async (req, res, next) => {
  try {
    const { name, price, duration, gymIds, validFrom, validTill } = req.body;

    if (!name || price == null || duration == null || !Array.isArray(gymIds) || gymIds.length === 0) {
      return res.status(400).json(ApiResponse.error("Missing required fields or gyms", 400));
    }

    const validFromDate = validFrom ? parseDDMMYYYYToDate(validFrom) : null;
    const validTillDate = validTill ? parseDDMMYYYYToDate(validTill) : null;
    const existingGyms = await prisma.gym.findMany({
      where: { id: { in: gymIds } },
      select: { id: true }
    });

    const existingGymIds = existingGyms.map(g => g.id);

    const missingIds = gymIds.filter(id => !existingGymIds.includes(id));

    if (missingIds.length > 0) {
      return res.status(400).json(
        ApiResponse.error(`Gym(s) not found with ID(s): ${missingIds.join(", ")}`, 400)
      );
    }


    const createdPlans = await Promise.all(
      gymIds.map((gymId) =>
        prisma.plan.create({
          data: {
            name,
            price: parseFloat(price),
            duration,
            gymId,
            validFrom: validFromDate,
            validTill: validTillDate,
          },
        })
      )
    );
    const planDtos = createdPlans.map(plan => new PlanResponseDto(plan));
    res.status(201).json(ApiResponse.success("Plans created successfully for gyms", planDtos));
  } catch (err) {
    next(err);
  }
};

export const getPlans = async (req, res, next) => {
  try {
    const { gymId } = req.params;
    if (!gymId) {
      return res.status(400).json(ApiResponse.error("Gym ID is required", 400));
    }

    const plans = await prisma.plan.findMany({
      where: { gymId: Number(gymId) },
    });

    const planDtos = plans.map(plan => new PlanResponseDto(plan));

    res.status(200).json(ApiResponse.success("Plans fetched successfully", planDtos));
  } catch (err) {
    next(err);
  }
};

export const updatePlan = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json(ApiResponse.error("Plan ID is required", 400));
    }

    const updatedPlan = await prisma.plan.update({
      where: { id: Number(id) },
      data: req.body,
    });

    const updatePlanResponse = new PlanResponseDto(updatedPlan);

    res.status(200).json(ApiResponse.success("Plan updated successfully", updatePlanResponse));
  } catch (err) {
    next(err);
  }
};

export const deletePlan = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json(ApiResponse.error("Plan ID is required", 400));
    }

    await prisma.plan.delete({ where: { id: Number(id) } });

    res.status(200).json(ApiResponse.success("Plan deleted successfully", null));
  } catch (err) {
    next(err);
  }
};
