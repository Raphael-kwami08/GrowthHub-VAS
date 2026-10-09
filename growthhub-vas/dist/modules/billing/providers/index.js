"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBillingProvider = getBillingProvider;
const MTNProvider_1 = require("./MTNProvider");
/**
 * Factory for the active billing provider(s). To add a second telecom:
 *   1. Implement BillingProvider in a new file (e.g. VodafoneProvider.ts).
 *   2. Register it here keyed by provider name.
 *   3. Store which provider a subscription/service uses (e.g. services.provider column)
 *      and look it up via getBillingProvider(name) instead of hardcoding MTNProvider.
 * No other module should import a concrete provider class directly.
 */
const providers = {
    mtn: new MTNProvider_1.MTNProvider(),
};
function getBillingProvider(name = "mtn") {
    const provider = providers[name];
    if (!provider)
        throw new Error(`Unknown billing provider: ${name}`);
    return provider;
}
//# sourceMappingURL=index.js.map