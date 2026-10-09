import { AppError } from "../../middleware/errorHandler";
import { UserRepository } from "../users/user.repository";
import { ServiceRepository } from "../services/service.repository";
import { SubscriptionRepository } from "./subscription.repository";
import { BillingService } from "../billing/billing.service";
import { SmsService } from "../sms/sms.service";
import { addCycle } from "../../utils/dates";

export const SubscriptionService = {
  /** UC-1: Subscribe. Creates a pending subscription, then requests the first charge. */
  async subscribe(phoneNumber: string, category: string, serviceName = "AI Assistant") {
    const service = await ServiceRepository.findByName(serviceName);
    if (!service || service.status !== "active") {
      throw new AppError(400, `Service "${serviceName}" is not currently available`);
    }

    const user = await UserRepository.findOrCreateByPhone(phoneNumber);
    if (category) await UserRepository.updateCategory(user.id, category);

    const existingActive = await SubscriptionRepository.findActiveByUser(user.id);
    if (existingActive) {
      throw new AppError(409, "User already has an active subscription");
    }

    const renewalDate = addCycle(new Date(), service.billing_cycle);
    const subscription = await SubscriptionRepository.createPending(user.id, service.id, renewalDate);

    const { result } = await BillingService.chargeSubscription({
      userId: user.id,
      subscriptionId: subscription.id,
      phoneNumber,
      amount: Number(service.price),
    });

    if (result.outcome === "success") {
      await SubscriptionRepository.activate(subscription.id);
      await SmsService.sendNow(
        user.id,
        phoneNumber,
        `Welcome to GrowthHub! You're subscribed to ${service.service_name}. Reply STOP to unsubscribe anytime.`
      );
    }
    // "pending"/"failed" outcomes are surfaced to the USSD session by the caller based on `result.outcome`.

    return { subscription, chargeOutcome: result.outcome };
  },

  async getStatus(phoneNumber: string) {
    const user = await UserRepository.findByPhone(phoneNumber);
    if (!user) return null;
    return SubscriptionRepository.findActiveByUser(user.id);
  },

  /** UC-5: Change category. */
  async changeCategory(phoneNumber: string, category: string) {
    const user = await UserRepository.findByPhone(phoneNumber);
    if (!user) throw new AppError(404, "No subscription found for this number");
    return UserRepository.updateCategory(user.id, category);
  },

  /** UC-6: Unsubscribe. Cancels the active subscription; no further billing/messages. */
  async unsubscribe(phoneNumber: string) {
    const user = await UserRepository.findByPhone(phoneNumber);
    if (!user) throw new AppError(404, "No subscription found for this number");
    const active = await SubscriptionRepository.findActiveByUser(user.id);
    if (!active) throw new AppError(404, "No active subscription to cancel");
    return SubscriptionRepository.cancel(active.id);
  },
};
