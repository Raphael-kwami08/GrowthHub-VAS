import crypto from "node:crypto";
import { env } from "../../config/env";
import { withTransaction } from "../../db/pool";
import { BillingRepository } from "./billing.repository";
import { getBillingProvider } from "./providers";
import type { CallbackPayload } from "./providers/BillingProvider";
import { SubscriptionRepository } from "../subscriptions/subscription.repository";
import { logger } from "../../utils/logger";

export const BillingService = {
  /** Kick off a charge for a subscription (initial subscribe or renewal). Records the attempt regardless of outcome. */
  async chargeSubscription(params: {
    userId: number;
    subscriptionId: number;
    phoneNumber: string;
    amount: number;
    providerName?: string;
  }) {
    const reference = `GH-${params.subscriptionId}-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
    const provider = getBillingProvider(params.providerName);

    const transaction = await BillingRepository.create({
      userId: params.userId,
      subscriptionId: params.subscriptionId,
      amount: params.amount,
      reference,
    });

    const result = await provider.charge({
      phoneNumber: params.phoneNumber,
      amount: params.amount,
      reference,
      narration: "GrowthHub AI Assistant subscription",
    });

    if (result.outcome === "success") {
      await this.resolveTransaction(reference, "success");
    } else if (result.outcome === "failed") {
      await this.resolveTransaction(reference, "failed");
    }
    // "pending" outcomes are resolved later by the provider's callback webhook.

    return { transaction, result };
  },

  /** Handle an inbound MTN (or other provider) billing callback. Idempotent - safe to receive twice. */
  async handleCallback(providerName: string, payload: CallbackPayload, signatureHeader: string | undefined) {
    const provider = getBillingProvider(providerName);
    const verified = provider.verifyCallback(payload, signatureHeader);
    return this.resolveTransaction(verified.reference, verified.outcome === "success" ? "success" : "failed");
  },

  async resolveTransaction(reference: string, status: "success" | "failed") {
    const updated = await BillingRepository.markResolved(reference, status);
    if (!updated) {
      // Already resolved (duplicate callback) or reference unknown - safe no-op, just log.
      logger.info({ reference, status }, "Billing callback ignored (already resolved or unknown reference)");
      return null;
    }

    if (!updated.subscription_id) return updated;

    if (status === "success") {
      await SubscriptionRepository.activate(updated.subscription_id);
    } else {
      await this.handleFailedRenewal(updated.subscription_id);
    }
    return updated;
  },

  /** Suspend a subscription once it has failed more times than the configured grace period allows. */
  async handleFailedRenewal(subscriptionId: number) {
    const failures = await BillingRepository.recentFailuresForSubscription(
      subscriptionId,
      env.BILLING_RENEWAL_GRACE_DAYS
    );
    if (failures > env.BILLING_RENEWAL_GRACE_DAYS) {
      await SubscriptionRepository.suspend(subscriptionId);
      logger.warn({ subscriptionId, failures }, "Subscription suspended after repeated billing failures");
    }
  },

  /** Used by the renewal job: charge every subscription due today inside one transaction per subscription. */
  async processRenewal(subscriptionId: number, userId: number, phoneNumber: string, amount: number) {
    return withTransaction(async () => {
      return this.chargeSubscription({ userId, subscriptionId, phoneNumber, amount });
    });
  },
};
