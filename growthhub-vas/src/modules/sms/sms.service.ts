import { query } from "../../db/pool";
import { sendSms } from "./smsGateway";
import { smsQueue } from "../../queue/queue";

export const SmsService = {
  /** Send immediately (used for time-sensitive messages like subscribe confirmation). */
  async sendNow(userId: number, phoneNumber: string, message: string) {
    const [log] = await query<{ id: number }>(
      `INSERT INTO sms_logs (user_id, message, delivery_status) VALUES ($1, $2, 'queued') RETURNING id`,
      [userId, message]
    );
    const result = await sendSms(phoneNumber, message);
    await query(
      `UPDATE sms_logs SET delivery_status = $2, sent_date = now() WHERE id = $1`,
      [log.id, result.status === "sent" ? "sent" : "failed"]
    );
    return result;
  },

  /** Enqueue for the worker pool - used for the daily batch so the scheduler stays fast. */
  async enqueue(userId: number, phoneNumber: string, message: string) {
    const [log] = await query<{ id: number }>(
      `INSERT INTO sms_logs (user_id, message, delivery_status) VALUES ($1, $2, 'queued') RETURNING id`,
      [userId, message]
    );
    await smsQueue.add("send-sms", { logId: log.id, phoneNumber, message });
  },

  async markDelivered(logId: number, status: "sent" | "delivered" | "failed") {
    await query(`UPDATE sms_logs SET delivery_status = $2, sent_date = now() WHERE id = $1`, [logId, status]);
  },
};
