"use strict";

class PaymentService {
    constructor(gateway, students, receiptService, logger) {
        this.gateway = gateway;
        this.students = students;
        this.receiptService = receiptService;
        this.logger = logger;
    }

    async pay(studentId, amount, purpose) {
        if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
            throw new Error("Укажите сумму от 1 до 1 000 000 ₽");
        }

        const student = this.students.getStudent(studentId);
        if (!student) throw new Error("Студент не найден");

        const payment = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            studentId,
            amount,
            purpose
        };

        const gatewayResult = await this.gateway.processPayment(payment);
        if (!gatewayResult.success) throw new Error("Платёж не прошёл");

        const receipt = this.receiptService.generate(payment);
        this.logger.log(`Payment completed for ${student.name}`);

        return {
            student,
            payment: gatewayResult,
            purpose,
            receipt,
            status: "success"
        };
    }
}
module.exports = PaymentService;
