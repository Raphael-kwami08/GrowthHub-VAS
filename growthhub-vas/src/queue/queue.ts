import { Queue } from "bullmq";
import IORedis from "ioredis";
import { env } from "../config/env";

export const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });

export const smsQueue = new Queue("sms-send", { connection });
export const billingQueue = new Queue("billing-renewal", { connection });
export const aiContentQueue = new Queue("ai-content-batch", { connection });
