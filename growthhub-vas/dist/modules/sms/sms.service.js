"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SmsService = void 0;
const pool_1 = require("../../db/pool");
const smsGateway_1 = require("./smsGateway");
const queue_1 = require("../../queue/queue");
exports.SmsService = {
    /** Send immediately (used for time-sensitive messages like subscribe confirmation). */
    async sendNow(userId, phoneNumber, message) {
        const [log] = await (0, pool_1.query)(`INSERT INTO sms_logs (user_id, message, delivery_status) VALUES ($1, $2, 'queued') RETURNING id`, [userId, message]);
        const result = await (0, smsGateway_1.sendSms)(phoneNumber, message);
        await (0, pool_1.query)(`UPDATE sms_logs SET delivery_status = $2, sent_date = now() WHERE id = $1`, [log.id, result.status === "sent" ? "sent" : "failed"]);
        return result;
    },
    /** Enqueue for the worker pool - used for the daily batch so the scheduler stays fast. */
    async enqueue(userId, phoneNumber, message) {
        const [log] = await (0, pool_1.query)(`INSERT INTO sms_logs (user_id, message, delivery_status) VALUES ($1, $2, 'queued') RETURNING id`, [userId, message]);
        await queue_1.smsQueue.add("send-sms", { logId: log.id, phoneNumber, message });
    },
    async markDelivered(logId, status) {
        await (0, pool_1.query)(`UPDATE sms_logs SET delivery_status = $2, sent_date = now() WHERE id = $1`, [logId, status]);
    },
};
//# sourceMappingURL=sms.service.js.map