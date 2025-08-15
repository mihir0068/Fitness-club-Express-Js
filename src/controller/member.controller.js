import prisma from "../config/db.js";
import ApiResponse from "../utils/apiResponse.js";
import { convertDatetoString, parseDDMMYYYYToDate } from "../utils/dateRangeUtil.js";
import { getPlanAndMemberStatus } from '../utils/commonUtils.js'; // adjust import path
import { MemberResponse } from "../payload/response/MemberResponse.js";
import { sendEmailToNewMember } from "../middlewares/EmailSender.js";

export const createMember = async (req, res, next) => {
  try {
    let {
      firstName,
      lastName,
      email,
      planId,
      gymId,
      mobileNo,
      dateOfbirth,
      startDate,
      paymentMethod,
      amountPaid,
      nextPaymentDate,
      discountAmount,
    } = req.body;

    if (!firstName || !lastName || !email || !planId || !gymId || !dateOfbirth || !startDate || amountPaid == null || !paymentMethod) {
      return res.status(400).json(ApiResponse.error("Missing required fields for member creation", 400));
    }
    if (mobileNo || email) {
      const existingMember = await prisma.member.findFirst({
        where: {
          OR: [
            { mobileNo: mobileNo.trim() },
            { email: email.toLowerCase().trim() }
          ]
        }
      });
      if (existingMember) {
        return res.status(400).json(ApiResponse.error("This Mobile Number Or Email is already registered.", 400));
      }
    }
    const dob = parseDDMMYYYYToDate(dateOfbirth);
    startDate = parseDDMMYYYYToDate(startDate);
    const nextPayDate = nextPaymentDate ? parseDDMMYYYYToDate(nextPaymentDate) : null;

    const plan = await prisma.plan.findUnique({ where: { id: Number(planId) } });
    if (!plan) {
      return res.status(404).json(ApiResponse.error("Plan not found", 404));
    }

    const planEndDate = new Date(startDate);
    planEndDate.setMonth(planEndDate.getMonth() + plan.duration);

    const finalAmount = discountAmount != null
      ? plan.price - discountAmount
      : plan.price;

    const discountPercentage = (discountAmount / finalAmount) * 100;
    let paymentStatus = "DONE";
    if (amountPaid < finalAmount || (nextPayDate && nextPayDate > new Date())) {
      paymentStatus = "PENDING";
    }

    const { planStatus, memberStatus } = getPlanAndMemberStatus(startDate, planEndDate);

    const result = await prisma.$transaction(async (tx) => {
      const member = await tx.member.create({
        data: {
          firstName,
          lastName,
          email,
          planId,
          gymId,
          mobileNo: mobileNo || null,
          dateOfbirth: dob,
          status: memberStatus,
          isDeleted: false,
          joinDate: new Date(),
        },
      });

      const memberPlan = await tx.memberPlans.create({
        data: {
          memberId: member.id,
          gymId,
          planId,
          startDate,
          endDate: planEndDate,
          planStatus,
        },
      });

      const pendingAmount = finalAmount - amountPaid;
      console.log("Pending amount: ", pendingAmount, "Final amount: ", finalAmount, "Amount paid: ", amountPaid);
      const paymentDetails = await tx.paymentDetails.create({
        data: {
          amountPaid,
          originalAmount: plan.price,
          discountAmount: discountAmount || 0,
          discountPercentage: parseInt(discountPercentage) || 0,
          finalAmount: finalAmount,
          paymentStatus,
          pendingAmount: (finalAmount - amountPaid),
          memberPlanId: memberPlan.id,
        },
      });

      await tx.paymentReceivedSummary.create({
        data: {
          nextPaymentDate: nextPayDate ? nextPayDate : null,
          paymentMethod,
          receivedAmount: amountPaid,
          receivedDate: new Date(),
          paymentDetail: {
            connect: { id: paymentDetails.id }
          },
          user: {
            connect: { id: req.user.userId }
          }
        },
      });

      return {
        member: {
          id: member.id,
          firstName: member.firstName,
          lastName: member.lastName,
          email: member.email,
          mobileNo: member.mobileNo,
          dateOfbirth: convertDatetoString(member.dateOfbirth),
          status: member.status,
          joinDate: convertDatetoString(member.joinDate),
        },
        memberPlan: {
          id: memberPlan.id,
          planId: memberPlan.planId,
          gymId: memberPlan.gymId,
          planName: plan.name,
          startDate: convertDatetoString(memberPlan.startDate),
          endDate: convertDatetoString(memberPlan.endDate),
          planStatus: memberPlan.planStatus,
        },
        paymentDetails: {
          id: paymentDetails.id,
          amountPaid: paymentDetails.amountPaid,
          discountAmount: paymentDetails.discountAmount,
          discountPercentage: paymentDetails.discountPercentage,
          finalAmount: paymentDetails.finalAmount,
          paymentStatus: paymentDetails.paymentStatus,
          pendingAmount: paymentDetails.pendingAmount,
        }
      };
    });

    await sendEmailToNewMember({
      firstName: result.member.firstName,
      lastName: result.member.lastName,
      email: result.member.email,
      planName: result.memberPlan.planName,
      startDate: result.memberPlan.startDate,
      endDate: result.memberPlan.endDate
    });

    res.status(201).json(ApiResponse.success("Member created with plan and payment successfully", result));
  } catch (err) {
    next(err);
  }
};

export const getAllMembers = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const gyms = await prisma.gym.findMany({
      where: { userId },
      select: { id: true },
    });

    if (!gyms.length) {
      return res.status(404).json(ApiResponse.error("No gyms found for this user", 404));
    }

    const gymIds = gyms.map(gym => gym.id);

    const members = await prisma.member.findMany({
      where: {
        gymId: {
          in: gymIds
        }
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        status: true,
      },
    });

    res.status(200).json(ApiResponse.success("Members fetched successfully", members));
  } catch (err) {
    next(err);
  }
};

export const getMembers = async (req, res, next) => {
  try {
    const { gymId } = req.params;

    if (!gymId) {
      return res.status(400).json(ApiResponse.error("Gym ID is required", 400));
    }

    const members = await prisma.member.findMany({
      where: {
        gymId: Number(gymId),
        isDeleted: false,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        status: true,
      },
    });


    res.status(200).json(ApiResponse.success("Members fetched successfully", members));
  } catch (err) {
    next(err);
  }
};

export const getMemberById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json(ApiResponse.error("Member ID is required", 400));
    }

    // Get member basic info
    const member = await prisma.member.findUnique({
      where: { id: Number(id) },
      include: {
        memberPlans: {
          orderBy: { createdAt: "desc" },
          take: 1, // latest plan only
          include: {
            plan: true,
            paymentDetails: {
              orderBy: { createdAt: "desc" },
              include: {
                paymentReceiedSummary: true,
              },
            },
          },
        },
      },
    });

    if (!member) {
      return res.status(404).json(ApiResponse.error("Member not found", 404));
    }

    // Extract latest plan and payments
    const latestMemberPlan = member.memberPlans[0] || null;

    const response = {
      id: member.id,
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email,
      mobileNo: member.mobileNo,
      dateOfbirth: member.dateOfbirth,
      status: member.status,
      isDeleted: member.isDeleted,
      joinDate: member.joinDate,
      latestPlan: latestMemberPlan
        ? {
          id: latestMemberPlan.id,
          startDate: latestMemberPlan.startDate,
          endDate: latestMemberPlan.endDate,
          planStatus: latestMemberPlan.planStatus,
          plan: latestMemberPlan.plan,
          paymentDetails: latestMemberPlan.paymentDetails,
        }
        : null,
    };

    res.status(200).json(ApiResponse.success("Member details fetched successfully", response));
  } catch (err) {
    next(err);
  }
};
export const getMemberDetails = async (req, res, next) => {
  try {
    const { id } = req.params;

    const member = await prisma.member.findUnique({
      where: { id: Number(id) },
      include: {
        memberPlans: {
          orderBy: {
            startDate: 'desc'
          },
          take: 1,
          include: {
            plan: true,
            paymentDetails: {
              include: {
                paymentReceiedSummary: {
                  include: {
                    user: {
                      select: {
                        firstName: true,
                        lastName: true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });


    if (!member) {
      return res.status(404).json(ApiResponse.error("Member not found", 404));
    }
    const responseDto = new MemberResponse(member);

    res.status(200).json(ApiResponse.success("Member details fetched", responseDto));
  } catch (err) {
    next(err);
  }
};

export const getMemberPlanById = async (req, res, next) => {
  try {
    const id = req.params.id;
    const memberPlanId = id;
    console.log("Received memberPlanId:", memberPlanId);

    if (isNaN(memberPlanId)) {
      console.log("Bhai memberplan id me hi problem hai aahi nahi rahi!!")
    }
    if (!memberPlanId) {
      return res.status(400).json(ApiResponse.error("MemberPlan ID is required", 400));
    }

    const memberPlan = await prisma.memberPlans.findUnique({
      where: { id: Number(memberPlanId) },
      include: {
        member: true,
        plan: true,
        gym: true,
        paymentDetails: {
          include: {
            paymentReceiedSummary: true,
          },
        },
      },
    });

    if (!memberPlan) {
      return res.status(404).json(ApiResponse.error("MemberPlan not found", 404));
    }

    res.status(200).json(ApiResponse.success("MemberPlan fetched successfully", memberPlan));
  } catch (err) {
    next(err);
  }
};

export const filterMembers = async (req, res, next) => {
  try {
    const filters = {};

    // Dynamically add filters based on query params
    if (req.query.firstName) {
      filters.firstName = { contains: req.query.firstName, mode: "insensitive" };
    }
    if (req.query.lastName) {
      filters.lastName = { contains: req.query.lastName, mode: "insensitive" };
    }
    if (req.query.status) {
      filters.status = req.query.status;
    }
    if (req.query.gymId) {
      filters.gymId = Number(req.query.gymId);
    }
    if (req.query.isDeleted) {
      filters.isDeleted = req.query.isDeleted === "true";
    }
    // Add more filters as needed

    const members = await prisma.member.findMany({
      where: filters,
      include: { plan: true },
    });

    res.status(200).json(ApiResponse.success("Filtered members fetched", members));
  } catch (err) {
    next(err);
  }
};

export const updateMember = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Only include fields that are actually in req.body
    const allowedFields = [
      "firstName",
      "lastName",
      "email",
      "mobileNo",
      "status",
      "dateOfbirth"
    ];

    const dataToUpdate = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        dataToUpdate[field] = req.body[field];
      }
    });

    if (dataToUpdate.dateOfbirth) {
      dataToUpdate.dateOfbirth = new Date(dataToUpdate.dateOfbirth);
    }

    const updatedMember = await prisma.member.update({
      where: { id: Number(id) },
      data: dataToUpdate,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        status: true,
      },
    });

    res
      .status(200)
      .json(ApiResponse.success("Member updated successfully", updatedMember));
  } catch (err) {
    next(err);
  }
};

export const getPendingAmount = async (req, res, next) => {
  try {
    const { pendingAmount, memberPlanId, paymentMethod, nextPaymentDate } = req.body;

    if (!pendingAmount || !memberPlanId) {
      return res.status(400).json(ApiResponse.error("Pending amount and Member Plan Id Required."));
    }

    const paymentDetail = await prisma.paymentDetails.findFirst({
      where: { memberPlanId: Number(memberPlanId) },
    });

    if (!paymentDetail) {
      return res.status(404).json(ApiResponse.error("Payment detail not found."));
    }

    if (pendingAmount < paymentDetail.pendingAmount && !nextPaymentDate) {
      return res.status(400).json(ApiResponse.error("Next payment date is required for partial payment."));
    }
    // 6000 >= 3000 
    if (paymentDetail.pendingAmount < pendingAmount) {
      return res.status(404).json(ApiResponse.error("Requested amount exceeds pending amount."));

    }

    const newPendingAmount = paymentDetail.pendingAmount - pendingAmount;
    console.log("New pending amount:", newPendingAmount)

    await prisma.paymentReceivedSummary.create({
      data: {
        receivedAmount: parseFloat(pendingAmount),
        paymentMethod,
        receivedDate: new Date(),
        nextPaymentDate: nextPaymentDate ? parseDDMMYYYYToDate(nextPaymentDate) : null,
        paymentDetail: {
          connect: { id: paymentDetail.id },
        },
        user: { connect: { id: req.user.userId } }
      }
    });

    await prisma.paymentDetails.update({
      where: { id: paymentDetail.id },
      data: {
        pendingAmount: newPendingAmount,
        paymentStatus: newPendingAmount == 0 ? "DONE" : "PENDING"
      },
    });
    res.status(200).json(ApiResponse.success("Payment received successfully.", newPendingAmount));

  } catch (error) {
    console.error(error);
    res.status(500).json(ApiResponse.error("Internal server error.", error.message));
  }
}

export const updateMemberPlan = async (req, res, next) => {
  try {
    const {
      memberId,
      gymId,
      planRequest: {
        startDate,
        planId,
        paidAmount,
        paymentMethod,
        expectedPaymentDate,
        discountAmount
      }
    } = req.body;

    if (!memberId || !gymId || !startDate || !planId || !paidAmount || !paymentMethod) {
      return res.status(400).json(ApiResponse.error("Missing required fields", 400));
    }

    const parsedStartDate = parseDDMMYYYYToDate(startDate);
    const parsedPaidAmount = parseFloat(paidAmount) || 0;
    const parsedDiscountAmount = parseFloat(discountAmount) || 0;
    const parsedExpectedPaymentDate = expectedPaymentDate
      ? parseDDMMYYYYToDate(expectedPaymentDate)
      : null;

    const plan = await prisma.plan.findUnique({
      where: { id: Number(planId) },
    });

    if (!plan) {
      return res.status(404).json(ApiResponse.error("Plan not found", 404));
    }

    // Check existing latest plan
    const existingPlan = await prisma.memberPlans.findFirst({
      where: { memberId: Number(memberId) },
      orderBy: { endDate: "desc" },
    });

    if (existingPlan) {
      const start = new Date(existingPlan.startDate);
      const end = new Date(existingPlan.endDate);

      if (parsedStartDate >= start && parsedStartDate <= end) {
        return res
          .status(400)
          .json(ApiResponse.error("You already have an active plan in these dates", 400));
      }
    }

    const newEndDate = new Date(parsedStartDate);
    newEndDate.setMonth(newEndDate.getMonth() + plan.duration);

    const newMemberPlan = await prisma.memberPlans.create({
      data: {
        memberId: Number(memberId),
        planId: Number(planId),
        gymId: Number(gymId),
        startDate: parsedStartDate,
        endDate: newEndDate,
        status: existingPlan && parsedStartDate > existingPlan.endDate ? "INQUEUE" : "ACTIVE",
        discountAmount: parsedDiscountAmount,
      },
    });

    const paymentDetail = await prisma.paymentDetails.create({
      data: {
        memberPlanId: newMemberPlan.id,
        totalAmount: plan.price,
        paidAmount: parsedPaidAmount,
        pendingAmount: plan.price - parsedPaidAmount - parsedDiscountAmount,
        paymentMethod,
        expectedPaymentDate: parsedExpectedPaymentDate,
      },
    });

    await prisma.paymentReceiedSummary.create({
      data: {
        paymentDetailsId: paymentDetail.id,
        receivedAmount: parsedPaidAmount,
        paymentMethod,
        paymentDate: new Date(),
      },
    });

    return res.status(201).json(ApiResponse.success("Member plan updated successfully", {
      memberPlan: newMemberPlan,
      paymentDetail,
    }));

  } catch (err) {
    next(err);
  }
};

export const deleteMember = async (req, res, next) => {
  try {
    const { id } = req.params;

    await prisma.member.update({
      where: { id: Number(id) },
      data: { isDeleted: true }
    });

    res
      .status(200)
      .json(ApiResponse.success("Member deleted successfully", null));
  } catch (err) {
    next(err);
  }
};