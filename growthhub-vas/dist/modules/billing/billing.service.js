"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillingService = void 0;
const node_crypto_1 = __importDefault(require("node:crypto"));
const env_1 = require("../../config/env");
const pool_1 = require("../../db/pool");
const billing_repository_1 = require("./billing.repository");
const providers_1 = require("./providers");
const subscription_repository_1 = require("../subscriptions/subscription.repository");
const logger_1 = require("../../utils/logger");
exports.BillingService = {
    /** Kick off a charge for a subscription (initial subscribe or renewal). Records the attempt regardless of outcome. */
    async chargeSubscription(params) {
        const reference = `GH-${params.subscriptionId}-${Date.now()}-${node_crypto_1.default.randomBytes(3).toString("hex")}`;
        const provider = (0, providers_1.getBillingProvider)(params.providerName);
        const transaction = await billing_repository_1.BillingRepository.create({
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
        }
        else if (result.outcome === "failed") {
            await this.resolveTransaction(reference, "failed");
        }
        // "pending" outcomes are resolved later by the provider's callback webhook.
        return { transaction, result };
    },
    /** Handle an inbound MTN (or other provider) billing callback. Idempotent - safe to receive twice. */
    async handleCallback(providerName, payload, signatureHeader) {
        const provider = (0, providers_1.getBillingProvider)(providerName);
        const verified = provider.verifyCallback(payload, signatureHeader);
        return this.resolveTransaction(verified.reference, verified.outcome === "success" ? "success" : "failed");
    },
    async resolveTransaction(reference, status) {
        const updated = await billing_repository_1.BillingRepository.markResolved(reference, status);
        if (!updated) {
            // Already resolved (duplicate callback) or reference unknown - safe no-op, just log.
            logger_1.logger.info({ reference, status }, "Billing callback ignored (already resolved or unknown reference)");
            return null;
        }
        if (!updated.subscription_id)
            return updated;
        if (status === "success") {
            await subscription_repository_1.SubscriptionRepository.activate(updated.subscription_id);
        }
        else {
            await this.handleFailedRenewal(updated.subscription_id);
        }
        return updated;
    },
    /** Suspend a subscription once it has failed more times than the configured grace period allows. */
    async handleFailedRenewal(subscriptionId) {
        const failures = await billing_repository_1.BillingRepository.recentFailuresForSubscription(subscriptionId, env_1.env.BILLING_RENEWAL_GRACE_DAYS);
        if (failures > env_1.env.BILLING_RENEWAL_GRACE_DAYS) {
            await subscription_repository_1.SubscriptionRepository.suspend(subscriptionId);
            logger_1.logger.warn({ subscriptionId, failures }, "Subscription suspended after repeated billing failures");
        }
    },
    /** Used by the renewal job: charge every subscription due today inside one transaction per subscription. */
    async processRenewal(subscriptionId, userId, phoneNumber, amount) {
        return (0, pool_1.withTransaction)(async () => {
            return this.chargeSubscription({ userId, subscriptionId, phoneNumber, amount });
        });
    },
};
//# sourceMappingURL=billing.service.js.map