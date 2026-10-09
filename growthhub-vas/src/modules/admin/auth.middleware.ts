import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { AppError } from "../../middleware/errorHandler";
import type { AdminTokenPayload } from "./auth.service";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      admin?: AdminTokenPayload;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(new AppError(401, "Missing bearer token"));

  try {
    const token = header.slice("Bearer ".length);
    req.admin = jwt.verify(token, env.JWT_ACCESS_SECRET) as unknown as AdminTokenPayload;
    next();
  } catch {
    next(new AppError(401, "Invalid or expired token"));
  }
}

export function requireRole(...roles: AdminTokenPayload["role"][]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.admin) return next(new AppError(401, "Not authenticated"));
    if (!roles.includes(req.admin.role)) return next(new AppError(403, "Insufficient permissions"));
    next();
  };
}
