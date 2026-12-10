import { apiCache } from './cache';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

let activeCompanyIdForCache: string | null = null;

export function setActiveCompanyIdForCache(companyId: string | null) {
  if (activeCompanyIdForCache !== companyId) {
    activeCompanyIdForCache = companyId;
    apiCache.clear();
  }
}

export function clearApiCache() {
  apiCache.clear();
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.$?*|{}()[\]\\/+^]/g, '\\$&') + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function buildCacheKey(endpoint: string, sortedQuery: string): string {
  const companyScope = activeCompanyIdForCache || 'global';
  return `${companyScope}::${endpoint}${sortedQuery ? '?' + sortedQuery : ''}`;
}

interface RequestOptions extends RequestInit {
  data?: any;
  params?: Record<string, any>;
  responseType?: 'text' | 'json' | 'blob' | 'arraybuffer';
  skipCache?: boolean;
}

export const api = {
  async request(endpoint: string, options: RequestOptions = {}) {
    let url = `${API_BASE_URL}${endpoint}`;
    let sortedQuery = '';

    if (options.params) {
      const searchParams = new URLSearchParams();
      Object.entries(options.params)
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== '') {
            searchParams.append(key, String(value));
          }
        });
      sortedQuery = searchParams.toString();
      if (sortedQuery) {
        url += `${url.includes('?') ? '&' : '?'}${sortedQuery}`;
      }
    }

    const method = (options.method || 'GET').toUpperCase();
    const isGet = method === 'GET';
    const shouldCache = isGet && !options.skipCache && options.responseType !== 'blob';
    const cacheKey = buildCacheKey(endpoint, sortedQuery);

    if (shouldCache) {
      const cachedData = apiCache.get(cacheKey);
      if (cachedData) {
        return cachedData;
      }
      const activePromise = apiCache.getPromise(cacheKey);
      if (activePromise) {
        return activePromise;
      }
    }

    const headers: Record<string, string> = {
      // AUD-005: Non-simple custom header for CSRF defense across JSON & multipart mutations
      'X-Requested-With': 'XMLHttpRequest',
      ...(options.headers as Record<string, string>),
    };

    if (!isGet) {
      const xsrf = getCookie('XSRF-TOKEN');
      if (xsrf) {
        headers['X-XSRF-TOKEN'] = xsrf;
      }
    }

    if (!(options.data instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const config: RequestInit = {
      ...options,
      method,
      headers,
      credentials: 'include',
    };

    if (options.data) {
      if (options.data instanceof FormData) {
        config.body = options.data;
      } else {
        config.body = JSON.stringify(options.data);
      }
    }

    const makeRequest = async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      config.signal = controller.signal;

      let response: Response;
      try {
        response = await fetch(url, config);
      } catch (err: any) {
        clearTimeout(timeoutId);
        if (err?.name === 'AbortError') {
          throw { status: 0, message: 'Request timed out. Please check your connection and try again.' };
        }
        throw { status: 0, message: 'Network error. Please check your connection and try again.' };
      }
      clearTimeout(timeoutId);

      if (response.status === 401 && !endpoint.includes('/auth/')) {
        try {
          const refreshHeaders: Record<string, string> = {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          };
          const xsrf = getCookie('XSRF-TOKEN');
          if (xsrf) refreshHeaders['X-XSRF-TOKEN'] = xsrf;

          const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
            headers: refreshHeaders,
          });

          if (refreshResponse.ok) {
            const newXsrf = getCookie('XSRF-TOKEN');
            if (!isGet && newXsrf) {
              (config.headers as Record<string, string>)['X-XSRF-TOKEN'] = newXsrf;
            }
            response = await fetch(url, config);
          } else {
            apiCache.clear();
            window.location.href = '/login';
          }
        } catch {
          apiCache.clear();
          window.location.href = '/login';
        }
      }

      if (options.responseType === 'blob') {
        if (!response.ok) {
          let errData: any = {};
          try {
            const text = await response.text();
            errData = text ? JSON.parse(text) : {};
          } catch {}
          throw {
            status: response.status,
            message: typeof errData === 'string' ? errData : (errData?.message || errData?.error || 'An error occurred fetching blob'),
          };
        }
        return await response.blob();
      }

      const text = await response.text();
      let data: any;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = text;
      }

      if (!response.ok) {
        throw {
          status: response.status,
          message: typeof data === 'string' ? data : (data?.message || data?.error || 'An error occurred'),
        };
      }

      if (!isGet) {
        apiCache.invalidatePrefix(`${activeCompanyIdForCache || 'global'}::${endpoint.split('?')[0]}`);
      }

      if (shouldCache) {
        apiCache.set(cacheKey, data);
      }

      return data;
    };

    if (shouldCache) {
      const promise = makeRequest();
      apiCache.setPromise(cacheKey, promise);
      return promise;
    }

    return makeRequest();
  },

  get(endpoint: string, options?: RequestOptions) {
    return this.request(endpoint, { ...options, method: 'GET' });
  },

  post(endpoint: string, data?: any, options?: RequestOptions) {
    return this.request(endpoint, { ...options, method: 'POST', data });
  },

  put(endpoint: string, data?: any, options?: RequestOptions) {
    return this.request(endpoint, { ...options, method: 'PUT', data });
  },

  patch(endpoint: string, data?: any, options?: RequestOptions) {
    return this.request(endpoint, { ...options, method: 'PATCH', data });
  },

  delete(endpoint: string, options?: RequestOptions) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  },
};
