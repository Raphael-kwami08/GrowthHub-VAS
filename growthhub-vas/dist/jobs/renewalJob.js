"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runRenewalJob = runRenewalJob;
const subscription_repository_1 = require("../modules/subscriptions/subscription.repository");
const user_repository_1 = require("../modules/users/user.repository");
const queue_1 = require("../queue/queue");
const logger_1 = require("../utils/logger");
/** UC-11: runs daily, finds every active subscription whose renewal_date has passed, and enqueues a renewal charge. */
async function runRenewalJob() {
    const due = await subscription_repository_1.SubscriptionRepository.findDueForRenewal();
    logger_1.logger.info({ count: due.length }, "Starting billing renewal job");
    for (const sub of due) {
        const user = await user_repository_1.UserRepository.findById(sub.user_id);
        if (!user)
            continue;
        await queue_1.billingQueue.add("renew", {
            subscriptionId: sub.id,
            userId: sub.user_id,
            phoneNumber: user.phone_number,
            serviceId: sub.service_id,
        });
    }
    logger_1.logger.info({ enqueued: due.length }, "Billing renewal job complete");
    return { enqueued: due.length };
}
//# sourceMappingURL=renewalJob.js.map