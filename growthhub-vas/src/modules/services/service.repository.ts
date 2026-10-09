import { query } from "../../db/pool";

export interface VasService {
  id: number;
  service_name: string;
  description: string | null;
  price: string;
  billing_cycle: "daily" | "weekly" | "monthly";
  status: "active" | "inactive";
  created_at: string;
}

export const ServiceRepository = {
  async findByName(name: string): Promise<VasService | null> {
    const rows = await query<VasService>("SELECT * FROM services WHERE service_name = $1", [name]);
    return rows[0] ?? null;
  },

  async findActive(): Promise<VasService[]> {
    return query<VasService>("SELECT * FROM services WHERE status = 'active' ORDER BY id");
  },

  async findById(id: number): Promise<VasService | null> {
    const rows = await query<VasService>("SELECT * FROM services WHERE id = $1", [id]);
    return rows[0] ?? null;
  },
};
