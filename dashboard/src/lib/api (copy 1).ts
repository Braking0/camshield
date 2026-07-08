import axios from "axios";

/**
 * Axios instance for the CamShield API.
 * In dev, Vite proxies /api to Django (see vite.config.ts), so no CORS setup
 * is required. Tokens live in localStorage; a 401 triggers one silent refresh
 * attempt, then a redirect to /login.
 */
export const api = axios.create({ baseURL: "/api" });

const ACCESS = "camshield_access";
const REFRESH = "camshield_refresh";

export const tokens = {
  get access() { return localStorage.getItem(ACCESS); },
  get refresh() { return localStorage.getItem(REFRESH); },
  set(access: string, refresh?: string) {
    localStorage.setItem(ACCESS, access);
    if (refresh) localStorage.setItem(REFRESH, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
  },
};

api.interceptors.request.use((config) => {
  const t = tokens.access;
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retried && tokens.refresh) {
      original._retried = true;
      try {
        refreshing ??= axios
          .post("/api/auth/refresh", { refresh: tokens.refresh })
          .then((r) => {
            tokens.set(r.data.access);
            return r.data.access as string;
          })
          .finally(() => { refreshing = null; });
        const access = await refreshing;
        original.headers.Authorization = `Bearer ${access}`;
        return api(original);
      } catch {
        tokens.clear();
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);
