import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import type { Paginated } from "./types";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

const apiClient = axios.create({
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

function filenameFromDisposition(header: unknown): string | null {
  if (typeof header !== "string") return null;
  const match = header.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/** Télécharge un fichier binaire renvoyé par l'API (bon PDF, export…). */
export async function downloadFile(
  url: string,
  fallbackFilename: string,
): Promise<void> {
  const response = await apiClient.get<Blob>(url, { responseType: "blob" });
  const filename =
    filenameFromDisposition(response.headers["content-disposition"]) ??
    fallbackFilename;
  const blobUrl = URL.createObjectURL(response.data);
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(blobUrl);
}

export async function post<T>(url: string, payload?: unknown): Promise<T> {
  const response = await apiClient.post<T>(url, payload);
  return response.data;
}

/** Lit une page de liste ; toutes les listes de l'API ont cette même forme. */
export function getList<T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<Paginated<T>> {
  return get<Paginated<T>>(url, params);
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

/**
 * Libellé métier déduit de l'URL et de la méthode HTTP.
 *
 * Les messages techniques du backend ne sont jamais affichés : l'utilisateur
 * voit uniquement une formulation générique de type « Ajout impossible ».
 */
function actionLabel(method: string, url: string): string {
  const path = url.toLowerCase();
  if (path.includes("bon-pdf")) return "Génération";
  if (path.includes("tester-snmp") || path.includes("lire-snmp")) {
    return "Test SNMP";
  }
  if (path.includes("diagnostiquer")) return "Diagnostic";
  if (path.includes("retirer")) return "Retrait";
  if (path.includes("reset-password")) return "Réinitialisation du mot de passe";
  if (path.includes("toggle-active")) return "Changement d'état";
  if (path.includes("statut")) return "Changement de statut";
  if (path.includes("auth/login")) return "Connexion";
  if (path.includes("auth/refresh")) return "Rafraîchissement de la session";
  if (path.includes("auth/logout")) return "Déconnexion";
  if (path.includes("change-password")) return "Modification du mot de passe";

  switch (method) {
    case "POST":
      return "Ajout";
    case "PUT":
    case "PATCH":
      return "Modification";
    case "DELETE":
      return "Suppression";
    default:
      return "Chargement";
  }
}

/**
 * Règles métier dont l'explication du serveur est écrite pour l'utilisateur :
 * elle contient un chiffre ou une consigne que le client ne connaît pas.
 */
const CODES_EXPLIQUES = new Set([
  "compteur_incoherent",
  "consommable_deja_installe",
  "retour_en_attente",
  "quantite_retour_depassee",
  "verdict_requis",
]);

function genericMessage(error: AxiosError): string {
  const data = error.response?.data as { code?: string; detail?: string } | undefined;
  if (data?.code && data.detail && CODES_EXPLIQUES.has(data.code)) {
    return data.detail;
  }

  const method = (error.config?.method ?? "get").toUpperCase();
  const url = error.config?.url ?? "";
  const status = error.response?.status;
  const action = actionLabel(method, url);

  if (error.code === "ERR_NETWORK") {
    return "Serveur injoignable. Vérifiez votre connexion.";
  }

  if (status === 401) {
    return url.includes("auth/login")
      ? "Identifiants incorrects."
      : "Session expirée. Reconnectez-vous.";
  }
  if (status === 403) return `${action} non autorisé.`;
  if (status === 404) return "Élément introuvable.";
  if (status === 409) return `${action} impossible : conflit avec les données.`;
  if (status === 429) return "Trop de demandes. Patientez une minute.";
  if (status === 503) {
    return "Le serveur est occupé. Réessayez dans quelques secondes.";
  }
  if (status && status >= 500) return "Erreur serveur. Réessayez plus tard.";

  return `${action} impossible.`;
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return genericMessage(error);
  }

  return "Une erreur inattendue est survenue.";
}

function genericFieldMessage(messages: string[]): string {
  const text = messages.join(" ").toLowerCase();
  if (
    text.includes("obligatoire") ||
    text.includes("required") ||
    text.includes("may not be null") ||
    text.includes("may not be blank")
  ) {
    return "Champ obligatoire.";
  }
  if (text.includes("ne peut pas diminuer")) {
    return "Le compteur ne peut pas diminuer. Seul l'administrateur IT peut le corriger.";
  }
  const maximum = text.match(/(\d+) éléments au maximum/);
  if (maximum) return `${maximum[1]} éléments au maximum par enregistrement.`;
  if (
    text.includes("déjà") ||
    text.includes("unique") ||
    text.includes("exists")
  ) {
    return "Cette valeur est déjà utilisée.";
  }
  return "Valeur invalide.";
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
      result[key] = genericFieldMessage(messages);
    }
  }
  return result;
}
