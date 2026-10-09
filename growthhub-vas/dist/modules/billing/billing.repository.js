"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillingRepository = void 0;
const pool_1 = require("../../db/pool");
exports.BillingRepository = {
    async create(params, client) {
        const sql = `INSERT INTO billing_transactions (user_id, subscription_id, amount, transaction_reference, status)
                 VALUES ($1, $2, $3, $4, 'initiated') RETURNING *`;
        const values = [params.userId, params.subscriptionId, params.amount, params.reference];
        const rows = client
            ? (await client.query(sql, values)).rows
            : await (0, pool_1.query)(sql, values);
        return rows[0];
    },
    async findByReference(reference) {
        const rows = await (0, pool_1.query)("SELECT * FROM billing_transactions WHERE transaction_reference = $1", [reference]);
        return rows[0] ?? null;
    },
    /** Idempotent: only moves initiated -> success/failed once. Safe to call twice for the same callback. */
    async markResolved(reference, status) {
        const rows = await (0, pool_1.query)(`UPDATE billing_transactions
       SET status = $2::text, payment_date = CASE WHEN $2::text = 'success' THEN now() ELSE payment_date END
       WHERE transaction_reference = $1 AND status = 'initiated'
       RETURNING *`, [reference, status]);
        return rows[0] ?? null;
    },
    async recentFailuresForSubscription(subscriptionId, sinceDays) {
        const rows = await (0, pool_1.query)(`SELECT COUNT(*)::text as count FROM billing_transactions
       WHERE subscription_id = $1 AND status = 'failed' AND created_at > now() - ($2::text || ' days')::interval`, [subscriptionId, sinceDays]);
        return Number(rows[0]?.count ?? 0);
    },
};
//# sourceMappingURL=billing.repository.js.map