const rawBase = (import.meta.env.VITE_API_BASE_URL || '').trim();

export const API_BASE_URL = rawBase ? rawBase.replace(/\/+$/, '') : '';

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

export async function fetchJsonStrict<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.toLowerCase().includes('application/json');

  if (!res.ok) {
    if (isJson) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error || `Server je vratio grešku (${res.status}).`);
    }
    throw new Error(`Backend server nije dostupan (HTTP ${res.status}).`);
  }

  if (!isJson) {
    throw new Error('Server je vratio HTML stranicu umjesto JSON podataka.');
  }

  return (await res.json()) as T;
}

