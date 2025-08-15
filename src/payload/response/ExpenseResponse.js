import { convertDatetoString } from "../../utils/dateRangeUtil.js";

export class ExpenseResponse {
  constructor({ id, expenseAmount, expenseDesc, expenseDate, expenseType, gymId }) {
    this.id = id;
    this.gymId = gymId;
    this.expenseAmount = expenseAmount;
    this.expenseDesc = expenseDesc;
    this.expenseDate = convertDatetoString(expenseDate);
    this.expenseType = expenseType;
  }
}