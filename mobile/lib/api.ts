import axios, { AxiosError } from "axios";

declare const process: {
  env: {
    EXPO_PUBLIC_API_URL?: string;
  };
};

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("visman_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally — clear auth and redirect to login
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("visman_token");
      localStorage.removeItem("visman_profile");
      window.location.replace("/login");
    }
    return Promise.reject(error);
  }
);

// ── AUTH ─────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),
  me: () => api.get("/auth/me"),
  updateMe: (data: Record<string, unknown>) => api.patch("/auth/me", data),
  createStaff: (email: string, password: string, role: string) =>
    api.post("/auth/register/staff", { email, password, role }),
  registerStudent: (data: Record<string, unknown>) => api.post("/auth/register/student", data),
  logout: () => api.post("/auth/logout"),
};

// ── APPLICANTS ───────────────────────────────────────────────
export const applicantsApi = {
  list: (params?: Record<string, unknown>) => api.get("/applicants/", { params }),
  get: (id: string) => api.get(`/applicants/${id}`),
  create: (data: Record<string, unknown>) => api.post("/applicants/", data),
  update: (id: string, data: Record<string, unknown>) => api.patch(`/applicants/${id}`, data),
  pickUp: (applicant_id: string) => api.post("/applicants/pick-up", { applicant_id }),
  forward: (applicant_id: string) => api.post("/applicants/forward", { applicant_id }),
  sendBack: (applicant_id: string, note: string) =>
    api.post("/applicants/send-back", { applicant_id, note }),
  close: (applicant_id: string) => api.post("/applicants/close", { applicant_id }),
  journey: (id: string) => api.get(`/applicants/${id}/journey`),
};

// ── NOTES ────────────────────────────────────────────────────
export const notesApi = {
  list: (applicant_id: string) => api.get(`/notes/${applicant_id}`),
  create: (applicant_id: string, content: string) =>
    api.post("/notes/", { applicant_id, content }),
  delete: (id: string) => api.delete(`/notes/${id}`),
};

// ── DOCUMENTS ────────────────────────────────────────────────
export const documentsApi = {
  list: (applicant_id: string) => api.get(`/documents/${applicant_id}`),
  create: (data: Record<string, unknown>) => api.post("/documents/", data),
  upload: (document_id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post(`/documents/upload/${document_id}`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  verify: (document_id: string) => api.post("/documents/verify", { document_id }),
  reject: (document_id: string, rejection_note: string) =>
    api.post("/documents/reject", { document_id, rejection_note }),
  templates: (consultancy_id: string) =>
    api.get(`/documents/templates/${consultancy_id}`),
};

// ── TASKS ────────────────────────────────────────────────────
export const tasksApi = {
  list: () => api.get("/tasks/"),
  create: (data: Record<string, unknown>) => api.post("/tasks/", data),
  update: (id: string, data: Record<string, unknown>) => api.patch(`/tasks/${id}`, data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
  toggle: (id: string, is_done: boolean) => api.patch(`/tasks/${id}`, { is_done }),
};

// ── REQUESTS ─────────────────────────────────────────────────
export const requestsApi = {
  list: (applicant_id: string) => api.get(`/requests/${applicant_id}`),
  send: (data: Record<string, unknown>) => api.post("/requests/", data),
};

// ── FINANCE ──────────────────────────────────────────────────
export const financeApi = {
  list: () => api.get("/finance/"),
  summary: () => api.get("/finance/summary"),
  create: (data: Record<string, unknown>) => api.post("/finance/", data),
  update: (id: string, data: Record<string, unknown>) => api.patch(`/finance/${id}`, data),
};

// ── COUNTRIES ────────────────────────────────────────────────
export const countriesApi = {
  list: () => api.get("/countries/"),
  add: (name: string, flag_emoji: string) =>
    api.post("/countries/", { name, flag_emoji }),
};

// ── ANALYTICS ────────────────────────────────────────────────
export const analyticsApi = {
  overview: () => api.get("/analytics/overview"),
  team: () => api.get("/analytics/team"),
};

// ── TEAM ─────────────────────────────────────────────────────
export const teamApi = {
  list: () => api.get("/team/"),
};

// ── NOTIFICATIONS ────────────────────────────────────────────
export const notifsApi = {
  list: () => api.get("/notifications/"),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch("/notifications/read-all"),
};

// ── AI ───────────────────────────────────────────────────────
export const aiApi = {
  generateSOP: (data: Record<string, unknown>) => api.post("/ai/sop", data),
  visaCheck: (data: Record<string, unknown>) => api.post("/ai/visa-check", data),
};
