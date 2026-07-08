import axios from "axios";

// Create the main Axios instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  timeout: 15000,
});

// A separate instance for token refresh to avoid request interceptor loops
const refreshInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  timeout: 10000,
});

// Request Interceptor: Attach access token and client timezone
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Automatically send user's timezone offset/name for date helper support
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timezone) {
      config.headers["x-timezone"] = timezone;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Refresh Token, Retries, and Global Errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Initialize retry counter if not present
    if (!originalRequest) {
      return Promise.reject(error);
    }
    originalRequest._retryCount = originalRequest._retryCount || 0;

    // 1. Handle Token Expiration (401 Unauthorized)
    if (error.response?.status === 401 && !originalRequest._isRetry) {
      originalRequest._isRetry = true;
      const refreshToken = localStorage.getItem("refreshToken");

      if (refreshToken) {
        try {
          // Attempt to renew tokens
          const res = await refreshInstance.post("/auth/refresh", { refreshToken });
          const { token: newToken, refreshToken: newRefreshToken } = res.data;

          localStorage.setItem("token", newToken);
          localStorage.setItem("refreshToken", newRefreshToken);

          // Update header and retry the original request
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          console.error("Token refresh failed. Redirecting to login...", refreshError);
          // Refresh failed: clear storage and redirect
          localStorage.removeItem("token");
          localStorage.removeItem("refreshToken");
          localStorage.removeItem("user");

          const path = window.location.pathname;
          if (path !== "/login" && path !== "/register" && path !== "/") {
            window.location.href = "/login";
          }
          return Promise.reject(refreshError);
        }
      } else {
        // No refresh token: clear storage and redirect if needed
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        const path = window.location.pathname;
        if (path !== "/login" && path !== "/register" && path !== "/") {
          window.location.href = "/login";
        }
      }
    }

    // 2. Retry Logic for transient server or network issues (503, 504, or network failure)
    const isNetworkOrTimeoutError = !error.response || error.code === "ECONNABORTED";
    const isTransientServerError = error.response?.status === 503 || error.response?.status === 504;

    if ((isNetworkOrTimeoutError || isTransientServerError) && originalRequest._retryCount < 2) {
      originalRequest._retryCount += 1;
      const delayMs = originalRequest._retryCount * 1000; // Exponential backoff

      console.warn(`Transient error encountered (${error.message}). Retrying request (attempt ${originalRequest._retryCount}/2) in ${delayMs}ms...`);
      
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return api(originalRequest);
    }

    // Propagate all other errors
    return Promise.reject(error);
  }
);

export default api;
