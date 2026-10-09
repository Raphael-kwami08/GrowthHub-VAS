"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateContent = generateContent;
const env_1 = require("../../config/env");
const logger_1 = require("../../utils/logger");
/**
 * Provider-agnostic AI client. AI_PROVIDER=mock (the default) returns
 * template content with no external call, so the whole platform is runnable
 * and testable before AI API credentials exist. Switch AI_PROVIDER=openai
 * once a key is configured.
 */
async function generateContent(params) {
    if (env_1.env.AI_PROVIDER === "mock" || !env_1.env.AI_API_KEY) {
        return mockGenerate(params);
    }
    return openAiGenerate(params);
}
function mockGenerate({ category, userQuestion }) {
    const templates = {
        motivation: [
            "Discipline beats motivation on the hard days. Show up anyway - future you is counting on it.",
            "Small consistent steps compound. Do one thing today that your goals require.",
        ],
        productivity: [
            "Block your first hour for your hardest task before email or messages touch your attention.",
            "A to-do list of 3 items gets finished. A list of 20 gets abandoned. Pick your 3.",
        ],
        career: [
            "Ask for feedback before your next review, not during it. Surprises are avoidable.",
            "Document your wins weekly - memory fades, and reviews reward evidence.",
        ],
        learning: [
            "Explain what you learned today to someone else, even out loud to yourself. Teaching reveals gaps fast.",
            "Struggling with a concept for 10 minutes before looking up the answer builds it into memory better.",
        ],
        finance: [
            "Automate a fixed saving on payday before you see the balance. What you don't see, you don't spend.",
            "Track one week of spending honestly before setting next month's budget.",
        ],
    };
    const list = templates[category] ?? templates.motivation;
    const pick = list[Math.floor(Math.random() * list.length)];
    return userQuestion ? `${pick}` : pick;
}
async function openAiGenerate({ category, userQuestion }) {
    const prompt = userQuestion
        ? `A GrowthHub subscriber (interest: ${category}) asked: "${userQuestion}". Reply in under 300 characters, practical and encouraging, safe for SMS. No medical, legal, or financial guarantees.`
        : `Write one original SMS-length (under 280 characters) piece of ${category} guidance for a GrowthHub subscriber. Practical, encouraging, no medical/legal/financial guarantees, no links.`;
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env_1.env.AI_API_KEY}`,
        },
        body: JSON.stringify({
            model: env_1.env.AI_MODEL,
            messages: [{ role: "user", content: prompt }],
            max_tokens: 120,
            temperature: 0.8,
        }),
    });
    if (!response.ok) {
        logger_1.logger.error({ status: response.status }, "AI provider request failed; falling back to mock content");
        return mockGenerate({ category, userQuestion });
    }
    const body = (await response.json());
    const text = body.choices?.[0]?.message?.content?.trim();
    return text && text.length > 0 ? text : mockGenerate({ category, userQuestion });
}
//# sourceMappingURL=aiClient.js.map