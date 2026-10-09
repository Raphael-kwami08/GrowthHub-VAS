"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionService = void 0;
const errorHandler_1 = require("../../middleware/errorHandler");
const user_repository_1 = require("../users/user.repository");
const service_repository_1 = require("../services/service.repository");
const subscription_repository_1 = require("./subscription.repository");
const billing_service_1 = require("../billing/billing.service");
const sms_service_1 = require("../sms/sms.service");
const dates_1 = require("../../utils/dates");
exports.SubscriptionService = {
    /** UC-1: Subscribe. Creates a pending subscription, then requests the first charge. */
    async subscribe(phoneNumber, category, serviceName = "AI Assistant") {
        const service = await service_repository_1.ServiceRepository.findByName(serviceName);
        if (!service || service.status !== "active") {
            throw new errorHandler_1.AppError(400, `Service "${serviceName}" is not currently available`);
        }
        const user = await user_repository_1.UserRepository.findOrCreateByPhone(phoneNumber);
        if (category)
            await user_repository_1.UserRepository.updateCategory(user.id, category);
        const existingActive = await subscription_repository_1.SubscriptionRepository.findActiveByUser(user.id);
        if (existingActive) {
            throw new errorHandler_1.AppError(409, "User already has an active subscription");
        }
        const renewalDate = (0, dates_1.addCycle)(new Date(), service.billing_cycle);
        const subscription = await subscription_repository_1.SubscriptionRepository.createPending(user.id, service.id, renewalDate);
        const { result } = await billing_service_1.BillingService.chargeSubscription({
            userId: user.id,
            subscriptionId: subscription.id,
            phoneNumber,
            amount: Number(service.price),
        });
        if (result.outcome === "success") {
            await subscription_repository_1.SubscriptionRepository.activate(subscription.id);
            await sms_service_1.SmsService.sendNow(user.id, phoneNumber, `Welcome to GrowthHub! You're subscribed to ${service.service_name}. Reply STOP to unsubscribe anytime.`);
        }
        // "pending"/"failed" outcomes are surfaced to the USSD session by the caller based on `result.outcome`.
        return { subscription, chargeOutcome: result.outcome };
    },
    async getStatus(phoneNumber) {
        const user = await user_repository_1.UserRepository.findByPhone(phoneNumber);
        if (!user)
            return null;
        return subscription_repository_1.SubscriptionRepository.findActiveByUser(user.id);
    },
    /** UC-5: Change category. */
    async changeCategory(phoneNumber, category) {
        const user = await user_repository_1.UserRepository.findByPhone(phoneNumber);
        if (!user)
            throw new errorHandler_1.AppError(404, "No subscription found for this number");
        return user_repository_1.UserRepository.updateCategory(user.id, category);
    },
    /** UC-6: Unsubscribe. Cancels the active subscription; no further billing/messages. */
    async unsubscribe(phoneNumber) {
        const user = await user_repository_1.UserRepository.findByPhone(phoneNumber);
        if (!user)
            throw new errorHandler_1.AppError(404, "No subscription found for this number");
        const active = await subscription_repository_1.SubscriptionRepository.findActiveByUser(user.id);
        if (!active)
            throw new errorHandler_1.AppError(404, "No active subscription to cancel");
        return subscription_repository_1.SubscriptionRepository.cancel(active.id);
    },
};
//# sourceMappingURL=subscription.service.js.map