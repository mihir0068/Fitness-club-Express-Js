import cron from "node-cron";
import prisma from "../config/db.js";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
import {
    sendPlanExpiryEmail, sendPendingPaymentAfterExpiryEmail
} from "./EmailSender.js";
dayjs.extend(utc);
dayjs.extend(timezone);


const getISTDayRange = (date = dayjs()) => {
    const start = date.tz("Asia/Kolkata").startOf("day").toDate();
    const end = date.tz("Asia/Kolkata").endOf("day").toDate();
    return { start, end };
};

cron.schedule("* 20 09 * *", async () => {
    const today = dayjs().tz("Asia/Kolkata");
    const yesterday = today.subtract(1, "day");

    const { start: todayStart, end: todayEnd } = getISTDayRange(today);
    const { end: yesterdayEnd } = getISTDayRange(yesterday);

    console.log(`Running member/plan status update for IST date: ${today.format("YYYY-MM-DD")}`);

    const startingTodayPlans = await prisma.memberPlans.findMany({
        where: {
            startDate: { gte: todayStart, lte: todayEnd },
            planStatus: "INQUEUE",
            member: { status: "INACTIVE" }
        },
        include: { member: true }
    });
    for (const plan of startingTodayPlans) {
        await prisma.memberPlans.update({
            where: { id: plan.id },
            data: { planStatus: "ACTIVE" }
        });
        await prisma.member.update({
            where: { id: plan.memberId },
            data: { status: "ACTIVE" }
        });
    }

    await prisma.memberPlans.updateMany({
        where: {
            endDate: { lte: todayEnd },
            planStatus: "ACTIVE"
        },
        data: { planStatus: "INACTIVE" }
    });

    await prisma.member.updateMany({
        where: {
            status: "ACTIVE",
            memberPlans: { every: { planStatus: "INACTIVE" } }
        },
        data: { status: "INACTIVE" }
    });

    console.log(yesterdayEnd);
    const membersToDeactivate = await prisma.member.findMany({
        where: {
            status: "ACTIVE",
            memberPlans: {
                some: {
                    endDate: { lte: yesterdayEnd },
                    planStatus: "ACTIVE"
                }
            }
        },
        select: { id: true }
    });

    await prisma.member.updateMany({
        where: { id: { in: membersToDeactivate.map(m => m.id) } },
        data: { status: "INACTIVE" }
    });

    console.log(`Activated ${membersToDeactivate.length} members. Status update completed.`);
});

// Email sending job scheduler
cron.schedule("* 09 09 * * ", async () => {
    const today = new Date();
    const threeDaysLater = new Date();
    threeDaysLater.setDate(today.getDate() + 3);

    const expiringMembers = await prisma.memberPlans.findMany({
        where: {
            endDate: { gte: today, lte: threeDaysLater },
            planStatus: "ACTIVE",
            member: { isDeleted: false }
        },
        include: { member: true, plan: true }
    });

    for (const m of expiringMembers) {
        await sendPlanExpiryEmail({
            firstName: m.member.firstName,
            email: m.member.email,
            planName: m.plan.name,
            endDate: m.endDate.toLocaleDateString("en-IN")
        });
    }

    const pendingAfterExpiry = await prisma.memberPlans.findMany({
        where: {
            endDate: { lt: today },
            planStatus: "EXPIRED",
            paymentDetails: { some: { paymentStatus: "PENDING" } },
            member: { isDeleted: false }
        },
        include: { member: true, plan: true, paymentDetails: true }
    });

    for (const m of pendingAfterExpiry) {
        const pendingAmt = m.paymentDetails[0]?.pendingAmount || 0;
        await sendPendingPaymentAfterExpiryEmail({
            firstName: m.member.firstName,
            email: m.member.email,
            planName: m.plan.name,
            endDate: m.endDate.toLocaleDateString("en-IN"),
            pendingAmount: pendingAmt
        });
    }

    console.log("Daily notifications sent.");
})
