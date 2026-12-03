"use strict";

const form = document.querySelector("#payment-form");
const submitButton = document.querySelector("#submit-btn");
const message = document.querySelector("#form-message");
const paymentsBody = document.querySelector("#payments-body");

function money(value) {
    return new Intl.NumberFormat("ru-RU", {
        style: "currency", currency: "RUB", maximumFractionDigits: 0
    }).format(value);
}

function showMessage(text, type) {
    message.textContent = text;
    message.className = `message ${type}`;
}

async function loadPayments() {
    try {
        const response = await fetch("/api/payments");
        const data = await response.json();
        const items = data.payments || [];

        document.querySelector("#total-count").textContent = items.length;
        document.querySelector("#success-count").textContent = items.filter(p => p.status === "success").length;
        document.querySelector("#total-amount").textContent =
            money(items.reduce((sum, item) => sum + Number(item.payment.amount), 0));

        if (!items.length) {
            paymentsBody.innerHTML = '<tr><td colspan="5" class="empty">Операций пока нет. Создайте первый платёж.</td></tr>';
            return;
        }

        paymentsBody.innerHTML = items.map(item => `
          <tr>
            <td><b>${escapeHtml(item.student.name)}</b><br><small>${escapeHtml(item.student.group)}</small></td>
            <td>${escapeHtml(item.purpose)}</td>
            <td class="amount-cell">${money(item.payment.amount)}</td>
            <td>${escapeHtml(item.receipt.receiptId)}</td>
            <td><span class="status">Успешно</span></td>
          </tr>`).join("");
    } catch {
        showMessage("Не удалось загрузить историю операций", "error");
    }
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submitButton.disabled = true;
    showMessage("Обрабатываем демонстрационный платёж…", "");

    const payload = {
        studentId: form.studentId.value.trim(),
        purpose: form.purpose.value,
        amount: Number(form.amount.value)
    };

    try {
        const response = await fetch("/api/payments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || "Ошибка платежа");

        showMessage(`Платёж создан. Чек: ${data.result.receipt.receiptId}`, "success");
        form.amount.value = "";
        await loadPayments();
    } catch (error) {
        showMessage(error.message, "error");
    } finally {
        submitButton.disabled = false;
    }
});

document.querySelector("#refresh-btn").addEventListener("click", loadPayments);
loadPayments();
