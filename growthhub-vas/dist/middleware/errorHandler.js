"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
exports.notFoundHandler = notFoundHandler;
exports.errorHandler = errorHandler;
exports.asyncHandler = asyncHandler;
const logger_1 = require("../utils/logger");
class AppError extends Error {
    statusCode;
    details;
    constructor(statusCode, message, details) {
        super(message);
        this.statusCode = statusCode;
        this.details = details;
        this.name = "AppError";
    }
}
exports.AppError = AppError;
function notFoundHandler(req, res) {
    res.status(404).json({ error: "Not found", path: req.path });
}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function errorHandler(err, req, res, _next) {
    if (err instanceof AppError) {
        if (err.statusCode >= 500)
            logger_1.logger.error({ err }, err.message);
        return res.status(err.statusCode).json({ error: err.message, details: err.details });
    }
    logger_1.logger.error({ err }, "Unhandled error");
    return res.status(500).json({ error: "Internal server error" });
}
/** Wrap an async route handler so rejected promises reach errorHandler. */
function asyncHandler(fn) {
    return (req, res, next) => {
        fn(req, res, next).catch(next);
    };
}
//# sourceMappingURL=errorHandler.js.map