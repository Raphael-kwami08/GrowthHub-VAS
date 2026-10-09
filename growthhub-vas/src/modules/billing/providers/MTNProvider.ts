import crypto from "node:crypto";
import { env } from "../../../config/env";
import { logger } from "../../../utils/logger";
import type {
  BillingProvider,
  CallbackPayload,
  ChargeRequest,
  ChargeResult,
  VerifiedCallback,
} from "./BillingProvider";

/**
 * MTN airtime-billing aggregator implementation.
 *
 * The exact request/response shape depends on which MTN aggregator contract
 * is signed (MTN's own API vs. a third-party VAS aggregator). This
 * implementation assumes a typical async, callback-based flow: `charge()`
 * kicks off the request and returns "pending"; the aggregator later hits our
 * webhook, which `verifyCallback()` validates and normalizes. Swap the fetch
 * calls below for the real aggregator's documented endpoints once the
 * contract is signed - the interface to the rest of the app does not change.
 */
export class MTNProvider implements BillingProvider {
  readonly name = "mtn";

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    try {
      const response = await fetch(`${env.MTN_API_BASE_URL}/v1/airtime-charge`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.MTN_API_KEY}`,
        },
        body: JSON.stringify({
          msisdn: request.phoneNumber,
          amount: request.amount,
          externalReference: request.reference,
          narration: request.narration ?? "GrowthHub VAS subscription",
        }),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        logger.warn({ status: response.status, text }, "MTN charge request rejected");
        return { outcome: "failed", reasonMessage: `MTN API returned ${response.status}` };
      }

      const body = (await response.json()) as { status?: string; providerReference?: string };

      // Most aggregators acknowledge receipt synchronously and confirm the
      // actual debit asynchronously via callback.
      if (body.status === "ACCEPTED" || body.status === "PENDING") {
        return { outcome: "pending", providerReference: body.providerReference };
      }
      if (body.status === "SUCCESS") {
        return { outcome: "success", providerReference: body.providerReference };
      }
      return { outcome: "failed", reasonMessage: body.status ?? "unknown" };
    } catch (err) {
      logger.error({ err }, "MTN charge request failed");
      return { outcome: "failed", reasonMessage: "network_error" };
    }
  }

  verifyCallback(payload: CallbackPayload, signatureHeader: string | undefined): VerifiedCallback {
    const expected = crypto
      .createHmac("sha256", env.MTN_CALLBACK_SHARED_SECRET)
      .update(JSON.stringify(payload.raw))
      .digest("hex");

    if (!signatureHeader || !crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected))) {
      throw new Error("Invalid MTN callback signature");
    }

    const raw = payload.raw as {
      externalReference: string;
      status: string;
      providerReference?: string;
      reason?: string;
    };

    const outcome = raw.status === "SUCCESS" ? "success" : raw.status === "PENDING" ? "pending" : "failed";

    return {
      reference: raw.externalReference,
      outcome,
      providerReference: raw.providerReference,
      reasonMessage: raw.reason,
    };
  }
}
