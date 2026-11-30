import { Platform } from 'react-native';

// URL base de la API. Se configura con EXPO_PUBLIC_API_URL (ver README).
// Defaults: el emulador de Android ve la máquina host en 10.0.2.2; el simulador de iOS usa localhost.
export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000');

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setAuthToken = (value: string | null): void => {
  token = value;
};
export const setUnauthorizedHandler = (fn: (() => void) | null): void => {
  onUnauthorized = fn;
};
export const authHeaders = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

export const messageOf = (e: unknown): string => (e instanceof Error ? e.message : 'Error inesperado');

interface Options {
  method?: string;
  body?: unknown;
  form?: FormData;
}

/** Cliente fetch mínimo: agrega el JWT, parsea JSON y convierte errores en ApiError. */
export async function api<T>(path: string, { method = 'GET', body, form }: Options = {}): Promise<T> {
  const headers: Record<string, string> = { ...authHeaders() };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(`No se pudo conectar con la API (${API_URL}). ¿Está levantada?`, 0);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // class-validator devuelve `message` como array; los errores de dominio, como string.
    const message = Array.isArray(data?.message) ? data.message.join('\n') : (data?.message ?? `Error ${res.status}`);
    if (res.status === 401 && token && !path.startsWith('/auth/login')) onUnauthorized?.(); // token vencido
    throw new ApiError(message, res.status, data?.code);
  }
  return data as T;
}
