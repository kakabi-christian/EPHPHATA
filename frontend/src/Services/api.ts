import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

interface RequestConfigWithMeta extends InternalAxiosRequestConfig {
  metadata?: { startTime: number };
}

const TOKEN_KEY = 'eph_access_token';
const USER_KEY = 'eph_user';
const SESSION_EXPIRED_KEY = 'eph_session_expired_message';
export const SESSION_EXPIRED_EVENT = 'eph:session-expired';
export const TOKEN_EXPIRED_MESSAGE =
  'Votre token a expiré (session de 2 heures terminée). Veuillez vous reconnecter.';

let sessionExpiredLock = false;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: true,
});

export const STORAGE_URL: string =
  import.meta.env.VITE_STORAGE_URL || 'http://127.0.0.1:8000/storage';

export const getStorageUrl = (path?: string | null): string | undefined => {
  if (!path) return undefined;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${STORAGE_URL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
};

api.interceptors.request.use(
  (config: RequestConfigWithMeta) => {
    config.metadata = { startTime: performance.now() };

    const token = localStorage.getItem(TOKEN_KEY);
    const url = config.url ?? '';
    const isLoginRequest = url.endsWith('/login') || url.includes('/login?');

    if (token && !isLoginRequest) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (import.meta.env.DEV) {
      console.log(
        `🚀 [API] ${config.method?.toUpperCase()} ${config.baseURL ?? ''}${url}`
      );
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    const cfg = response.config as RequestConfigWithMeta;
    const duration = cfg.metadata ? Math.round(performance.now() - cfg.metadata.startTime) : 0;

    if (typeof response.data === 'string') {
      try {
        const cleaned = response.data.replace(/```json|```php|```/g, '').trim();
        response.data = JSON.parse(cleaned);
      } catch {
        if (import.meta.env.DEV) {
          console.warn('⚠️ [API] Réponse texte non-JSON reçue :', response.data);
        }
      }
    }

    if (import.meta.env.DEV) {
      console.log(`✅ [API] ${response.status} ${cfg.url ?? ''} (${duration}ms)`);
    }

    return response;
  },
  (error: AxiosError) => {
    const url = error.config?.url ?? '';
    const isAuthAttempt =
      url.endsWith('/login') ||
      url.includes('/login?') ||
      url.endsWith('/logout') ||
      url.includes('/logout?');

    if (error.response?.status === 401 && !isAuthAttempt) {
      const hadToken = Boolean(localStorage.getItem(TOKEN_KEY));
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);

      if (hadToken && !sessionExpiredLock) {
        sessionExpiredLock = true;
        sessionStorage.setItem(SESSION_EXPIRED_KEY, TOKEN_EXPIRED_MESSAGE);
        window.dispatchEvent(
          new CustomEvent(SESSION_EXPIRED_EVENT, {
            detail: { message: TOKEN_EXPIRED_MESSAGE },
          })
        );

        window.setTimeout(() => {
          sessionExpiredLock = false;
        }, 3000);
      }
    }

    if (import.meta.env.DEV) {
      console.error('❌ [API ERROR]', {
        url: error.config?.url,
        status: error.response?.status,
        data: error.response?.data,
      });
    }

    return Promise.reject(error);
  }
);

export { TOKEN_KEY, USER_KEY, SESSION_EXPIRED_KEY };
export default api;