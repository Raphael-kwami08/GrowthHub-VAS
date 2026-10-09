import { Router } from "express";
import { z } from "zod";
import { asyncHandler, AppError } from "../../middleware/errorHandler";
import { requireAuth, requireRole } from "./auth.middleware";
import { AuthService } from "./auth.service";
import { UserRepository } from "../users/user.repository";
import { ContentRepository } from "../content/content.repository";
import { ServiceRepository } from "../services/service.repository";
import { query } from "../../db/pool";

export const adminRouter = Router();

const LoginSchema = z.object({ username: z.string().min(1), password: z.string().min(1) });

adminRouter.post(
  "/auth/login",
  asyncHandler(async (req, res) => {
    const { username, password } = LoginSchema.parse(req.body);
    const result = await AuthService.login(username, password);
    res.json(result);
  })
);

adminRouter.post(
  "/auth/refresh",
  asyncHandler(async (req, res) => {
    const { refreshToken } = z.object({ refreshToken: z.string() }).parse(req.body);
    res.json(AuthService.refresh(refreshToken));
  })
);

// Everything below requires a valid admin session.
adminRouter.use(requireAuth);

// --- Users (UC-8) ---
adminRouter.get(
  "/users",
  asyncHandler(async (req, res) => {
    const { search, limit = "50", offset = "0" } = req.query as Record<string, string>;
    const users = await UserRepository.search(search, Number(limit), Number(offset));
    res.json(users);
  })
);

adminRouter.get(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const user = await UserRepository.findById(Number(req.params.id));
    if (!user) throw new AppError(404, "User not found");
    res.json(user);
  })
);

// --- Content (UC-9) ---
const CreateContentSchema = z.object({
  serviceId: z.number(),
  category: z.string(),
  message: z.string().max(320),
  scheduledDate: z.string().optional(),
});

adminRouter.post(
  "/content",
  requireRole("super_admin", "content_manager"),
  asyncHandler(async (req, res) => {
    const body = CreateContentSchema.parse(req.body);
    const content = await ContentRepository.create({
      serviceId: body.serviceId,
      category: body.category,
      message: body.message,
      createdBy: req.admin!.sub,
      isAiGenerated: false,
      scheduledDate: body.scheduledDate,
    });
    res.status(201).json(content);
  })
);

adminRouter.get(
  "/content/pending",
  requireRole("super_admin", "content_manager"),
  asyncHandler(async (_req, res) => {
    res.json(await ContentRepository.listPendingReview());
  })
);

adminRouter.post(
  "/content/:id/approve",
  requireRole("super_admin", "content_manager"),
  asyncHandler(async (req, res) => {
    const content = await ContentRepository.setApproval(Number(req.params.id), "approved");
    if (!content) throw new AppError(404, "Content not found");
    res.json(content);
  })
);

adminRouter.post(
  "/content/:id/reject",
  requireRole("super_admin", "content_manager"),
  asyncHandler(async (req, res) => {
    const content = await ContentRepository.setApproval(Number(req.params.id), "rejected");
    if (!content) throw new AppError(404, "Content not found");
    res.json(content);
  })
);

// --- Services catalog ---
adminRouter.get(
  "/services",
  asyncHandler(async (_req, res) => {
    res.json(await ServiceRepository.findActive());
  })
);

// --- Analytics (UC-10) ---
adminRouter.get(
  "/analytics/daily",
  asyncHandler(async (req, res) => {
    const days = Math.min(Number((req.query.days as string) ?? 14), 60);
    const rows = await query<{ day: string; new_subscriptions: string; revenue: string }>(
      `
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
      `,
      [days]
    );
    res.json(rows);
  })
);

adminRouter.get(
  "/analytics/overview",
  asyncHandler(async (_req, res) => {
    const [subscriberCounts] = await query<{
      active: string;
      cancelled: string;
      suspended: string;
    }>(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'active') AS active,
        COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled,
        COUNT(*) FILTER (WHERE status = 'suspended') AS suspended
      FROM subscriptions
    `);

    const [revenue] = await query<{ today: string; month: string }>(`
      SELECT
        COALESCE(SUM(amount) FILTER (WHERE payment_date::date = CURRENT_DATE), 0)::text AS today,
        COALESCE(SUM(amount) FILTER (WHERE date_trunc('month', payment_date) = date_trunc('month', now())), 0)::text AS month
      FROM billing_transactions WHERE status = 'success'
    `);

    const [delivery] = await query<{ sent: string; failed: string }>(`
      SELECT
        COUNT(*) FILTER (WHERE delivery_status IN ('sent','delivered'))::text AS sent,
        COUNT(*) FILTER (WHERE delivery_status = 'failed')::text AS failed
      FROM sms_logs WHERE created_at > now() - interval '7 days'
    `);

    const categories = await query<{ category: string; count: string }>(`
      SELECT COALESCE(u.category, 'Unspecified') AS category, COUNT(*)::text AS count
      FROM subscriptions s
      JOIN users u ON u.id = s.user_id
      WHERE s.status = 'active'
      GROUP BY COALESCE(u.category, 'Unspecified')
      ORDER BY count DESC
    `);

    res.json({ subscribers: subscriberCounts, revenue, delivery, categories });
  })
);
