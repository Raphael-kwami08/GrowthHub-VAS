"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startScheduler = startScheduler;
const node_cron_1 = __importDefault(require("node-cron"));
const env_1 = require("../config/env");
const dailyMessageJob_1 = require("./dailyMessageJob");
const renewalJob_1 = require("./renewalJob");
const logger_1 = require("../utils/logger");
function startScheduler() {
    const hour = env_1.env.DAILY_MESSAGE_SEND_HOUR;
    // Daily content send at the configured hour.
    node_cron_1.default.schedule(`0 ${hour} * * *`, async () => {
        try {
            await (0, dailyMessageJob_1.runDailyMessageJob)();
        }
        catch (err) {
            logger_1.logger.error({ err }, "Daily message job crashed");
        }
    });
    // Renewal check shortly before content send, so newly-suspended users
    // don't get billed content the same run.
    node_cron_1.default.schedule(`30 ${Math.max(0, hour - 1)} * * *`, async () => {
        try {
            await (0, renewalJob_1.runRenewalJob)();
        }
        catch (err) {
            logger_1.logger.error({ err }, "Renewal job crashed");
        }
    });
    logger_1.logger.info({ sendHour: hour }, "Scheduler started (daily message + renewal jobs)");
}
//# sourceMappingURL=scheduler.js.map