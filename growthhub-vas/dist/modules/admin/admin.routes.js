"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const errorHandler_1 = require("../../middleware/errorHandler");
const auth_middleware_1 = require("./auth.middleware");
const auth_service_1 = require("./auth.service");
const user_repository_1 = require("../users/user.repository");
const content_repository_1 = require("../content/content.repository");
const service_repository_1 = require("../services/service.repository");
const pool_1 = require("../../db/pool");
exports.adminRouter = (0, express_1.Router)();
const LoginSchema = zod_1.z.object({ username: zod_1.z.string().min(1), password: zod_1.z.string().min(1) });
exports.adminRouter.post("/auth/login", (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { username, password } = LoginSchema.parse(req.body);
    const result = await auth_service_1.AuthService.login(username, password);
    res.json(result);
}));
exports.adminRouter.post("/auth/refresh", (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { refreshToken } = zod_1.z.object({ refreshToken: zod_1.z.string() }).parse(req.body);
    res.json(auth_service_1.AuthService.refresh(refreshToken));
}));
// Everything below requires a valid admin session.
exports.adminRouter.use(auth_middleware_1.requireAuth);
// --- Users (UC-8) ---
exports.adminRouter.get("/users", (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { search, limit = "50", offset = "0" } = req.query;
    const users = await user_repository_1.UserRepository.search(search, Number(limit), Number(offset));
    res.json(users);
}));
exports.adminRouter.get("/users/:id", (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const user = await user_repository_1.UserRepository.findById(Number(req.params.id));
    if (!user)
        throw new errorHandler_1.AppError(404, "User not found");
    res.json(user);
}));
// --- Content (UC-9) ---
const CreateContentSchema = zod_1.z.object({
    serviceId: zod_1.z.number(),
    category: zod_1.z.string(),
    message: zod_1.z.string().max(320),
    scheduledDate: zod_1.z.string().optional(),
});
exports.adminRouter.post("/content", (0, auth_middleware_1.requireRole)("super_admin", "content_manager"), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = CreateContentSchema.parse(req.body);
    const content = await content_repository_1.ContentRepository.create({
        serviceId: body.serviceId,
        category: body.category,
        message: body.message,
        createdBy: req.admin.sub,
        isAiGenerated: false,
        scheduledDate: body.scheduledDate,
    });
    res.status(201).json(content);
}));
exports.adminRouter.get("/content/pending", (0, auth_middleware_1.requireRole)("super_admin", "content_manager"), (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    res.json(await content_repository_1.ContentRepository.listPendingReview());
}));
exports.adminRouter.post("/content/:id/approve", (0, auth_middleware_1.requireRole)("super_admin", "content_manager"), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const content = await content_repository_1.ContentRepository.setApproval(Number(req.params.id), "approved");
    if (!content)
        throw new errorHandler_1.AppError(404, "Content not found");
    res.json(content);
}));
exports.adminRouter.post("/content/:id/reject", (0, auth_middleware_1.requireRole)("super_admin", "content_manager"), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const content = await content_repository_1.ContentRepository.setApproval(Number(req.params.id), "rejected");
    if (!content)
        throw new errorHandler_1.AppError(404, "Content not found");
    res.json(content);
}));
// --- Services catalog ---
exports.adminRouter.get("/services", (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    res.json(await service_repository_1.ServiceRepository.findActive());
}));
// --- Analytics (UC-10) ---
exports.adminRouter.get("/analytics/daily", (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const days = Math.min(Number(req.query.days ?? 14), 60);
    const rows = await (0, pool_1.query)(`
      SELECT
        d.day::date::text AS day,
        COALESCE(sub_counts.count, 0)::text AS new_subscriptions,
        COALESCE(rev.total, 0)::text AS revenue
      FROM generate_series(CURRENT_DATE - ($1::int - 1), CURRENT_DATE, interval '1 day') AS d(day)
      LEFT JOIN (
        SELECT start_date::date AS day, COUNT(*) AS count
        FROM subscriptions GROUP BY start_date::date
      ) sub_counts ON sub_counts.day = d.day
      LEFT JOIN (
        SELECT payment_date::date AS day, SUM(amount) AS total
        FROM billing_transactions WHERE status = 'success' GROUP BY payment_date::date
      ) rev ON rev.day = d.day
      ORDER BY d.day
      `, [days]);
    res.json(rows);
}));
exports.adminRouter.get("/analytics/overview", (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const [subscriberCounts] = await (0, pool_1.query)(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'active') AS active,
        COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled,
        COUNT(*) FILTER (WHERE status = 'suspended') AS suspended
      FROM subscriptions
    `);
    const [revenue] = await (0, pool_1.query)(`
      SELECT
        COALESCE(SUM(amount) FILTER (WHERE payment_date::date = CURRENT_DATE), 0)::text AS today,
        COALESCE(SUM(amount) FILTER (WHERE date_trunc('month', payment_date) = date_trunc('month', now())), 0)::text AS month
      FROM billing_transactions WHERE status = 'success'
    `);
    const [delivery] = await (0, pool_1.query)(`
      SELECT
        COUNT(*) FILTER (WHERE delivery_status IN ('sent','delivered'))::text AS sent,
        COUNT(*) FILTER (WHERE delivery_status = 'failed')::text AS failed
      FROM sms_logs WHERE created_at > now() - interval '7 days'
    `);
    const categories = await (0, pool_1.query)(`
      SELECT COALESCE(u.category, 'Unspecified') AS category, COUNT(*)::text AS count
      FROM subscriptions s
      JOIN users u ON u.id = s.user_id
      WHERE s.status = 'active'
      GROUP BY COALESCE(u.category, 'Unspecified')
      ORDER BY count DESC
    `);
    res.json({ subscribers: subscriberCounts, revenue, delivery, categories });
}));
//# sourceMappingURL=admin.routes.js.map