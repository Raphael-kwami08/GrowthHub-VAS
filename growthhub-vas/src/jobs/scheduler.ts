import cron from "node-cron";
import { env } from "../config/env";
import { runDailyMessageJob } from "./dailyMessageJob";
import { runRenewalJob } from "./renewalJob";
import { logger } from "../utils/logger";

export function startScheduler() {
  const hour = env.DAILY_MESSAGE_SEND_HOUR;

  // Daily content send at the configured hour.
  cron.schedule(`0 ${hour} * * *`, async () => {
    try {
      await runDailyMessageJob();
    } catch (err) {
      logger.error({ err }, "Daily message job crashed");
    }
  });

  // Renewal check shortly before content send, so newly-suspended users
  // don't get billed content the same run.
  cron.schedule(`30 ${Math.max(0, hour - 1)} * * *`, async () => {
    try {
      await runRenewalJob();
    } catch (err) {
      logger.error({ err }, "Renewal job crashed");
    }
  });

  logger.info({ sendHour: hour }, "Scheduler started (daily message + renewal jobs)");
}
