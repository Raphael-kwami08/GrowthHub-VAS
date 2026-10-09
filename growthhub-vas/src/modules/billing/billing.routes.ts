import { Router } from "express";
import { asyncHandler } from "../../middleware/errorHandler";
import { BillingService } from "./billing.service";

export const billingRouter = Router();

// UC-13: MTN (or another provider's) async billing callback.
billingRouter.post(
  "/callback/:provider",
  asyncHandler(async (req, res) => {
    const signature = req.header("X-Signature");
    await BillingService.handleCallback(req.params.provider, { raw: req.body }, signature);
    // Callback contract expects a plain 200 acknowledgment regardless of
    // internal outcome, so the aggregator doesn't endlessly retry a
    // callback we've already processed idempotently.
    res.status(200).json({ received: true });
  })
);
