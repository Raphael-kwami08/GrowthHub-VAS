"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MTNProvider = void 0;
const node_crypto_1 = __importDefault(require("node:crypto"));
const env_1 = require("../../../config/env");
const logger_1 = require("../../../utils/logger");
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
class MTNProvider {
    name = "mtn";
    async charge(request) {
        try {
            const response = await fetch(`${env_1.env.MTN_API_BASE_URL}/v1/airtime-charge`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${env_1.env.MTN_API_KEY}`,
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
                logger_1.logger.warn({ status: response.status, text }, "MTN charge request rejected");
                return { outcome: "failed", reasonMessage: `MTN API returned ${response.status}` };
            }
            const body = (await response.json());
            // Most aggregators acknowledge receipt synchronously and confirm the
            // actual debit asynchronously via callback.
            if (body.status === "ACCEPTED" || body.status === "PENDING") {
                return { outcome: "pending", providerReference: body.providerReference };
            }
            if (body.status === "SUCCESS") {
                return { outcome: "success", providerReference: body.providerReference };
            }
            return { outcome: "failed", reasonMessage: body.status ?? "unknown" };
        }
        catch (err) {
            logger_1.logger.error({ err }, "MTN charge request failed");
            return { outcome: "failed", reasonMessage: "network_error" };
        }
    }
    verifyCallback(payload, signatureHeader) {
        const expected = node_crypto_1.default
            .createHmac("sha256", env_1.env.MTN_CALLBACK_SHARED_SECRET)
            .update(JSON.stringify(payload.raw))
            .digest("hex");
        if (!signatureHeader || !node_crypto_1.default.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected))) {
            throw new Error("Invalid MTN callback signature");
        }
        const raw = payload.raw;
        const outcome = raw.status === "SUCCESS" ? "success" : raw.status === "PENDING" ? "pending" : "failed";
        return {
            reference: raw.externalReference,
            outcome,
            providerReference: raw.providerReference,
            reasonMessage: raw.reason,
        };
    }
}
exports.MTNProvider = MTNProvider;
//# sourceMappingURL=MTNProvider.js.map