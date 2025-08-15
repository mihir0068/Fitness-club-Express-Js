import { PaymentHistoryResponse } from "./PaymentHistoryResponse.js";

export class PaymentResponse {
    constructor({ id, amountPaid, originalAmount, discountAmount, discountPercentage, finalAmount, paymentStatus, pendingAmount, paymentReceiedSummary }) {
        this.amountPaid = amountPaid;
        this.originalAmount = originalAmount;
        this.discountAmount = discountAmount;
        this.discountPercentage = discountPercentage;
        this.finalAmount = finalAmount;
        this.paymentStatus = paymentStatus;
        this.pendingAmount = pendingAmount;
        this.paymentHistory = paymentReceiedSummary?.map(summary => new PaymentHistoryResponse(summary)) || [];
    }
}
