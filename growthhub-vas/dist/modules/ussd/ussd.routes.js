"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ussdRouter = void 0;
const express_1 = require("express");
const ussd_controller_1 = require("./ussd.controller");
const errorHandler_1 = require("../../middleware/errorHandler");
exports.ussdRouter = (0, express_1.Router)();
// Aggregators POST here on every keystroke of the session.
exports.ussdRouter.post("/", (0, errorHandler_1.asyncHandler)(ussd_controller_1.handleUssdRequest));
//# sourceMappingURL=ussd.routes.js.map