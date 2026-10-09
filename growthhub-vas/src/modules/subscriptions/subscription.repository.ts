import { query } from "../../db/pool";

export interface Subscription {
  id: number;
  user_id: number;
  service_id: number;
  start_date: string;
  renewal_date: string;
  status: "pending" | "active" | "suspended" | "cancelled";
  created_at: string;
}

export const SubscriptionRepository = {
  async createPending(userId: number, serviceId: number, renewalDate: Date): Promise<Subscription> {
    const rows = await query<Subscription>(
      `INSERT INTO subscriptions (user_id, service_id, renewal_date, status)
       VALUES ($1, $2, $3, 'pending') RETURNING *`,
      [userId, serviceId, renewalDate]
    );
    return rows[0];
  },

  async activate(subscriptionId: number): Promise<Subscription | null> {
    const rows = await query<Subscription>(
      `UPDATE subscriptions SET status = 'active' WHERE id = $1 RETURNING *`,
      [subscriptionId]
    );
    return rows[0] ?? null;
  },

  async suspend(subscriptionId: number): Promise<Subscription | null> {
    const rows = await query<Subscription>(
      `UPDATE subscriptions SET status = 'suspended' WHERE id = $1 RETURNING *`,
      [subscriptionId]
    );
    return rows[0] ?? null;
  },

  async cancel(subscriptionId: number): Promise<Subscription | null> {
    const rows = await query<Subscription>(
      `UPDATE subscriptions SET status = 'cancelled' WHERE id = $1 RETURNING *`,
      [subscriptionId]
    );
    return rows[0] ?? null;
  },

  async findActiveByUser(userId: number): Promise<Subscription | null> {
    const rows = await query<Subscription>(
      `SELECT * FROM subscriptions WHERE user_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1`,
      [userId]
    );
    return rows[0] ?? null;
  },

  async findDueForRenewal(): Promise<Subscription[]> {
    return query<Subscription>(
      `SELECT * FROM subscriptions WHERE status = 'active' AND renewal_date <= now()`
    );
  },

  async bumpRenewalDate(subscriptionId: number, nextRenewal: Date): Promise<void> {
    await query(`UPDATE subscriptions SET renewal_date = $2 WHERE id = $1`, [subscriptionId, nextRenewal]);
  },

  async allActiveForDailyBatch(): Promise<Array<Subscription & { phone_number: string; category: string | null }>> {
    return query(
      `SELECT s.*, u.phone_number, u.category
       FROM subscriptions s
       JOIN users u ON u.id = s.user_id
       WHERE s.status = 'active'`
    );
  },
};
