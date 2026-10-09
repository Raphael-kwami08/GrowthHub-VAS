"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
exports.loadEnv = loadEnv;
require("dotenv/config");
const zod_1 = require("zod");
const EnvSchema = zod_1.z.object({
    PORT: zod_1.z.coerce.number().default(3000),
    NODE_ENV: zod_1.z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: zod_1.z.string().min(1, "DATABASE_URL is required"),
    REDIS_URL: zod_1.z.string().min(1, "REDIS_URL is required"),
    JWT_ACCESS_SECRET: zod_1.z.string().min(1),
    JWT_REFRESH_SECRET: zod_1.z.string().min(1),
    JWT_ACCESS_TTL: zod_1.z.string().default("15m"),
    JWT_REFRESH_TTL: zod_1.z.string().default("7d"),
    MTN_API_BASE_URL: zod_1.z.string().url(),
    MTN_API_KEY: zod_1.z.string().min(1),
    MTN_CALLBACK_SHARED_SECRET: zod_1.z.string().min(1),
    HUBTEL_SMS_BASE_URL: zod_1.z.string().url().default("https://smsc.hubtel.com/v1/messages/send"),
    HUBTEL_CLIENT_ID: zod_1.z.string().min(1),
    HUBTEL_CLIENT_SECRET: zod_1.z.string().min(1),
    HUBTEL_SENDER_ID: zod_1.z.string().default("GrowthHub"),
    AI_PROVIDER: zod_1.z.enum(["openai", "mock"]).default("mock"),
    AI_API_KEY: zod_1.z.string().optional().default(""),
    AI_MODEL: zod_1.z.string().default("gpt-4o-mini"),
    DAILY_MESSAGE_SEND_HOUR: zod_1.z.coerce.number().min(0).max(23).default(5),
    BILLING_RENEWAL_GRACE_DAYS: zod_1.z.coerce.number().min(0).default(3),
});
// Parse lazily so unit tests can stub process.env before import.
function loadEnv() {
    const parsed = EnvSchema.safeParse(process.env);
    if (!parsed.success) {
        // eslint-disable-next-line no-console
        console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
        throw new Error("Invalid environment configuration");
    }
    return parsed.data;
}
exports.env = loadEnv();
//# sourceMappingURL=env.js.map