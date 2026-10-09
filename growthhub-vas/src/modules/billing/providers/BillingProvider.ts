/**
 * Telecom-agnostic billing abstraction.
 *
 * Every telecom integration (MTN today, another operator tomorrow) implements
 * this interface. Nothing in BillingService should ever import a specific
 * provider directly except through the factory in index.ts, so switching or
 * adding a provider never touches subscription/renewal logic.
 */

export interface ChargeRequest {
  /** E.164 or local format phone number to charge. */
  phoneNumber: string;
  /** Amount in the local currency's smallest sane unit for the API, e.g. GHS as a decimal. */
  amount: number;
  /** Our own reference so callbacks can be matched back to a transaction idempotently. */
  reference: string;
  /** Optional human-readable narration shown on the customer's statement, if supported. */
  narration?: string;
}

export type ChargeOutcome = "success" | "failed" | "pending";

export interface ChargeResult {
  outcome: ChargeOutcome;
  providerReference?: string;
  reasonCode?: string;
  reasonMessage?: string;
}

export interface CallbackPayload {
  /** Raw body as received from the provider webhook. */
  raw: Record<string, unknown>;
}

export interface VerifiedCallback {
  reference: string;
  outcome: ChargeOutcome;
  providerReference?: string;
  reasonMessage?: string;
}

export interface BillingProvider {
  readonly name: string;

  /** Initiate an airtime charge. May resolve immediately (sync providers) or return "pending" (async/callback-based providers). */
  charge(request: ChargeRequest): Promise<ChargeResult>;

  /** Validate an inbound webhook (signature/shared-secret) and normalize it. Throw if invalid. */
  verifyCallback(payload: CallbackPayload, signatureHeader: string | undefined): VerifiedCallback;
}
