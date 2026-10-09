"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServiceRepository = void 0;
const pool_1 = require("../../db/pool");
exports.ServiceRepository = {
    async findByName(name) {
        const rows = await (0, pool_1.query)("SELECT * FROM services WHERE service_name = $1", [name]);
        return rows[0] ?? null;
    },
    async findActive() {
        return (0, pool_1.query)("SELECT * FROM services WHERE status = 'active' ORDER BY id");
    },
    async findById(id) {
        const rows = await (0, pool_1.query)("SELECT * FROM services WHERE id = $1", [id]);
        return rows[0] ?? null;
    },
};
//# sourceMappingURL=service.repository.js.map