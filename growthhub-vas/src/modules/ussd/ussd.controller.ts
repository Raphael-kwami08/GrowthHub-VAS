import type { Request, Response } from "express";
import { SubscriptionService } from "../subscriptions/subscription.service";
import { UserRepository } from "../users/user.repository";
import { AiService } from "../ai/ai.service";
import { SmsService } from "../sms/sms.service";

/**
 * Most USSD aggregators (Africa's Talking, MTN's own gateway) POST the full
 * text-so-far on every screen of a session, rather than maintaining state
 * for you. `text` looks like "1*2" after two menu selections. This handler
 * follows that common convention; adjust parsing if your aggregator's
 * contract differs (some send only the latest keystroke plus a sessionId
 * you must track state against yourself).
 */

const CATEGORIES = ["motivation", "productivity", "career", "learning", "finance"];

export async function handleUssdRequest(req: Request, res: Response) {
  const { sessionId, phoneNumber, text } = req.body as {
    sessionId: string;
    phoneNumber: string;
    text: string;
  };

  const steps = (text ?? "").split("*").filter(Boolean);
  let response: string;

  try {
    if (steps.length === 0) {
      response = renderMenu(
        "CON Welcome to GrowthHub",
        ["Subscribe", "My Subscription", "Change Category", "Unsubscribe", "Ask for advice"]
      );
    } else if (steps[0] === "1") {
      response = await handleSubscribeFlow(steps, phoneNumber);
    } else if (steps[0] === "2") {
      response = await handleStatus(phoneNumber);
    } else if (steps[0] === "3") {
      response = await handleChangeCategory(steps, phoneNumber);
    } else if (steps[0] === "4") {
      response = await handleUnsubscribe(steps, phoneNumber);
    } else if (steps[0] === "5") {
      // Free-text question may itself contain "*", so pull it from the raw
      // text after the first separator rather than re-joining split steps.
      const rawQuestion = (text ?? "").startsWith("5*") ? (text ?? "").slice(2) : "";
      response = await handleAdviceRequest(rawQuestion, phoneNumber);
    } else {
      response = "END Invalid option. Please dial the shortcode again.";
    }
  } catch (err) {
    response = `END Sorry, something went wrong: ${(err as Error).message}`;
  }

  // sessionId is accepted for aggregators that require it echoed back / logged, even though this
  // stateless implementation derives everything from `text` rather than server-side session storage.
  void sessionId;
  res.type("text/plain").send(response);
}

async function handleSubscribeFlow(steps: string[], phoneNumber: string): Promise<string> {
  if (steps.length === 1) {
    return renderMenu("CON Choose a category:", capitalize(CATEGORIES));
  }
  if (steps.length === 2) {
    const idx = Number(steps[1]) - 1;
    if (idx < 0 || idx >= CATEGORIES.length) return "END Invalid category selected.";
    return `CON Subscribe to AI Assistant (${capitalize([CATEGORIES[idx]])[0]})\nGHS0.50/day\n1. Confirm\n2. Cancel`;
  }
  // steps.length >= 3: confirm/cancel
  const categoryIdx = Number(steps[1]) - 1;
  const category = CATEGORIES[categoryIdx];
  if (steps[2] === "2") return "END Subscription cancelled.";
  if (steps[2] !== "1" || !category) return "END Invalid selection.";

  const { chargeOutcome } = await SubscriptionService.subscribe(phoneNumber, category);
  if (chargeOutcome === "success") return "END You're subscribed! A confirmation SMS is on its way.";
  if (chargeOutcome === "pending") return "END Subscription requested. You'll get an SMS once billing confirms.";
  return "END Subscription failed - please check your airtime balance and try again.";
}

async function handleStatus(phoneNumber: string): Promise<string> {
  const sub = await SubscriptionService.getStatus(phoneNumber);
  if (!sub) return "END You have no active GrowthHub subscription.";
  const renewal = new Date(sub.renewal_date).toDateString();
  return `END Status: ${sub.status}\nNext renewal: ${renewal}`;
}

async function handleChangeCategory(steps: string[], phoneNumber: string): Promise<string> {
  if (steps.length === 1) {
    return renderMenu("CON Choose a new category:", capitalize(CATEGORIES));
  }
  const idx = Number(steps[1]) - 1;
  const category = CATEGORIES[idx];
  if (!category) return "END Invalid category selected.";
  await SubscriptionService.changeCategory(phoneNumber, category);
  return `END Category updated to ${capitalize([category])[0]}.`;
}

async function handleUnsubscribe(steps: string[], phoneNumber: string): Promise<string> {
  if (steps.length === 1) {
    return "CON Are you sure you want to unsubscribe?\n1. Yes\n2. No";
  }
  if (steps[1] !== "1") return "END Unsubscribe cancelled.";
  await SubscriptionService.unsubscribe(phoneNumber);
  return "END You've been unsubscribed. No further charges will apply.";
}

/** UC-3: on-demand advice. First screen prompts for free text; the next request carries the question as raw text after "5*". */
async function handleAdviceRequest(question: string, phoneNumber: string): Promise<string> {
  if (!question) {
    return "CON Type your question (e.g. 'how do I stay focused at work?'):";
  }

  const user = await UserRepository.findByPhone(phoneNumber);
  if (!user) {
    return "END Please subscribe first before requesting advice.";
  }

  const category = user.category ?? "motivation";
  const answer = await AiService.answerUserQuestion(user.id, category, question);

  // USSD screens are short-lived, so send the full answer by SMS and just
  // confirm on-screen - avoids truncating a longer piece of advice.
  await SmsService.sendNow(user.id, phoneNumber, answer);
  return "END Got it! Your answer is on its way by SMS.";
}

function renderMenu(header: string, options: string[]): string {
  const lines = options.map((opt, i) => `${i + 1}. ${opt}`);
  return `${header}\n${lines.join("\n")}`;
}

function capitalize(words: string[]): string[] {
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1));
}
