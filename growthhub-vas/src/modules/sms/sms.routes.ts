import { Router } from "express";
import { asyncHandler } from "../../middleware/errorHandler";
import { UserRepository } from "../users/user.repository";
import { AiService } from "../ai/ai.service";
import { SmsService } from "../sms/sms.service";
import { sendSms } from "./smsGateway";

export const smsInboundRouter = Router();

/**
 * UC-3 alt channel: most SMS gateways POST inbound messages here as
 * { from, text } (field names vary by provider - adjust to match once the
 * real gateway contract is signed).
 */
smsInboundRouter.post(
  "/inbound",
  asyncHandler(async (req, res) => {
    const { from, text } = req.body as { from: string; text: string };

    const user = await UserRepository.findByPhone(from);
    if (!user) {
      // Unknown number texting in - don't create an account or bill them, and
      // don't log to sms_logs (which requires a real user_id); just point
      // them at how to subscribe.
      await sendSms(from, "You're not subscribed to GrowthHub yet. Dial *123# to subscribe.");
      return res.status(200).json({ handled: true });
    }

    const category = user.category ?? "motivation";
    const answer = await AiService.answerUserQuestion(user.id, category, text ?? "");
    await SmsService.sendNow(user.id, from, answer);

    res.status(200).json({ handled: true });
  })
);
