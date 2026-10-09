const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";

export interface AnalyticsOverview {
  subscribers: { active: string; cancelled: string; suspended: string };
  revenue: { today: string; month: string };
  delivery: { sent: string; failed: string };
  categories: { category: string; count: string }[];
}

export interface AdminUserRecord {
  id: number;
  phone_number: string;
  name: string | null;
  category: string | null;
  status: string;
  created_at: string;
}

export interface ContentItem {
  id: number;
  category: string | null;
  message: string;
  is_ai_generated: boolean;
  approval_status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface DailyStat {
  day: string;
  new_subscriptions: string;
  revenue: string;
}

export interface VasService {
  id: number;
  service_name: string;
  price: string;
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("gh_access_token");
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: response.statusText }));
    throw new ApiError(response.status, body.error ?? "Request failed");
  }
  return response.json() as Promise<T>;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ accessToken: string; refreshToken: string; role: string }>("/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  analyticsOverview: () => request<AnalyticsOverview>("/admin/analytics/overview"),

  dailyStats: (days = 14) => request<DailyStat[]>(`/admin/analytics/daily?days=${days}`),

  listUsers: (search?: string, limit = 50, offset = 0) =>
    request<AdminUserRecord[]>(
      `/admin/users?limit=${limit}&offset=${offset}${search ? `&search=${encodeURIComponent(search)}` : ""}`
    ),

  listServices: () => request<VasService[]>("/admin/services"),

  createContent: (body: { serviceId: number; category: string; message: string }) =>
    request<ContentItem>("/admin/content", { method: "POST", body: JSON.stringify(body) }),

  pendingContent: () => request<ContentItem[]>("/admin/content/pending"),

  approveContent: (id: number) => request<ContentItem>(`/admin/content/${id}/approve`, { method: "POST" }),

  rejectContent: (id: number) => request<ContentItem>(`/admin/content/${id}/reject`, { method: "POST" }),
};

export { ApiError };
