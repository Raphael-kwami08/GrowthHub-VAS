"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiContentQueue = exports.billingQueue = exports.smsQueue = exports.connection = void 0;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
const env_1 = require("../config/env");
exports.connection = new ioredis_1.default(env_1.env.REDIS_URL, { maxRetriesPerRequest: null });
exports.smsQueue = new bullmq_1.Queue("sms-send", { connection: exports.connection });
exports.billingQueue = new bullmq_1.Queue("billing-renewal", { connection: exports.connection });
exports.aiContentQueue = new bullmq_1.Queue("ai-content-batch", { connection: exports.connection });
//# sourceMappingURL=queue.js.map