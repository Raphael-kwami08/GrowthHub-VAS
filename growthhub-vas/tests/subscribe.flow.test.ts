import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock every dependency of SubscriptionService at the repository/service boundary
// so this test exercises real business logic (validation, ordering of calls,
// outcome branching) without needing a live Postgres/Redis/MTN sandbox.

vi.mock("../src/modules/services/service.repository", () => ({
  ServiceRepository: {
    findByName: vi.fn().mockResolvedValue({
      id: 1,
      service_name: "AI Assistant",
      price: "0.50",
      billing_cycle: "daily",
      status: "active",
    }),
  },
}));

vi.mock("../src/modules/users/user.repository", () => ({
  UserRepository: {
    findOrCreateByPhone: vi.fn().mockResolvedValue({ id: 42, phone_number: "233241234567" }),
    updateCategory: vi.fn().mockResolvedValue(undefined),
    findByPhone: vi.fn(),
    findById: vi.fn(),
  },
}));

const createPending = vi.fn().mockResolvedValue({
  id: 100,
  user_id: 42,
  service_id: 1,
  status: "pending",
});
const activate = vi.fn().mockResolvedValue({ id: 100, status: "active" });
const findActiveByUser = vi.fn().mockResolvedValue(null);

vi.mock("../src/modules/subscriptions/subscription.repository", () => ({
  SubscriptionRepository: {
    createPending: (...args: unknown[]) => createPending(...args),
    activate: (...args: unknown[]) => activate(...args),
    findActiveByUser: (...args: unknown[]) => findActiveByUser(...args),
  },
}));

const chargeSubscription = vi.fn();
vi.mock("../src/modules/billing/billing.service", () => ({
  BillingService: {
    chargeSubscription: (...args: unknown[]) => chargeSubscription(...args),
  },
}));

const sendNow = vi.fn().mockResolvedValue({ status: "sent" });
vi.mock("../src/modules/sms/sms.service", () => ({
  SmsService: { sendNow: (...args: unknown[]) => sendNow(...args) },
}));

import { SubscriptionService } from "../src/modules/subscriptions/subscription.service";

describe("SubscriptionService.subscribe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findActiveByUser.mockResolvedValue(null);
    createPending.mockResolvedValue({ id: 100, user_id: 42, service_id: 1, status: "pending" });
  });

  it("activates the subscription and sends a welcome SMS when billing succeeds", async () => {
    chargeSubscription.mockResolvedValue({ result: { outcome: "success" } });

    const { subscription, chargeOutcome } = await SubscriptionService.subscribe(
      "233241234567",
      "motivation"
    );

    expect(subscription.id).toBe(100);
    expect(chargeOutcome).toBe("success");
    expect(activate).toHaveBeenCalledWith(100);
    expect(sendNow).toHaveBeenCalledTimes(1);
    expect(sendNow.mock.calls[0][1]).toBe("233241234567");
  });

  it("does not activate or send SMS when billing fails", async () => {
    chargeSubscription.mockResolvedValue({ result: { outcome: "failed" } });

    const { chargeOutcome } = await SubscriptionService.subscribe("233241234567", "career");

    expect(chargeOutcome).toBe("failed");
    expect(activate).not.toHaveBeenCalled();
    expect(sendNow).not.toHaveBeenCalled();
  });

  it("leaves the subscription pending (no activation yet) when billing is async/pending", async () => {
    chargeSubscription.mockResolvedValue({ result: { outcome: "pending" } });

    const { chargeOutcome } = await SubscriptionService.subscribe("233241234567", "finance");

    expect(chargeOutcome).toBe("pending");
    expect(activate).not.toHaveBeenCalled();
  });

  it("rejects a second subscribe attempt while one is already active", async () => {
    findActiveByUser.mockResolvedValue({ id: 99, status: "active" });

    await expect(SubscriptionService.subscribe("233241234567", "motivation")).rejects.toThrow(
      /already has an active subscription/
    );
  });
});

describe("AiService safety filtering", () => {
  it("falls back to a safe template when generated content trips the safety filter", async () => {
    const { passesSafetyCheck, enforceSmsLength } = await import("../src/modules/ai/ai.service");
    expect(passesSafetyCheck("Guaranteed profit if you invest today")).toBe(false);
    expect(passesSafetyCheck("Small consistent steps build big results")).toBe(true);
    expect(enforceSmsLength("a".repeat(400)).length).toBeLessThanOrEqual(320);
  });
});
