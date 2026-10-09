import { query } from "../../db/pool";
import type { PoolClient } from "pg";

export interface BillingTransaction {
  id: number;
  user_id: number;
  subscription_id: number | null;
  amount: string;
  transaction_reference: string;
  status: "initiated" | "success" | "failed";
  payment_date: string | null;
  created_at: string;
}

export const BillingRepository = {
  async create(
    params: { userId: number; subscriptionId: number; amount: number; reference: string },
    client?: PoolClient
  ): Promise<BillingTransaction> {
    const sql = `INSERT INTO billing_transactions (user_id, subscription_id, amount, transaction_reference, status)
                 VALUES ($1, $2, $3, $4, 'initiated') RETURNING *`;
    const values = [params.userId, params.subscriptionId, params.amount, params.reference];
    const rows = client
      ? (await client.query(sql, values)).rows
      : await query<BillingTransaction>(sql, values);
    return rows[0];
  },

  async findByReference(reference: string): Promise<BillingTransaction | null> {
    const rows = await query<BillingTransaction>(
      "SELECT * FROM billing_transactions WHERE transaction_reference = $1",
      [reference]
    );
    return rows[0] ?? null;
  },

  /** Idempotent: only moves initiated -> success/failed once. Safe to call twice for the same callback. */
  async markResolved(reference: string, status: "success" | "failed"): Promise<BillingTransaction | null> {
    const rows = await query<BillingTransaction>(
      `UPDATE billing_transactions
       SET status = $2::text, payment_date = CASE WHEN $2::text = 'success' THEN now() ELSE payment_date END
       WHERE transaction_reference = $1 AND status = 'initiated'
       RETURNING *`,
      [reference, status]
    );
    return rows[0] ?? null;
  },

  async recentFailuresForSubscription(subscriptionId: number, sinceDays: number): Promise<number> {
    const rows = await query<{ count: string }>(
      `SELECT COUNT(*)::text as count FROM billing_transactions
       WHERE subscription_id = $1 AND status = 'failed' AND created_at > now() - ($2::text || ' days')::interval`,
      [subscriptionId, sinceDays]
    );
    return Number(rows[0]?.count ?? 0);
  },
};
