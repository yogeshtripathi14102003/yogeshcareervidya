"use client";
// The ONE axios instance for browser code. Handles:
//   • Bearer token from the session store
//   • silent refresh on TOKEN_EXPIRED (queued, so parallel requests refresh once)
//   • inactivity logout
//   • normalized error messages: err.userMessage is always a readable string
import axios from "axios";
import { ENDPOINTS } from "./endpoints.js";
import { session } from "../auth/session.js";

export const api = axios.create({
  baseURL: "", // same-origin: Next.js rewrites /api/v1/* to the backend
  withCredentials: true,
  timeout: 30_000,
});

let isRefreshing = false;
let waiters = [];

const flush = (error, token = null) => {
  waiters.forEach(({ resolve, reject }) => (error ? reject(error) : resolve(token)));
  waiters = [];
};

/** Best human-readable message for any API error. */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  const d = error?.response?.data;
  if (typeof d === "string" && d.length < 200) return d;
  return d?.message || d?.msg || d?.error || (error?.code === "ECONNABORTED" ? "Request timed out" : null) || error?.message || fallback;
};

api.interceptors.request.use((config) => {
  const token = session.getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config || {};
    const status = error.response?.status;
    const code = error.response?.data?.code;
    error.userMessage = getErrorMessage(error);

    if (code === "INACTIVITY_LOGOUT") {
      session.clear();
      if (typeof window !== "undefined") window.location.href = "/login?reason=inactivity";
      return Promise.reject(error);
    }

    // Refresh only when the access token itself expired (a plain 403 "insufficient role" must not loop).
    if (status === 403 && code === "TOKEN_EXPIRED" && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => waiters.push({ resolve, reject })).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      original._retry = true;
      isRefreshing = true;
      try {
        const { data } = await axios.post(ENDPOINTS.auth.refresh, {}, { withCredentials: true });
        session.setToken(data.accessToken);
        flush(null, data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (refreshError) {
        flush(refreshError);
        session.clear();
        if (typeof window !== "undefined") window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    if (status === 401 && !original._retry) session.clear();
    return Promise.reject(error);
  }
);

export default api;
