/**
 * LoopPrep AI - Complete API Client
 * Axios instance with JWT interceptors + all API modules
 */
import axios, { AxiosInstance, AxiosRequestConfig } from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
const API_PREFIX = "/api/v1";

// ─── Axios Instance ────────────────────────────────────────────────────────────

const api: AxiosInstance = axios.create({
  baseURL: `${API_BASE}${API_PREFIX}`,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

// Request interceptor: attach JWT
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("auth-store");
    if (stored) {
      try {
        const { state } = JSON.parse(stored);
        if (state?.accessToken) {
          config.headers.Authorization = `Bearer ${state.accessToken}`;
        }
      } catch (_) {}
    }
  }
  return config;
});

// Response interceptor: auto-refresh on 401
api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const stored = localStorage.getItem("auth-store");
        if (stored) {
          const { state } = JSON.parse(stored);
          if (state?.refreshToken) {
            const res = await axios.post(`${API_BASE}${API_PREFIX}/auth/refresh`, {
              refresh_token: state.refreshToken,
            });
            const newState = { ...state, accessToken: res.data.access_token };
            localStorage.setItem("auth-store", JSON.stringify({ state: newState }));
            original.headers.Authorization = `Bearer ${res.data.access_token}`;
            return api(original);
          }
        }
      } catch (_) {
        if (typeof window !== "undefined") window.location.href = "/auth/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// ─── Auth API ─────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: {
    email: string;
    username: string;
    full_name: string;
    password: string;
  }) => api.post("/auth/register", data),

  login: (email: string, password: string) => {
    const form = new URLSearchParams();
    form.append("username", email);
    form.append("password", password);
    return api.post("/auth/login", form, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  },

  refresh: (refreshToken: string) =>
    api.post("/auth/refresh", { refresh_token: refreshToken }),

  me: () => api.get("/auth/me"),

  forgotPassword: (email: string) =>
    api.post("/auth/forgot-password", { email }),

  resetPassword: (token: string, newPassword: string) =>
    api.post("/auth/reset-password", { token, new_password: newPassword }),
};

// ─── Companies API ────────────────────────────────────────────────────────────

export const companiesApi = {
  list: (params?: { tier?: string; search?: string; industry?: string; skip?: number; limit?: number }) =>
    api.get("/companies/", { params }),

  getBySlug: (slug: string) => api.get(`/companies/${slug}`),

  getRoles: (slug: string) => api.get(`/companies/${slug}/roles`),

  getPipeline: (companySlug: string, roleSlug: string) =>
    api.get(`/companies/${companySlug}/roles/${roleSlug}/pipeline`),

  getCulture: (slug: string) => api.get(`/companies/${slug}/culture`),
};

// ─── Sessions API ─────────────────────────────────────────────────────────────

export const sessionsApi = {
  create: (data: {
    company_id: string;
    role_id: string;
    round_type: string;
    stage_id?: string;
    difficulty?: string;
  }) => api.post("/sessions/", data),

  list: (params?: {
    status?: string;
    company_id?: string;
    round_type?: string;
    skip?: number;
    limit?: number;
  }) => api.get("/sessions/", { params }),

  get: (id: string) => api.get(`/sessions/${id}`),

  abandon: (id: string) => api.delete(`/sessions/${id}`),

  evaluateCode: (sessionId: string, data: {
    language: string;
    code: string;
    problem_statement: string;
  }) => api.post(`/sessions/${sessionId}/evaluate-code`, data),
};

// ─── Analytics API ────────────────────────────────────────────────────────────

export const analyticsApi = {
  getDashboardStats: () => api.get("/analytics/dashboard-stats"),

  getProgress: () => api.get("/analytics/progress"),

  getWeeklyReport: () => api.get("/analytics/weekly-report"),

  getSessionFeedback: (sessionId: string) =>
    api.get(`/analytics/feedback/${sessionId}`),

  trackEvent: (eventType: string, eventData?: Record<string, unknown>) =>
    api.post("/analytics/events", null, {
      params: { event_type: eventType },
      data: eventData || {},
    }),
};

// ─── Feedback API ─────────────────────────────────────────────────────────────

export const feedbackApi = {
  list: (params?: { skip?: number; limit?: number }) =>
    api.get("/feedback/", { params }),

  get: (id: string) => api.get(`/feedback/${id}`),

  getBySession: (sessionId: string) =>
    api.get(`/feedback/session/${sessionId}`),

  getDetailed: (sessionId: string) =>
    api.get(`/feedback/session/${sessionId}/detailed`),
};

// ─── Users API ────────────────────────────────────────────────────────────────

export const usersApi = {
  me: () => api.get("/users/me"),

  update: (data: {
    full_name?: string;
    bio?: string;
    linkedin_url?: string;
    github_url?: string;
    target_companies?: string[];
    target_roles?: string[];
  }) => api.put("/users/me", data),

  getProgress: () => api.get("/users/me/progress"),

  getResumes: () => api.get("/users/me/resumes"),

  uploadResume: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post("/users/me/resume", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

// ─── Questions API ────────────────────────────────────────────────────────────

export const questionsApi = {
  list: (params?: {
    round_type?: string;
    difficulty?: string;
    company_id?: string;
    skip?: number;
    limit?: number;
  }) => api.get("/questions/", { params }),

  get: (id: string) => api.get(`/questions/${id}`),

  generate: (data: {
    company_slug?: string;
    round_type: string;
    difficulty?: string;
    count?: number;
    context?: string;
  }) => api.post("/questions/generate", data),

  getRandom: (params: { round_type: string; count?: number; difficulty?: string }) =>
    api.get("/questions/random/practice", { params }),
};

// ─── Roles API ────────────────────────────────────────────────────────────────

export const rolesApi = {
  list: (params?: { company_id?: string; level?: string }) =>
    api.get("/roles/", { params }),

  get: (id: string) => api.get(`/roles/${id}`),
};

// ─── Admin API ────────────────────────────────────────────────────────────────

export const adminApi = {
  getStats: () => api.get("/admin/stats"),
  listUsers: (params?: { skip?: number; limit?: number }) =>
    api.get("/admin/users", { params }),
  updateUserRole: (userId: string, role: string) =>
    api.put(`/admin/users/${userId}/role`, null, { params: { role } }),
  toggleUserActive: (userId: string) =>
    api.put(`/admin/users/${userId}/toggle-active`),
  getSessions: (params?: { status?: string; skip?: number; limit?: number }) =>
    api.get("/admin/sessions", { params }),
  createCompany: (data: Record<string, unknown>) =>
    api.post("/admin/companies", data),
  reseed: () => api.post("/admin/reseed"),
};

// ─── WebSocket Factory ────────────────────────────────────────────────────────

export function createInterviewWebSocket(sessionId: string, token: string): WebSocket {
  const url = `${WS_BASE}${API_PREFIX}/ws/interview/${sessionId}?token=${encodeURIComponent(token)}`;
  return new WebSocket(url);
}

// ─── Health Check ─────────────────────────────────────────────────────────────

export const healthCheck = () =>
  axios.get(`${API_BASE}/health`).then((r) => r.data);
