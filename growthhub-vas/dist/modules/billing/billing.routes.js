"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.billingRouter = void 0;
const express_1 = require("express");
const errorHandler_1 = require("../../middleware/errorHandler");
const billing_service_1 = require("./billing.service");
exports.billingRouter = (0, express_1.Router)();
// UC-13: MTN (or another provider's) async billing callback.
exports.billingRouter.post("/callback/:provider", (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const signature = req.header("X-Signature");
    await billing_service_1.BillingService.handleCallback(req.params.provider, { raw: req.body }, signature);
    // Callback contract expects a plain 200 acknowledgment regardless of
    // internal outcome, so the aggregator doesn't endlessly retry a
    // callback we've already processed idempotently.
    res.status(200).json({ received: true });
}));
//# sourceMappingURL=billing.routes.js.map