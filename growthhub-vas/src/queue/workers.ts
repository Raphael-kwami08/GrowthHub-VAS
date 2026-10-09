import { Worker } from "bullmq";
import { connection } from "./queue";
import { sendSms } from "../modules/sms/smsGateway";
import { SmsService } from "../modules/sms/sms.service";
import { BillingService } from "../modules/billing/billing.service";
import { SubscriptionRepository } from "../modules/subscriptions/subscription.repository";
import { ServiceRepository } from "../modules/services/service.repository";
import { addCycle } from "../utils/dates";
import { logger } from "../utils/logger";

export function startWorkers() {
  const smsWorker = new Worker(
    "sms-send",
    async (job) => {
      const { logId, phoneNumber, message } = job.data as {
        logId: number;
        phoneNumber: string;
        message: string;
      };
      const result = await sendSms(phoneNumber, message);
      await SmsService.markDelivered(logId, result.status === "sent" ? "sent" : "failed");
    },
    { connection, concurrency: 20 }
  );

  const billingWorker = new Worker(
    "billing-renewal",
    async (job) => {
      const { subscriptionId, userId, phoneNumber, serviceId } = job.data as {
        subscriptionId: number;
        userId: number;
        phoneNumber: string;
        serviceId: number;
      };
      const service = await ServiceRepository.findById(serviceId);
      if (!service) return;
      const { result } = await BillingService.chargeSubscription({
        userId,
        subscriptionId,
        phoneNumber,
        amount: Number(service.price),
      });
      if (result.outcome === "success") {
        const next = addCycle(new Date(), service.billing_cycle);
        await SubscriptionRepository.bumpRenewalDate(subscriptionId, next);
      }
    },
    { connection, concurrency: 10 }
  );

  for (const worker of [smsWorker, billingWorker]) {
    worker.on("failed", (job, err) => logger.error({ jobId: job?.id, err }, `${worker.name} job failed`));
  }

  logger.info("Workers started: sms-send, billing-renewal");
  return { smsWorker, billingWorker };
}
