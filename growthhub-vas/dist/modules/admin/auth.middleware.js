"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requireRole = requireRole;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../../config/env");
const errorHandler_1 = require("../../middleware/errorHandler");
function requireAuth(req, _res, next) {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer "))
        return next(new errorHandler_1.AppError(401, "Missing bearer token"));
    try {
        const token = header.slice("Bearer ".length);
        req.admin = jsonwebtoken_1.default.verify(token, env_1.env.JWT_ACCESS_SECRET);
        next();
    }
    catch {
        next(new errorHandler_1.AppError(401, "Invalid or expired token"));
    }
}
function requireRole(...roles) {
    return (req, _res, next) => {
        if (!req.admin)
            return next(new errorHandler_1.AppError(401, "Not authenticated"));
        if (!roles.includes(req.admin.role))
            return next(new errorHandler_1.AppError(403, "Insufficient permissions"));
        next();
    };
}
//# sourceMappingURL=auth.middleware.js.map