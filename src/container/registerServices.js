"use strict";

const DIContainer = require("./DIContainer");
const Logger = require("../services/Logger");
const PaymentGateway = require("../services/PaymentGateway");
const StudentService = require("../services/StudentService");
const ReceiptService = require("../services/ReceiptService");
const PaymentService = require("../services/PaymentService");

const TOKENS = Object.freeze({
    LOGGER: "Logger",
    GATEWAY: "PaymentGateway",
    STUDENTS: "StudentService",
    RECEIPT: "ReceiptService",
    PAYMENT: "PaymentService"
});

function buildContainer() {
    const container = new DIContainer();

    container
        .register(TOKENS.LOGGER, () => new Logger(), "singleton")
        .register(TOKENS.GATEWAY,
            ({ resolve }) => new PaymentGateway(resolve(TOKENS.LOGGER)), "singleton")
        .register(TOKENS.STUDENTS, () => new StudentService(), "scoped")
        .register(TOKENS.RECEIPT,
            ({ resolve }) => new ReceiptService(resolve(TOKENS.LOGGER)), "transient")
        .register(TOKENS.PAYMENT,
            ({ resolve }) => new PaymentService(
                resolve(TOKENS.GATEWAY),
                resolve(TOKENS.STUDENTS),
                resolve(TOKENS.RECEIPT),
                resolve(TOKENS.LOGGER)
            ), "scoped");

    return container;
}

module.exports = { buildContainer, TOKENS };
