import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { API_PREFIX, ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '@/constants';
import { useToastStore, useAuthStore } from '@/store';

// ============================================================
// HTTP CLIENT - Axios Instance
// ============================================================

const httpClient: AxiosInstance = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}${API_PREFIX}`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// ============================================================
// REQUEST INTERCEPTOR - Attach token
// ============================================================

httpClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ============================================================
// RESPONSE INTERCEPTOR - Handle errors, refresh token
// ============================================================

let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;
    const { warning, error: toastError } = useToastStore.getState();

    // 1. Handle Validation / Bad Request (HTTP 400)
    // Pass the error down to React Hook Form or specific catch block, we don't always want a global toast for 400.
    if (status === 400) {
      return Promise.reject(error);
    }

    // 2. Handle Unauthorized (HTTP 401)
    if (status === 401 && !originalRequest._retry) {
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (!refreshToken) {
        warning('Phiên đăng nhập hết hạn', 'Vui lòng đăng nhập lại.');
        handleUnauthorized();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve) => {
          refreshQueue.push((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(httpClient(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const response = await axios.post(
          `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}${API_PREFIX}/auth/refresh`,
          { token: refreshToken },
        );

        const newToken = response.data.result?.token;
        if (newToken) {
          localStorage.setItem(ACCESS_TOKEN_KEY, newToken);
          refreshQueue.forEach((cb) => cb(newToken));
          refreshQueue = [];
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return httpClient(originalRequest);
        }
      } catch {
        warning('Phiên đăng nhập hết hạn', 'Vui lòng đăng nhập lại.');
        handleUnauthorized();
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }

    // 3. Handle Forbidden (HTTP 403)
    if (status === 403) {
      const serverMessage = (error.response?.data as any)?.message;
      if (serverMessage) {
        window.location.href = `/403?message=${encodeURIComponent(serverMessage)}`;
      } else {
        window.location.href = '/403';
      }
      return Promise.reject(error);
    }

    // 4. Handle Server Error / Network Error (HTTP 500+)
    if (!status || status >= 500) {
      toastError('Lỗi hệ thống', 'Hệ thống đang bảo trì hoặc mất kết nối, vui lòng thử lại sau.');
      return Promise.reject(error);
    }

    return Promise.reject(error);
  },
);

function handleUnauthorized() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  useAuthStore.getState().clearAuth();
  window.location.href = '/login';
}

export default httpClient;
