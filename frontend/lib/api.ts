import axios from 'axios';
import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const access = Cookies.get('access_token');
  if (access && config.headers) {
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

// Auto-refresh access token sekali kalau kena 401, lalu ulangi request aslinya.
let isRefreshing = false;
let pendingQueue: Array<() => void> = [];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve) => {
          pendingQueue.push(() => resolve(api(originalRequest)));
        });
      }

      isRefreshing = true;
      const refresh = Cookies.get('refresh_token');

      if (!refresh) {
        clearAuthCookies();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        const { data } = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, { refresh });
        Cookies.set('access_token', data.access, { sameSite: 'strict' });
        pendingQueue.forEach((cb) => cb());
        pendingQueue = [];
        return api(originalRequest);
      } catch (refreshError) {
        clearAuthCookies();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export function setAuthCookies(access: string, refresh: string) {
  Cookies.set('access_token', access, { sameSite: 'strict' });
  Cookies.set('refresh_token', refresh, { sameSite: 'strict' });
}

export function clearAuthCookies() {
  Cookies.remove('access_token');
  Cookies.remove('refresh_token');
}

export function getAccessToken() {
  return Cookies.get('access_token');
}
