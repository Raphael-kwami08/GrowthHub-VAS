import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import { logger } from "./utils/logger";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { ussdRouter } from "./modules/ussd/ussd.routes";
import { billingRouter } from "./modules/billing/billing.routes";
import { adminRouter } from "./modules/admin/admin.routes";
import { smsInboundRouter } from "./modules/sms/sms.routes";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true })); // most USSD aggregators POST form-encoded
  app.use(pinoHttp({ logger }));

  // Public-facing endpoints get a tighter rate limit than the admin API.
  const publicLimiter = rateLimit({ windowMs: 60_000, limit: 120 });

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/ussd", publicLimiter, ussdRouter);
  app.use("/billing", publicLimiter, billingRouter);
  app.use("/sms", publicLimiter, smsInboundRouter);
  app.use("/admin", adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
