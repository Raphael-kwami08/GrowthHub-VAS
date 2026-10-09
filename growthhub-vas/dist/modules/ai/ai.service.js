"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiService = void 0;
exports.passesSafetyCheck = passesSafetyCheck;
exports.enforceSmsLength = enforceSmsLength;
const pool_1 = require("../../db/pool");
const aiClient_1 = require("./aiClient");
const MAX_SMS_LENGTH = 320;
// Simple denylist-based safety net. Real deployments should layer a
// moderation API call here in addition to this check.
const UNSAFE_PATTERNS = [
    /\bguarantee(d)?\s+(profit|return|cure)\b/i,
    /\bstop\s+taking\s+(your\s+)?medication\b/i,
    /\bself[-\s]?harm\b/i,
    /\binvest\s+all\b/i,
];
function passesSafetyCheck(text) {
    return !UNSAFE_PATTERNS.some((pattern) => pattern.test(text));
}
function enforceSmsLength(text) {
    return text.length > MAX_SMS_LENGTH ? `${text.slice(0, MAX_SMS_LENGTH - 1)}…` : text;
}
exports.AiService = {
    /** Generate one scheduled content message for a category (used by the daily batch and admin "generate draft"). */
    async generateForCategory(category) {
        const raw = await (0, aiClient_1.generateContent)({ category });
        const safe = passesSafetyCheck(raw) ? raw : fallbackFor(category);
        return enforceSmsLength(safe);
    },
    /** UC-3: on-demand advice request from a user. Logged to ai_requests either way. */
    async answerUserQuestion(userId, category, question) {
        const raw = await (0, aiClient_1.generateContent)({ category, userQuestion: question });
        const safe = passesSafetyCheck(raw) ? raw : fallbackFor(category);
        const response = enforceSmsLength(safe);
        await (0, pool_1.query)(`INSERT INTO ai_requests (user_id, question, response) VALUES ($1, $2, $3)`, [userId, question, response]);
        return response;
    },
};
function fallbackFor(category) {
    return `Here's a thought on ${category}: focus on one small, concrete step you can take today.`;
}
//# sourceMappingURL=ai.service.js.map