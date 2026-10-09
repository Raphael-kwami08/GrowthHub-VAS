"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startWorkers = startWorkers;
const bullmq_1 = require("bullmq");
const queue_1 = require("./queue");
const smsGateway_1 = require("../modules/sms/smsGateway");
const sms_service_1 = require("../modules/sms/sms.service");
const billing_service_1 = require("../modules/billing/billing.service");
const subscription_repository_1 = require("../modules/subscriptions/subscription.repository");
const service_repository_1 = require("../modules/services/service.repository");
const dates_1 = require("../utils/dates");
const logger_1 = require("../utils/logger");
function startWorkers() {
    const smsWorker = new bullmq_1.Worker("sms-send", async (job) => {
        const { logId, phoneNumber, message } = job.data;
        const result = await (0, smsGateway_1.sendSms)(phoneNumber, message);
        await sms_service_1.SmsService.markDelivered(logId, result.status === "sent" ? "sent" : "failed");
    }, { connection: queue_1.connection, concurrency: 20 });
    const billingWorker = new bullmq_1.Worker("billing-renewal", async (job) => {
        const { subscriptionId, userId, phoneNumber, serviceId } = job.data;
        const service = await service_repository_1.ServiceRepository.findById(serviceId);
        if (!service)
            return;
        const { result } = await billing_service_1.BillingService.chargeSubscription({
            userId,
            subscriptionId,
            phoneNumber,
            amount: Number(service.price),
        });
        if (result.outcome === "success") {
            const next = (0, dates_1.addCycle)(new Date(), service.billing_cycle);
            await subscription_repository_1.SubscriptionRepository.bumpRenewalDate(subscriptionId, next);
        }
    }, { connection: queue_1.connection, concurrency: 10 });
    for (const worker of [smsWorker, billingWorker]) {
        worker.on("failed", (job, err) => logger_1.logger.error({ jobId: job?.id, err }, `${worker.name} job failed`));
    }
    logger_1.logger.info("Workers started: sms-send, billing-renewal");
    return { smsWorker, billingWorker };
}
//# sourceMappingURL=workers.js.map