"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const pool_1 = require("../../db/pool");
exports.UserRepository = {
    async findByPhone(phoneNumber) {
        const rows = await (0, pool_1.query)("SELECT * FROM users WHERE phone_number = $1", [phoneNumber]);
        return rows[0] ?? null;
    },
    async findOrCreateByPhone(phoneNumber) {
        const existing = await this.findByPhone(phoneNumber);
        if (existing)
            return existing;
        const rows = await (0, pool_1.query)("INSERT INTO users (phone_number) VALUES ($1) RETURNING *", [phoneNumber]);
        return rows[0];
    },
    async updateCategory(userId, category) {
        const rows = await (0, pool_1.query)("UPDATE users SET category = $2, updated_at = now() WHERE id = $1 RETURNING *", [userId, category]);
        return rows[0] ?? null;
    },
    async search(term, limit, offset) {
        if (term) {
            return (0, pool_1.query)(`SELECT * FROM users WHERE phone_number ILIKE $1 OR name ILIKE $1
         ORDER BY created_at DESC LIMIT $2 OFFSET $3`, [`%${term}%`, limit, offset]);
        }
        return (0, pool_1.query)("SELECT * FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2", [limit, offset]);
    },
    async findById(id) {
        const rows = await (0, pool_1.query)("SELECT * FROM users WHERE id = $1", [id]);
        return rows[0] ?? null;
    },
};
//# sourceMappingURL=user.repository.js.map