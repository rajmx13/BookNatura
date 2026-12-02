const isElectronOrFile =
  typeof window !== 'undefined' &&
  (window.location.protocol === 'file:' ||
    !window.location.host ||
    !!(window as any).electronAPI?.isElectron);

const envApiUrl = (import.meta as any).env?.VITE_API_URL
  ? String((import.meta as any).env.VITE_API_URL).replace(/\/+$/, '')
  : '';

export const SERVER_BASE = isElectronOrFile ? 'http://127.0.0.1:8000' : envApiUrl;
export const API_BASE = `${SERVER_BASE}/api`;

export function getMediaUrl(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${SERVER_BASE}${cleanPath}`;
}

export function getApiUrl(endpoint: string): string {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE}${cleanEndpoint}`;
}

export async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(getApiUrl(endpoint), options);
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API Error ${res.status}: ${errText}`);
  }
  return res.json();
}

export const api = {
  getStatistics: () => fetchJson<any>('/statistics'),
  getProducts: (params: Record<string, any>) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        q.append(k, String(v));
      }
    });
    return fetchJson<any>(`/products?${q.toString()}`);
  },
  getProductById: (id: number) => fetchJson<any>(`/products/${id}`),
  getProductByCode: (code: string) => fetchJson<any>(`/products/code/${code}`),
  getCategories: () => fetchJson<any[]>('/categories'),
  getBrands: () => fetchJson<any[]>('/brands'),
  getLines: () => fetchJson<any[]>('/lines'),
  getCatalogs: () => fetchJson<any[]>('/catalogs'),
  getCycles: () => fetchJson<any[]>('/cycles'),
  getCrawlerStatus: () => fetchJson<any>('/crawler/status'),
  checkNewCycle: () => fetchJson<any>('/crawler/check-new-cycle'),
  getSchedulerStatus: () => fetchJson<any>('/crawler/scheduler'),
  toggleScheduler: (enabled?: boolean, auto_crawl?: boolean) => {
    const q = new URLSearchParams();
    if (enabled !== undefined) q.append('enabled', String(enabled));
    if (auto_crawl !== undefined) q.append('auto_crawl', String(auto_crawl));
    return fetchJson<any>(`/crawler/scheduler/toggle?${q.toString()}`, { method: 'POST' });
  },
  getImagesStatus: () => fetchJson<any>('/crawler/images-status'),
  startImageDownload: () => fetchJson<any>('/crawler/download-images', { method: 'POST' }),
  getCrawlerSessions: () => fetchJson<any[]>('/crawler/sessions'),
  getCrawlerErrors: () => fetchJson<any[]>('/crawler/errors'),
  startCrawler: () => fetchJson<any>('/crawler/start', { method: 'POST' }),
  testCrawler: () => fetchJson<any>('/crawler/test', { method: 'POST' }),
  stopCrawler: () => fetchJson<any>('/crawler/stop', { method: 'POST' }),
  resumeCrawler: () => fetchJson<any>('/crawler/resume', { method: 'POST' }),
  retryErrors: () => fetchJson<any>('/crawler/retry-errors', { method: 'POST' }),
  backupDb: () => fetchJson<any>('/database/backup', { method: 'POST' }),
  shutdownSystem: () => fetchJson<any>('/system/shutdown', { method: 'POST' }),
};
