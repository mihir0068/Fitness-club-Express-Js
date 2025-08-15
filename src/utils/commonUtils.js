import prisma from "../config/db.js";
import { ViewType } from "../constants/ViewType.js";

export function getPlanAndMemberStatus(startDate, endDate) {
    const today = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    let planStatus;
    if (start > today) {
        planStatus = "INQUEUE";
    } else if (start <= today && end >= today) {
        planStatus = "ACTIVE";
    } else if (end < today) {
        planStatus = "INACTIVE";
    } else {
        planStatus = "INACTIVE"; // fallback
    }

    const memberStatus = planStatus === "ACTIVE" ? "ACTIVE" : "INACTIVE";

    return { planStatus, memberStatus };
}

export const getNonDeletedMembers = async (req, res, next) => {
    try {
        const members = await prisma.member.findMany({
            where: { isDeleted: false }
        });

        req.nonDeletedMembers = members;
        next();
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch non-deleted members" });
    }
};

// utils/getStatsDateRange.js
export function getDateRange(viewType, year, month = null) {
    let startDate, endDate;

    switch (viewType.trim()) {
        case ViewType.MONTHLY:
            if (!month) throw new Error("Month is required for monthly view");
            startDate = new Date(year, month - 1, 1); // month is 0-based in JS
            endDate = new Date(year, month, 0); // last day of given month
            break;

        case ViewType.QUARTERLY:
            const quarter = Math.floor(((month || new Date().getMonth() + 1) - 1) / 3) + 1;
            const qStartMonth = (quarter - 1) * 3;
            startDate = new Date(year, qStartMonth, 1);
            endDate = new Date(year, qStartMonth + 3, 0);
            break;

        case ViewType.HALF_YEARLY:
            const half = month && month <= 6 ? 1 : 2;
            const hStartMonth = half === 1 ? 0 : 6;
            startDate = new Date(year, hStartMonth, 1);
            endDate = new Date(year, hStartMonth + 6, 0);
            break;

        case ViewType.YEARLY:
            startDate = new Date(year, 0, 1);
            endDate = new Date(year, 11, 31);
            break;

        default:
            throw new Error("Invalid viewType");
    }

    return { startDate, endDate };
}
