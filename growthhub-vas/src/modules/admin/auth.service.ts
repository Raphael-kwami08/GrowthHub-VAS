import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { query } from "../../db/pool";
import { env } from "../../config/env";
import { AppError } from "../../middleware/errorHandler";

export interface AdminUser {
  id: number;
  username: string;
  password_hash: string;
  role: "super_admin" | "content_manager" | "support_agent";
  created_at: string;
}

export interface AdminTokenPayload {
  sub: number;
  username: string;
  role: AdminUser["role"];
}

export const AuthService = {
  async login(username: string, password: string) {
    const rows = await query<AdminUser>("SELECT * FROM admin_users WHERE username = $1", [username]);
    const admin = rows[0];
    if (!admin) throw new AppError(401, "Invalid credentials");

    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) throw new AppError(401, "Invalid credentials");

    const payload: AdminTokenPayload = { sub: admin.id, username: admin.username, role: admin.role };
    const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
      expiresIn: env.JWT_ACCESS_TTL as jwt.SignOptions["expiresIn"],
    });
    const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_TTL as jwt.SignOptions["expiresIn"],
    });

    return { accessToken, refreshToken, role: admin.role };
  },

  async createAdmin(username: string, password: string, role: AdminUser["role"] = "content_manager") {
    const passwordHash = await bcrypt.hash(password, 12);
    const rows = await query<AdminUser>(
      "INSERT INTO admin_users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING *",
      [username, passwordHash, role]
    );
    return rows[0];
  },

  async updatePassword(username: string, newPassword: string) {
    const passwordHash = await bcrypt.hash(newPassword, 12);
    const rows = await query<AdminUser>(
      "UPDATE admin_users SET password_hash = $2 WHERE username = $1 RETURNING *",
      [username, passwordHash]
    );
    if (!rows[0]) throw new AppError(404, `No admin found with username "${username}"`);
    return rows[0];
  },

  refresh(refreshToken: string) {
    try {
      const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as unknown as AdminTokenPayload;
      const accessToken = jwt.sign(
        { sub: payload.sub, username: payload.username, role: payload.role },
        env.JWT_ACCESS_SECRET,
        { expiresIn: env.JWT_ACCESS_TTL as jwt.SignOptions["expiresIn"] }
      );
      return { accessToken };
    } catch {
      throw new AppError(401, "Invalid or expired refresh token");
    }
  },
};
