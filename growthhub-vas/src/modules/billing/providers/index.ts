import { MTNProvider } from "./MTNProvider";
import type { BillingProvider } from "./BillingProvider";

/**
 * Factory for the active billing provider(s). To add a second telecom:
 *   1. Implement BillingProvider in a new file (e.g. VodafoneProvider.ts).
 *   2. Register it here keyed by provider name.
 *   3. Store which provider a subscription/service uses (e.g. services.provider column)
 *      and look it up via getBillingProvider(name) instead of hardcoding MTNProvider.
 * No other module should import a concrete provider class directly.
 */
const providers: Record<string, BillingProvider> = {
  mtn: new MTNProvider(),
};

export function getBillingProvider(name: string = "mtn"): BillingProvider {
  const provider = providers[name];
  if (!provider) throw new Error(`Unknown billing provider: ${name}`);
  return provider;
}

export type { BillingProvider, ChargeRequest, ChargeResult, VerifiedCallback } from "./BillingProvider";
