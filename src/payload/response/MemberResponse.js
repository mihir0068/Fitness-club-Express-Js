import { convertDatetoString } from "../../utils/dateRangeUtil.js";
import { MemberPlanResponse } from "./MemberPlanResponse.js";

export class MemberResponse {
    constructor({ id, firstName, lastName, email, mobileNo, isDeleted, joinDate, dateOfbirth, status, planId, gymId, memberPlans }) {
        this.id = id || undefined;
        this.gymId = gymId || undefined;
        this.firstName = firstName || undefined;
        this.lastName = lastName || undefined;
        this.email = email || undefined;
        this.mobileNo = mobileNo || undefined;
        this.isDeleted = isDeleted || undefined;
        this.joinDate = convertDatetoString(joinDate) || undefined;
        this.dateOfbirth = convertDatetoString(dateOfbirth) || undefined;
        this.status = status || undefined;
        this.plans = memberPlans?.map(plan => new MemberPlanResponse(plan)) || undefined;
    }
}