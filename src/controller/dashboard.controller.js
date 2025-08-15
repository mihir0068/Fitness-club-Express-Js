import prisma from "../config/db.js";
import { DashboardSummaryResponse } from "../payload/response/DashboardSummaryResponse.js";
import { MemberResponse } from "../payload/response/MemberResponse.js";
import ApiResponse from "../utils/apiResponse.js";
import { getDateRange } from "../utils/commonUtils.js";
import PDFDocument from "pdfkit";
import { convertDatetoString } from "../utils/dateRangeUtil.js";


export const getDashboardStats2 = async (req, res) => {
  try {
    const { gymIds, viewType, currentYear, currentMonth, memberType } = req.body;
    const { startDate, endDate } = getDateRange(viewType, currentYear, currentMonth);

    const gymIdArray = gymIds.map(id => Number(id));

    const totalMembers = await prisma.member.count({
      where: { gymId: { in: gymIdArray } }
    });

    console.log("Total Members", totalMembers);

    const activeMembers = await prisma.member.count({
      where: { gymId: { in: gymIdArray }, status: "ACTIVE" }
    });

    console.log("Total active members", activeMembers);

    const inactiveMembers = await prisma.member.count({
      where: { gymId: { in: gymIdArray }, status: "INACTIVE" }
    });

    console.log("Total inactive members", inactiveMembers);

    const totalAvilablePlans = await prisma.plan.count({
      where: { gymId: { in: gymIdArray } }
    });
    console.log("Total available plans", totalAvilablePlans);

    const memberPlans = await prisma.memberPlans.findMany({
      where: {
        gymId: { in: gymIdArray },
        startDate: { gte: startDate, lte: endDate }
      },
      select: { id: true }
    });
    const memberPlanIds = memberPlans.map(mp => mp.id);

    const paymentDetails = await prisma.paymentDetails.findMany({
      where: { memberPlanId: { in: memberPlanIds } },
      select: { id: true, pendingAmount: true }
    });
    const paymentDetailIds = paymentDetails.map(pd => pd.id);

    const totalRevenueData = await prisma.paymentReceivedSummary.aggregate({
      where: {
        paymentDetailId: { in: paymentDetailIds },
        receivedDate: { gte: startDate, lte: endDate }
      },
      _sum: { receivedAmount: true }
    });
    const totalRevenue = totalRevenueData._sum.receivedAmount || 0;

    const totalPending = paymentDetails.reduce((sum, pd) => sum + (pd.pendingAmount || 0), 0);

    const totalExpenseData = await prisma.generalExpenses.aggregate({
      where: {
        gymId: { in: gymIdArray },
        expenseDate: { gte: startDate, lte: endDate }
      },
      _sum: { expenseAmount: true }
    });
    const totalExpense = totalExpenseData._sum.expenseAmount || 0;

    const totalProfit = totalRevenue - totalExpense;

    let summary = new DashboardSummaryResponse({
      totalMembers,
      activeMembers,
      inactiveMembers,
      totalAvilablePlans,
      totalRevenue,
      totalPending,
      totalExpense,
      totalProfit
    });

    if (memberType) {
      const type = memberType.toUpperCase();
      const filteredMembersCount = await prisma.member.count({
        where: {
          gymId: { in: gymIdArray },
          status: type
        }
      });
      const filteredActiveMembers = type === "ACTIVE" ? filteredMembersCount : 0;
      const filteredInactiveMembers = type === "INACTIVE" ? filteredMembersCount : 0;

      summary = new DashboardSummaryResponse({
        totalMembers: filteredMembersCount,
        activeMembers: filteredActiveMembers,
        inactiveMembers: filteredInactiveMembers,
      });
    }
    let memberList = [];
    if (memberType) {
      const members = await prisma.member.findMany({
        where: {
          gymId: { in: gymIdArray },
          status: memberType.toUpperCase()
        },
        select: { id: true, firstName: true, lastName: true, status: true }
      });
      console.log(members);
      memberList = members.map(member => new MemberResponse(member));
    }

    res.json(ApiResponse.success("Dashboard stats fetched successfully", {
      summary,
      ...(memberType && { memberList })
    }));
  } catch (error) {
    res.status(500).json(ApiResponse.error(error.message, 500));
  }
};
export const getReports = async (req, res) => {
  try {
    const { gymIds, viewType, currentYear, currentMonth, reportType, exportType } = req.body;
    const { startDate, endDate } = getDateRange(viewType, currentYear, currentMonth);
    const gymIdArray = gymIds.map((id) => Number(id));

    let reportData = [];

    if (reportType === "MEMBERSHIP") {
      reportData = await prisma.memberPlans.findMany({
        where: {
          gymId: { in: gymIdArray },
          startDate: { gte: startDate },
          endDate: { lte: endDate },
        },
        include: {
          member: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
              mobileNo: true,
              joinDate: true,
              dateOfbirth: true,
            }
          },
          plan: { select: { name: true } },
          gym: { select: { name: true } },
          paymentDetails: {
            select: {
              paymentStatus: true,
              amountPaid: true,
              discountAmount: true,
              pendingAmount: true,

            }
          }
        }
      });
    } else if (reportType === "EXPENSE") {
      reportData = await prisma.generalExpenses.findMany({
        where: {
          gymId: { in: gymIdArray },
          expenseDate: { gte: startDate, lte: endDate },
        },
        include: { gym: { select: { name: true } } },
      });
    }

    // Export to PDF
    if (exportType === "PDF") {
      const pdfBuffer = await generateReportPDF(reportType, reportData);
      return res.json({
        fileName: "report.pdf",
        contentType: "application/pdf",
        base64: pdfBuffer.toString("base64"),
      });
    }

    return res.json(ApiResponse.success("Report fetched successfully", reportData));
  } catch (error) {
    console.error("Error generating report:", error);
    return res.status(500).json(ApiResponse.error("Failed to generate report"));
  }
};

const generateReportPDF = (reportType, data) => {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ margin: 30, size: "A4" });
    const buffers = [];

    doc.on("data", buffers.push.bind(buffers));
    doc.on("end", () => resolve(Buffer.concat(buffers)));

    doc.fontSize(18).text(`${reportType} REPORT`, { align: "center" });
    doc.moveDown();

    if (reportType === "MEMBERSHIP") {
      doc.fontSize(10).text(
        "ID | Gym | Name | Gender | Email | Mobile | Join Date | DOB | Status | Plan | Start Date | End Date | Payment Status | Paid | Discount | Pending | Next Payment | Collected By",
        { underline: true }
      );
      doc.moveDown(0.5);

      data.forEach((mp) => {
        doc.text(
          `${mp.id} | ${mp.gym.name} | ${mp.member.firstName} ${mp.member.lastName} | ${mp.member.gender || ""} | ${mp.member.email} | ${mp.member.mobileNo || ""} | ${convertDatetoString(mp.member.joinDate)} | ${convertDatetoString(mp.member.dateOfbirth)} | ${mp.planStatus || ""} | ${mp.plan.name} | ${convertDatetoString(mp.startDate)} | ${convertDatetoString(mp.endDate)} | ${mp.paymentDetails[0]?.paymentStatus || ""} | ${mp.paymentDetails[0]?.amountPaid || 0} | ${mp.paymentDetails[0]?.discountAmount || 0} | ${mp.paymentDetails[0]?.pendingAmount || 0} | ${convertDatetoString(mp.paymentReceivedSummary[0]?.nextPaymentDate)} | ${mp.paymentReceivedSummary[0]?.user?.name || ""}`
        );
      });
    } else if (reportType === "EXPENSE") {
      doc.fontSize(10).text("ID | Expense Date | Amount | Title | Type | Gym", {
        underline: true,
      });
      doc.moveDown(0.5);

      data.forEach((exp) => {
        doc.text(
          `${exp.id} | ${convertDatetoString(exp.expenseDate)} | ${exp.expenseAmount} | ${exp.expenseType} | ${exp.expenseDesc} | ${exp.gym.name}`
        );
      });
    }

    doc.end();
  });
};