"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runDailyMessageJob = runDailyMessageJob;
const subscription_repository_1 = require("../modules/subscriptions/subscription.repository");
const content_repository_1 = require("../modules/content/content.repository");
const ai_service_1 = require("../modules/ai/ai.service");
const sms_service_1 = require("../modules/sms/sms.service");
const logger_1 = require("../utils/logger");
const DEFAULT_CATEGORY = "motivation";
/**
 * UC-2 / UC-12: runs once a day. For every active subscriber, prefer a
 * pre-approved content item (cheap, human-reviewed); fall back to a live AI
 * generation if nothing approved is scheduled for that category today. Each
 * send is enqueued (not sent inline) so a slow SMS gateway can't stall the
 * whole batch.
 */
async function runDailyMessageJob() {
    const subscriptions = await subscription_repository_1.SubscriptionRepository.allActiveForDailyBatch();
    logger_1.logger.info({ count: subscriptions.length }, "Starting daily message batch");
    let enqueued = 0;
    for (const sub of subscriptions) {
        const category = sub.category ?? DEFAULT_CATEGORY;
        try {
            const approved = await content_repository_1.ContentRepository.findApprovedForCategory(category);
            const message = approved ? approved.message : await ai_service_1.AiService.generateForCategory(category);
            await sms_service_1.SmsService.enqueue(sub.user_id, sub.phone_number, message);
            enqueued += 1;
        }
        catch (err) {
            logger_1.logger.error({ err, subscriptionId: sub.id }, "Failed to prepare daily message for subscriber");
        }
    }
    logger_1.logger.info({ enqueued, total: subscriptions.length }, "Daily message batch complete");
    return { enqueued, total: subscriptions.length };
}
//# sourceMappingURL=dailyMessageJob.js.map