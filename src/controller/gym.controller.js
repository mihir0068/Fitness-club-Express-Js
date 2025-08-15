import prisma from "../config/db.js";
import ApiResponse from "../utils/apiResponse.js";
import GymResponse from "../payload/response/GymResponse.js";

export const addGym = async (req, res, next) => {
  try {
    const { name, location } = req.body;
    console.log("User Id Logged In :", req.user?.userId);

    const userExists = await prisma.users.findUnique({
      where: { id: req.user?.userId }
    });
    if (!userExists) {
      return res.status(400).json(ApiResponse.error("User not found", 400));
    }


    if (!name || !location) {
      return res.status(400).json(ApiResponse.error("Name and location are required", 400));
    }

    const gym = await prisma.gym.create({
      data: {
        name,
        location,
        userId: req.user?.userId
      }
    });

    const gymDto = new GymResponse(gym);
    res.json(ApiResponse.success("Gym added successfully", gymDto));
  } catch (err) {
    next(err);
  }
};

export const updateGym = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, location } = req.body;

    const gym = await prisma.gym.findUnique({ where: { id: Number(id) } });
    if (!gym) return res.status(404).json(ApiResponse.error("Gym not found", 404));

    if (gym.ownerId !== req.user.id) {
      return res.status(403).json(ApiResponse.error("Unauthorized", 403));
    }

    const updated = await prisma.gym.update({
      where: { id: Number(id) },
      data: { name, location }
    });

    const gymDto = new GymResponse(updated);
    res.json(ApiResponse.success("Gym updated successfully", gymDto));
  } catch (err) {
    next(err);
  }
};

export const deleteGym = async (req, res, next) => {
  try {
    const { id } = req.params;

    const gym = await prisma.gym.findUnique({ where: { id: Number(id) } });
    if (!gym) return res.status(404).json(ApiResponse.error("Gym not found", 404));

    if (gym.ownerId !== req.user.id) {
      return res.status(403).json(ApiResponse.error("Unauthorized", 403));
    }

    await prisma.gym.delete({ where: { id: Number(id) } });
    res.json(ApiResponse.success("Gym deleted successfully", null));
  } catch (err) {
    next(err);
  }
};

export const getAllGyms = async (req, res, next) => {
  try {
    const gyms = await prisma.gym.findMany({
      where: { ownerId: req.user.id }
    });

    // Map gyms to GymResponse DTOs
    const gymDtos = gyms.map(gym => new GymResponse(gym));

    res.json(ApiResponse.success("Gyms retrieved successfully", gymDtos));
  } catch (err) {
    next(err);
  }
};
