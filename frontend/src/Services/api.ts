import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

interface RequestConfigWithMeta extends InternalAxiosRequestConfig {
  metadata?: { startTime: number };
}

const TOKEN_KEY = 'eph_access_token';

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
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (import.meta.env.DEV) {
      console.log(
        `🚀 [API] ${config.method?.toUpperCase()} ${config.baseURL ?? ''}${config.url ?? ''}`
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
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('eph_user');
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

export { TOKEN_KEY };
export default api;