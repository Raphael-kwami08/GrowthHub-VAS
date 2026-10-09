"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendSms = sendSms;
const env_1 = require("../../config/env");
const logger_1 = require("../../utils/logger");
/**
 * Hubtel SMS API integration (https://developers.hubtel.com).
 *
 * Confirmed request/response shape from Hubtel's own SDKs (PHP, Python,
 * C#, Node) rather than guessed: a GET request to
 * https://smsc.hubtel.com/v1/messages/send with ClientId/ClientSecret/
 * From/To/Content as query parameters. Response is JSON with a `Status`
 * field (0 = success in Hubtel's classic API) and a `MessageId`.
 *
 * Requires HUBTEL_CLIENT_ID and HUBTEL_CLIENT_SECRET in .env, obtained
 * from https://bo.hubtel.com/app/manage-business/programmable-keys once
 * your Hubtel account and sender ID approval clear.
 */
async function sendSms(phoneNumber, message) {
    const params = new URLSearchParams({
        ClientId: env_1.env.HUBTEL_CLIENT_ID,
        ClientSecret: env_1.env.HUBTEL_CLIENT_SECRET,
        From: env_1.env.HUBTEL_SENDER_ID,
        To: phoneNumber,
        Content: message,
    });
    try {
        const response = await fetch(`${env_1.env.HUBTEL_SMS_BASE_URL}?${params.toString()}`, {
            method: "GET",
        });
        if (!response.ok) {
            const text = await response.text().catch(() => "");
            logger_1.logger.warn({ status: response.status, text, phoneNumber }, "Hubtel SMS request rejected");
            return { status: "failed" };
        }
        const body = (await response.json());
        if (body.Status === 0) {
            return { status: "sent", providerMessageId: body.MessageId };
        }
        logger_1.logger.warn({ body, phoneNumber }, "Hubtel SMS send did not report success");
        return { status: "failed", providerMessageId: body.MessageId };
    }
    catch (err) {
        logger_1.logger.error({ err, phoneNumber }, "Hubtel SMS request failed");
        return { status: "failed" };
    }
}
//# sourceMappingURL=smsGateway.js.map