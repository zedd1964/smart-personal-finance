import axios from "axios";

// Same-origin "/api" by default (Vercel + Vite dev proxy).
// Set VITE_API_URL only if the API is hosted on a different domain.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("finsmart_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token has expired, clear the session and send the user to login
// instead of leaving them on a page where every request fails.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || "";
    if (error.response?.status === 401 && !url.startsWith("/auth/")) {
      localStorage.removeItem("finsmart_token");
      localStorage.removeItem("finsmart_user");
      if (window.location.pathname !== "/login") window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

export default api;
