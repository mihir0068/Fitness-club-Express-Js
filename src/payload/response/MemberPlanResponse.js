import { convertDatetoString } from "../../utils/dateRangeUtil.js";
import { PaymentResponse } from "./PaymentResponse.js";

export class MemberPlanResponse {
    constructor({ id, startDate, endDate, planStatus, plan, paymentDetails }) {
        this.id = id;
        this.startDate = convertDatetoString(startDate);
        this.endDate = convertDatetoString(endDate);
        this.planStatus = planStatus;
        this.planName = plan.name;
        this.paymentDetails = paymentDetails?.map(payment => new PaymentResponse(payment)) || [];
    }
}