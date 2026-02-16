import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

import { useAuthStore } from "../state/authStore";

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

const API_BASE_URL = "http://127.0.0.1:8000/api/";

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const accessToken = useAuthStore.getState().accessToken;
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    if (!originalRequest) {
      return Promise.reject(error);
    }

    const statusCode = error.response?.status;
    const requestUrl = originalRequest.url || "";
    const isRefreshRequest = requestUrl.includes("auth/token/refresh/");
    const isLoginRequest = requestUrl.includes("auth/login/");

    if (
      statusCode === 401 &&
      !originalRequest._retry &&
      !isRefreshRequest &&
      !isLoginRequest
    ) {
      originalRequest._retry = true;

      const { refreshToken, setTokens, logout } = useAuthStore.getState();
      if (!refreshToken) {
        logout();
        return Promise.reject(error);
      }

      try {
        const refreshResponse = await axios.post<{ access: string }>(
          `${API_BASE_URL}auth/token/refresh/`,
          { refresh: refreshToken }
        );

        const nextAccessToken = refreshResponse.data.access;
        setTokens(nextAccessToken, refreshToken);
        originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        logout();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
