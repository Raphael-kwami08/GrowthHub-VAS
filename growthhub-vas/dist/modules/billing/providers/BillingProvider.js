"use strict";
/**
 * Telecom-agnostic billing abstraction.
 *
 * Every telecom integration (MTN today, another operator tomorrow) implements
 * this interface. Nothing in BillingService should ever import a specific
 * provider directly except through the factory in index.ts, so switching or
 * adding a provider never touches subscription/renewal logic.
 */
Object.defineProperty(exports, "__esModule", { value: true });
//# sourceMappingURL=BillingProvider.js.map