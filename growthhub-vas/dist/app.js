"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const pino_http_1 = __importDefault(require("pino-http"));
const logger_1 = require("./utils/logger");
const errorHandler_1 = require("./middleware/errorHandler");
const ussd_routes_1 = require("./modules/ussd/ussd.routes");
const billing_routes_1 = require("./modules/billing/billing.routes");
const admin_routes_1 = require("./modules/admin/admin.routes");
const sms_routes_1 = require("./modules/sms/sms.routes");
function createApp() {
    const app = (0, express_1.default)();
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)());
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true })); // most USSD aggregators POST form-encoded
    app.use((0, pino_http_1.default)({ logger: logger_1.logger }));
    // Public-facing endpoints get a tighter rate limit than the admin API.
    const publicLimiter = (0, express_rate_limit_1.default)({ windowMs: 60_000, limit: 120 });
    app.get("/health", (_req, res) => res.json({ status: "ok" }));
    app.use("/ussd", publicLimiter, ussd_routes_1.ussdRouter);
    app.use("/billing", publicLimiter, billing_routes_1.billingRouter);
    app.use("/sms", publicLimiter, sms_routes_1.smsInboundRouter);
    app.use("/admin", admin_routes_1.adminRouter);
    app.use(errorHandler_1.notFoundHandler);
    app.use(errorHandler_1.errorHandler);
    return app;
}
//# sourceMappingURL=app.js.map