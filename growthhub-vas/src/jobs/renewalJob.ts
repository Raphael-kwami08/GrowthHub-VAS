import { SubscriptionRepository } from "../modules/subscriptions/subscription.repository";
import { UserRepository } from "../modules/users/user.repository";
import { billingQueue } from "../queue/queue";
import { logger } from "../utils/logger";

/** UC-11: runs daily, finds every active subscription whose renewal_date has passed, and enqueues a renewal charge. */
export async function runRenewalJob() {
  const due = await SubscriptionRepository.findDueForRenewal();
  logger.info({ count: due.length }, "Starting billing renewal job");

  for (const sub of due) {
    const user = await UserRepository.findById(sub.user_id);
    if (!user) continue;
    await billingQueue.add("renew", {
      subscriptionId: sub.id,
      userId: sub.user_id,
      phoneNumber: user.phone_number,
      serviceId: sub.service_id,
    });
  }

  logger.info({ enqueued: due.length }, "Billing renewal job complete");
  return { enqueued: due.length };
}
