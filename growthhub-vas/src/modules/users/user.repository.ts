import { query } from "../../db/pool";

export interface User {
  id: number;
  phone_number: string;
  name: string | null;
  age: number | null;
  gender: string | null;
  location: string | null;
  category: string | null;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export const UserRepository = {
  async findByPhone(phoneNumber: string): Promise<User | null> {
    const rows = await query<User>("SELECT * FROM users WHERE phone_number = $1", [phoneNumber]);
    return rows[0] ?? null;
  },

  async findOrCreateByPhone(phoneNumber: string): Promise<User> {
    const existing = await this.findByPhone(phoneNumber);
    if (existing) return existing;
    const rows = await query<User>(
      "INSERT INTO users (phone_number) VALUES ($1) RETURNING *",
      [phoneNumber]
    );
    return rows[0];
  },

  async updateCategory(userId: number, category: string): Promise<User | null> {
    const rows = await query<User>(
      "UPDATE users SET category = $2, updated_at = now() WHERE id = $1 RETURNING *",
      [userId, category]
    );
    return rows[0] ?? null;
  },

  async search(term: string | undefined, limit: number, offset: number): Promise<User[]> {
    if (term) {
      return query<User>(
        `SELECT * FROM users WHERE phone_number ILIKE $1 OR name ILIKE $1
         ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
        [`%${term}%`, limit, offset]
      );
    }
    return query<User>("SELECT * FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2", [limit, offset]);
  },

  async findById(id: number): Promise<User | null> {
    const rows = await query<User>("SELECT * FROM users WHERE id = $1", [id]);
    return rows[0] ?? null;
  },
};
