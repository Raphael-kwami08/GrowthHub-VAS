import "dotenv/config";
import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().min(1, "REDIS_URL is required"),

  JWT_ACCESS_SECRET: z.string().min(1),
  JWT_REFRESH_SECRET: z.string().min(1),
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL: z.string().default("7d"),

  MTN_API_BASE_URL: z.string().url(),
  MTN_API_KEY: z.string().min(1),
  MTN_CALLBACK_SHARED_SECRET: z.string().min(1),

  HUBTEL_SMS_BASE_URL: z.string().url().default("https://smsc.hubtel.com/v1/messages/send"),
  HUBTEL_CLIENT_ID: z.string().min(1),
  HUBTEL_CLIENT_SECRET: z.string().min(1),
  HUBTEL_SENDER_ID: z.string().default("GrowthHub"),

  AI_PROVIDER: z.enum(["openai", "mock"]).default("mock"),
  AI_API_KEY: z.string().optional().default(""),
  AI_MODEL: z.string().default("gpt-4o-mini"),

  DAILY_MESSAGE_SEND_HOUR: z.coerce.number().min(0).max(23).default(5),
  BILLING_RENEWAL_GRACE_DAYS: z.coerce.number().min(0).default(3),
});

// Parse lazily so unit tests can stub process.env before import.
export function loadEnv() {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    // eslint-disable-next-line no-console
    console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
    throw new Error("Invalid environment configuration");
  }
  return parsed.data;
}

export const env = loadEnv();
export type Env = z.infer<typeof EnvSchema>;
