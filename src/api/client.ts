import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import type { Paginated } from "./types";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null;
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const method = (config.method ?? "get").toUpperCase();
  if (!SAFE_METHODS.has(method)) {
    const csrfToken = readCookie("csrftoken");
    if (csrfToken) {
      config.headers.set("X-CSRFToken", csrfToken);
    }
  }
  return config;
});

const AUTH_PATHS = ["/auth/login/", "/auth/refresh/", "/auth/logout/"];

let refreshPromise: Promise<void> | null = null;

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;
    const status = error.response?.status;
    const url = original?.url ?? "";

    const shouldRefresh =
      status === 401 &&
      original !== undefined &&
      !original._retry &&
      !AUTH_PATHS.some((path) => url.includes(path));

    if (shouldRefresh) {
      original._retry = true;
      try {
        refreshPromise ??= apiClient
          .post("/auth/refresh/")
          .then(() => undefined)
          .finally(() => {
            refreshPromise = null;
          });
        await refreshPromise;
        return apiClient(original);
      } catch {
        window.dispatchEvent(new Event("auth:expired"));
      }
    }

    return Promise.reject(error);
  },
);

export async function get<T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<T> {
  const response = await apiClient.get<T>(url, { params });
  return response.data;
}

export async function post<T>(url: string, payload?: unknown): Promise<T> {
  const response = await apiClient.post<T>(url, payload);
  return response.data;
}

/**
 * Certaines listes de l'API (catalogue) renvoient un tableau brut tandis que
 * d'autres renvoient l'enveloppe paginée standard. On normalise ici pour que
 * les écrans consomment toujours la même forme.
 */
export async function getList<T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<Paginated<T>> {
  const response = await apiClient.get<Paginated<T> | T[]>(url, { params });
  const data = response.data;
  if (Array.isArray(data)) {
    return {
      count: data.length,
      page: 1,
      page_size: data.length || 20,
      num_pages: 1,
      next: null,
      previous: null,
      results: data,
    };
  }
  return data;
}

export async function put<T>(url: string, payload: unknown): Promise<T> {
  const response = await apiClient.put<T>(url, payload);
  return response.data;
}

export async function patch<T>(url: string, payload: unknown): Promise<T> {
  const response = await apiClient.patch<T>(url, payload);
  return response.data;
}

export async function remove<T = void>(url: string): Promise<T> {
  const response = await apiClient.delete<T>(url);
  return response.data;
}

function flattenErrors(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(flattenErrors);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(
      flattenErrors,
    );
  }
  return [];
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data === "string" && data.trim()) {
      return data;
    }

    if (data && typeof data === "object") {
      const detail = (data as Record<string, unknown>).detail;
      if (typeof detail === "string" && detail.trim()) {
        return detail;
      }
      const flattened = flattenErrors(data);
      if (flattened.length > 0) {
        return flattened.join(" ");
      }
    }

    if (error.code === "ERR_NETWORK") {
      return "Impossible de joindre le serveur. Vérifiez que l'API Django est démarrée.";
    }

    return error.message || "Une erreur inattendue est survenue.";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Une erreur inattendue est survenue.";
}

export function getFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error)) return {};
  const data = error.response?.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};

  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (key === "detail" || key === "code") continue;
    const messages = flattenErrors(value);
    if (messages.length > 0) {
      result[key] = messages.join(" ");
    }
  }
  return result;
}

export function isNotFound(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

export function isForbidden(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403;
}
