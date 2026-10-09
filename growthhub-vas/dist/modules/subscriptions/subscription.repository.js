"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionRepository = void 0;
const pool_1 = require("../../db/pool");
exports.SubscriptionRepository = {
    async createPending(userId, serviceId, renewalDate) {
        const rows = await (0, pool_1.query)(`INSERT INTO subscriptions (user_id, service_id, renewal_date, status)
       VALUES ($1, $2, $3, 'pending') RETURNING *`, [userId, serviceId, renewalDate]);
        return rows[0];
    },
    async activate(subscriptionId) {
        const rows = await (0, pool_1.query)(`UPDATE subscriptions SET status = 'active' WHERE id = $1 RETURNING *`, [subscriptionId]);
        return rows[0] ?? null;
    },
    async suspend(subscriptionId) {
        const rows = await (0, pool_1.query)(`UPDATE subscriptions SET status = 'suspended' WHERE id = $1 RETURNING *`, [subscriptionId]);
        return rows[0] ?? null;
    },
    async cancel(subscriptionId) {
        const rows = await (0, pool_1.query)(`UPDATE subscriptions SET status = 'cancelled' WHERE id = $1 RETURNING *`, [subscriptionId]);
        return rows[0] ?? null;
    },
    async findActiveByUser(userId) {
        const rows = await (0, pool_1.query)(`SELECT * FROM subscriptions WHERE user_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1`, [userId]);
        return rows[0] ?? null;
    },
    async findDueForRenewal() {
        return (0, pool_1.query)(`SELECT * FROM subscriptions WHERE status = 'active' AND renewal_date <= now()`);
    },
    async bumpRenewalDate(subscriptionId, nextRenewal) {
        await (0, pool_1.query)(`UPDATE subscriptions SET renewal_date = $2 WHERE id = $1`, [subscriptionId, nextRenewal]);
    },
    async allActiveForDailyBatch() {
        return (0, pool_1.query)(`SELECT s.*, u.phone_number, u.category
       FROM subscriptions s
       JOIN users u ON u.id = s.user_id
       WHERE s.status = 'active'`);
    },
};
//# sourceMappingURL=subscription.repository.js.map