import { query } from "../../db/pool";

export interface Content {
  id: number;
  service_id: number;
  category: string | null;
  message: string;
  created_by: number | null;
  is_ai_generated: boolean;
  approval_status: "pending" | "approved" | "rejected";
  scheduled_date: string | null;
  created_at: string;
}

export const ContentRepository = {
  async create(params: {
    serviceId: number;
    category: string;
    message: string;
    createdBy: number | null;
    isAiGenerated: boolean;
    scheduledDate?: string | null;
  }): Promise<Content> {
    const rows = await query<Content>(
      `INSERT INTO content (service_id, category, message, created_by, is_ai_generated, scheduled_date)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        params.serviceId,
        params.category,
        params.message,
        params.createdBy,
        params.isAiGenerated,
        params.scheduledDate ?? null,
      ]
    );
    return rows[0];
  },

  async setApproval(id: number, status: "approved" | "rejected"): Promise<Content | null> {
    const rows = await query<Content>(
      `UPDATE content SET approval_status = $2 WHERE id = $1 RETURNING *`,
      [id, status]
    );
    return rows[0] ?? null;
  },

  async listPendingReview(): Promise<Content[]> {
    return query<Content>(`SELECT * FROM content WHERE approval_status = 'pending' ORDER BY created_at`);
  },

  /** Pull one approved, scheduled-for-today (or evergreen) item for a category - used by the daily batch as a cheaper alternative to always calling the AI API live. */
  async findApprovedForCategory(category: string): Promise<Content | null> {
    const rows = await query<Content>(
      `SELECT * FROM content
       WHERE category = $1 AND approval_status = 'approved'
         AND (scheduled_date IS NULL OR scheduled_date = CURRENT_DATE)
       ORDER BY random() LIMIT 1`,
      [category]
    );
    return rows[0] ?? null;
  },
};
