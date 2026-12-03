"use strict";

// Демонстрационный шлюз: реального списания денег нет.
class PaymentGateway {
    constructor(logger) {
        this.logger = logger;
    }

    async processPayment(payment) {
        this.logger.log(`Demo payment processed: ${payment.id}`);
        return {
            success: true,
            transactionId: `DEMO-${payment.id}`,
            amount: payment.amount
        };
    }
}
module.exports = PaymentGateway;
