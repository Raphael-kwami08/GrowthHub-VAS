import { Router } from "express";
import { handleUssdRequest } from "./ussd.controller";
import { asyncHandler } from "../../middleware/errorHandler";

export const ussdRouter = Router();

// Aggregators POST here on every keystroke of the session.
ussdRouter.post("/", asyncHandler(handleUssdRequest));
