import { convertDatetoString } from "../../utils/dateRangeUtil.js";

export class PaymentHistoryResponse {
    constructor({ id, nextPaymentDate, paymentMethod, receivedAmount, user }) {
        this.nextPaymentDate = nextPaymentDate ? convertDatetoString(nextPaymentDate) : undefined;
        this.paymentMethod = paymentMethod;
        this.receivedAmount = receivedAmount;
         this.collectedBy = user ? `${user.firstName} ${user.lastName}` : undefined;
    }
}