"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContentRepository = void 0;
const pool_1 = require("../../db/pool");
exports.ContentRepository = {
    async create(params) {
        const rows = await (0, pool_1.query)(`INSERT INTO content (service_id, category, message, created_by, is_ai_generated, scheduled_date)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`, [
            params.serviceId,
            params.category,
            params.message,
            params.createdBy,
            params.isAiGenerated,
            params.scheduledDate ?? null,
        ]);
        return rows[0];
    },
    async setApproval(id, status) {
        const rows = await (0, pool_1.query)(`UPDATE content SET approval_status = $2 WHERE id = $1 RETURNING *`, [id, status]);
        return rows[0] ?? null;
    },
    async listPendingReview() {
        return (0, pool_1.query)(`SELECT * FROM content WHERE approval_status = 'pending' ORDER BY created_at`);
    },
    /** Pull one approved, scheduled-for-today (or evergreen) item for a category - used by the daily batch as a cheaper alternative to always calling the AI API live. */
    async findApprovedForCategory(category) {
        const rows = await (0, pool_1.query)(`SELECT * FROM content
       WHERE category = $1 AND approval_status = 'approved'
         AND (scheduled_date IS NULL OR scheduled_date = CURRENT_DATE)
       ORDER BY random() LIMIT 1`, [category]);
        return rows[0] ?? null;
    },
};
//# sourceMappingURL=content.repository.js.map