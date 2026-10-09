"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const pool_1 = require("../../db/pool");
const env_1 = require("../../config/env");
const errorHandler_1 = require("../../middleware/errorHandler");
exports.AuthService = {
    async login(username, password) {
        const rows = await (0, pool_1.query)("SELECT * FROM admin_users WHERE username = $1", [username]);
        const admin = rows[0];
        if (!admin)
            throw new errorHandler_1.AppError(401, "Invalid credentials");
        const valid = await bcrypt_1.default.compare(password, admin.password_hash);
        if (!valid)
            throw new errorHandler_1.AppError(401, "Invalid credentials");
        const payload = { sub: admin.id, username: admin.username, role: admin.role };
        const accessToken = jsonwebtoken_1.default.sign(payload, env_1.env.JWT_ACCESS_SECRET, {
            expiresIn: env_1.env.JWT_ACCESS_TTL,
        });
        const refreshToken = jsonwebtoken_1.default.sign(payload, env_1.env.JWT_REFRESH_SECRET, {
            expiresIn: env_1.env.JWT_REFRESH_TTL,
        });
        return { accessToken, refreshToken, role: admin.role };
    },
    async createAdmin(username, password, role = "content_manager") {
        const passwordHash = await bcrypt_1.default.hash(password, 12);
        const rows = await (0, pool_1.query)("INSERT INTO admin_users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING *", [username, passwordHash, role]);
        return rows[0];
    },
    async updatePassword(username, newPassword) {
        const passwordHash = await bcrypt_1.default.hash(newPassword, 12);
        const rows = await (0, pool_1.query)("UPDATE admin_users SET password_hash = $2 WHERE username = $1 RETURNING *", [username, passwordHash]);
        if (!rows[0])
            throw new errorHandler_1.AppError(404, `No admin found with username "${username}"`);
        return rows[0];
    },
    refresh(refreshToken) {
        try {
            const payload = jsonwebtoken_1.default.verify(refreshToken, env_1.env.JWT_REFRESH_SECRET);
            const accessToken = jsonwebtoken_1.default.sign({ sub: payload.sub, username: payload.username, role: payload.role }, env_1.env.JWT_ACCESS_SECRET, { expiresIn: env_1.env.JWT_ACCESS_TTL });
            return { accessToken };
        }
        catch {
            throw new errorHandler_1.AppError(401, "Invalid or expired refresh token");
        }
    },
};
//# sourceMappingURL=auth.service.js.map