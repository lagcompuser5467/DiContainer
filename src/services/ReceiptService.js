"use strict";

class ReceiptService {
    constructor(logger) {
        this.logger = logger;
        this.instanceId = `receipt-${Math.random().toString(36).slice(2, 8)}`;
    }

    generate(payment) {
        this.logger.log(`Receipt generated for ${payment.id}`);
        return {
            receiptId: `R-${payment.id}`,
            amount: payment.amount,
            createdAt: new Date().toISOString(),
            instanceId: this.instanceId
        };
    }
}
module.exports = ReceiptService;
