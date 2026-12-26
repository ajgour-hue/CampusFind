import axios from "axios";

const rawBase = (import.meta.env.VITE_API_URL || "").trim().replace(/\/$/, "");
const baseURL = rawBase ? rawBase : "/api";

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (fn) => {
  unauthorizedHandler = fn;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isAuthCheck =
      url.includes("/auth/login") ||
      url.includes("/auth/register") ||
      url.includes("/auth/verify-otp") ||
      url.includes("/auth/resend-otp") ||
      url.includes("/auth/forgot-password") ||
      url.includes("/auth/reset-password") ||
      url.includes("/auth/me");

    if (status === 401 && !isAuthCheck && typeof unauthorizedHandler === "function") {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
  error?.response?.data?.message || error?.message || fallback;

export const authApi = {
  register: (payload) => api.post("/auth/register", payload).then((r) => r.data),
  verifyOtp: (payload) => api.post("/auth/verify-otp", payload).then((r) => r.data),
  resendOtp: (payload) => api.post("/auth/resend-otp", payload).then((r) => r.data),
  login: (payload) => api.post("/auth/login", payload).then((r) => r.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
  me: () => api.get("/auth/me").then((r) => r.data),
  forgotPassword: (payload) => api.post("/auth/forgot-password", payload).then((r) => r.data),
  resetPassword: (payload) => api.post("/auth/reset-password", payload).then((r) => r.data),
};

export const reportApi = {
  list: (params) => api.get("/reports", { params }).then((r) => r.data),
  stats: () => api.get("/reports/stats").then((r) => r.data),
  getById: (id) => api.get(`/reports/${id}`).then((r) => r.data),
  create: (formData) =>
    api
      .post("/reports", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  update: (id, formData) =>
    api
      .patch(`/reports/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  markReturned: (id) => api.patch(`/reports/${id}/returned`).then((r) => r.data),
  remove: (id) => api.delete(`/reports/${id}`).then((r) => r.data),
};

export const contactApi = {
  send: (payload) => api.post("/contact", payload).then((r) => r.data),
};

export default api;
