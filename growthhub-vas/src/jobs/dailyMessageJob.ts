import { SubscriptionRepository } from "../modules/subscriptions/subscription.repository";
import { ContentRepository } from "../modules/content/content.repository";
import { AiService } from "../modules/ai/ai.service";
import { SmsService } from "../modules/sms/sms.service";
import { logger } from "../utils/logger";

const DEFAULT_CATEGORY = "motivation";

/**
 * UC-2 / UC-12: runs once a day. For every active subscriber, prefer a
 * pre-approved content item (cheap, human-reviewed); fall back to a live AI
 * generation if nothing approved is scheduled for that category today. Each
 * send is enqueued (not sent inline) so a slow SMS gateway can't stall the
 * whole batch.
 */
export async function runDailyMessageJob() {
  const subscriptions = await SubscriptionRepository.allActiveForDailyBatch();
  logger.info({ count: subscriptions.length }, "Starting daily message batch");

  let enqueued = 0;
  for (const sub of subscriptions) {
    const category = sub.category ?? DEFAULT_CATEGORY;
    try {
      const approved = await ContentRepository.findApprovedForCategory(category);
      const message = approved ? approved.message : await AiService.generateForCategory(category);
      await SmsService.enqueue(sub.user_id, sub.phone_number, message);
      enqueued += 1;
    } catch (err) {
      logger.error({ err, subscriptionId: sub.id }, "Failed to prepare daily message for subscriber");
    }
  }

  logger.info({ enqueued, total: subscriptions.length }, "Daily message batch complete");
  return { enqueued, total: subscriptions.length };
}
