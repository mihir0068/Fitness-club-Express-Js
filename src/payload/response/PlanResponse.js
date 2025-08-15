import { convertDatetoString } from "../../utils/dateRangeUtil.js";

export default class PlanResponseDto {
    constructor(plan) {
        this.id = plan.id;
        this.name = plan.name;
        this.price = plan.price;
        this.duration = plan.duration;
        this.validFrom = plan.validFrom ? convertDatetoString(plan.validFrom) : null;
        this.validTill = plan.validTill ? convertDatetoString(plan.validTill) : null;
        this.gymId = plan.gymId;
    }
}