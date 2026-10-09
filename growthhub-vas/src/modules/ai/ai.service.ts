import { query } from "../../db/pool";
import { generateContent } from "./aiClient";

const MAX_SMS_LENGTH = 320;

// Simple denylist-based safety net. Real deployments should layer a
// moderation API call here in addition to this check.
const UNSAFE_PATTERNS: RegExp[] = [
  /\bguarantee(d)?\s+(profit|return|cure)\b/i,
  /\bstop\s+taking\s+(your\s+)?medication\b/i,
  /\bself[-\s]?harm\b/i,
  /\binvest\s+all\b/i,
];

export function passesSafetyCheck(text: string): boolean {
  return !UNSAFE_PATTERNS.some((pattern) => pattern.test(text));
}

export function enforceSmsLength(text: string): string {
  return text.length > MAX_SMS_LENGTH ? `${text.slice(0, MAX_SMS_LENGTH - 1)}…` : text;
}

export const AiService = {
  /** Generate one scheduled content message for a category (used by the daily batch and admin "generate draft"). */
  async generateForCategory(category: string): Promise<string> {
    const raw = await generateContent({ category });
    const safe = passesSafetyCheck(raw) ? raw : fallbackFor(category);
    return enforceSmsLength(safe);
  },

  /** UC-3: on-demand advice request from a user. Logged to ai_requests either way. */
  async answerUserQuestion(userId: number, category: string, question: string): Promise<string> {
    const raw = await generateContent({ category, userQuestion: question });
    const safe = passesSafetyCheck(raw) ? raw : fallbackFor(category);
    const response = enforceSmsLength(safe);

    await query(
      `INSERT INTO ai_requests (user_id, question, response) VALUES ($1, $2, $3)`,
      [userId, question, response]
    );
    return response;
  },
};

function fallbackFor(category: string): string {
  return `Here's a thought on ${category}: focus on one small, concrete step you can take today.`;
}
