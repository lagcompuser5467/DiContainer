"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { buildContainer, TOKENS } = require("./container/registerServices");

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const publicDir = path.join(__dirname, "..", "public");
const container = buildContainer();
const payments = [];

function sendJson(res, status, data) {
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
    });
    res.end(JSON.stringify(data));
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        req.on("data", (chunk) => {
            body += chunk;
            if (body.length > 10_000) {
                reject(new Error("Request body is too large"));
                req.destroy();
            }
        });
        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch {
                reject(new Error("Некорректный JSON"));
            }
        });
        req.on("error", reject);
    });
}

async function withScope(handler) {
    const scope = container.createScope();
    try {
        return await handler(scope);
    } finally {
        await scope.dispose();
    }
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

    if (req.method === "GET" && url.pathname === "/api/health") {
        return sendJson(res, 200, { status: "ok", service: "college-payment-di" });
    }

    if (req.method === "GET" && url.pathname === "/api/payments") {
        return sendJson(res, 200, { payments });
    }

    if (req.method === "GET" && url.pathname === "/api/di-info") {
        return sendJson(res, 200, {
            lifetimes: [
                { name: "Singleton", description: "Один экземпляр на всё приложение", services: ["Logger", "PaymentGateway"] },
                { name: "Scoped", description: "Один экземпляр на один HTTP-запрос", services: ["StudentService", "PaymentService"] },
                { name: "Transient", description: "Новый экземпляр при каждом resolve", services: ["ReceiptService"] }
            ]
        });
    }

    if (req.method === "POST" && url.pathname === "/api/payments") {
        try {
            const body = await readBody(req);
            const studentId = String(body.studentId || "").trim();
            const purpose = String(body.purpose || "Оплата обучения").trim().slice(0, 100);
            const amount = Number(body.amount);

            if (!studentId || studentId.length > 40) {
                return sendJson(res, 400, { error: "Укажите корректный ID студента" });
            }

            const result = await withScope(async (scope) => {
                const paymentService = scope.resolve(TOKENS.PAYMENT);
                return paymentService.pay(studentId, amount, purpose);
            });

            payments.unshift(result);
            if (payments.length > 50) payments.length = 50;

            return sendJson(res, 201, { message: "Демонстрационный платёж создан", result });
        } catch (error) {
            return sendJson(res, 400, { error: error.message || "Не удалось создать платёж" });
        }
    }

    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        return fs.createReadStream(path.join(publicDir, "index.html")).pipe(res);
    }

    if (req.method === "GET" && url.pathname === "/styles.css") {
        res.writeHead(200, { "Content-Type": "text/css; charset=utf-8" });
        return fs.createReadStream(path.join(publicDir, "styles.css")).pipe(res);
    }

    if (req.method === "GET" && url.pathname === "/app.js") {
        res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
        return fs.createReadStream(path.join(publicDir, "app.js")).pipe(res);
    }

    return sendJson(res, 404, { error: "Маршрут не найден" });
});

server.listen(PORT, HOST, () => {
    console.log(`\nCollege Payment DI запущен: http://localhost:${PORT}`);
    console.log(`Сервер слушает ${HOST}:${PORT}\n`);
});

async function shutdown() {
    server.close(async () => {
        await container.dispose();
        process.exit(0);
    });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
