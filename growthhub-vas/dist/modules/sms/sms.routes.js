"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.smsInboundRouter = void 0;
const express_1 = require("express");
const errorHandler_1 = require("../../middleware/errorHandler");
const user_repository_1 = require("../users/user.repository");
const ai_service_1 = require("../ai/ai.service");
const sms_service_1 = require("../sms/sms.service");
const smsGateway_1 = require("./smsGateway");
exports.smsInboundRouter = (0, express_1.Router)();
/**
 * UC-3 alt channel: most SMS gateways POST inbound messages here as
 * { from, text } (field names vary by provider - adjust to match once the
 * real gateway contract is signed).
 */
exports.smsInboundRouter.post("/inbound", (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { from, text } = req.body;
    const user = await user_repository_1.UserRepository.findByPhone(from);
    if (!user) {
        // Unknown number texting in - don't create an account or bill them, and
        // don't log to sms_logs (which requires a real user_id); just point
        // them at how to subscribe.
        await (0, smsGateway_1.sendSms)(from, "You're not subscribed to GrowthHub yet. Dial *123# to subscribe.");
        return res.status(200).json({ handled: true });
    }
    const category = user.category ?? "motivation";
    const answer = await ai_service_1.AiService.answerUserQuestion(user.id, category, text ?? "");
    await sms_service_1.SmsService.sendNow(user.id, from, answer);
    res.status(200).json({ handled: true });
}));
//# sourceMappingURL=sms.routes.js.map