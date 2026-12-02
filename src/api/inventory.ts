import { get, post } from "./client";
import type {
  Affectation,
  AffectationPayload,
  Approvisionnement,
  ApprovisionnementPayload,
  Dotation,
  DotationPayload,
  ListParams,
  Paginated,
} from "./types";

export const approvisionnementsApi = {
  list: (params?: ListParams) =>
    get<Paginated<Approvisionnement>>(
      "/inventory/approvisionnements/",
      params,
    ),
  get: (id: number) =>
    get<Approvisionnement>(`/inventory/approvisionnements/${id}/`),
  create: (payload: ApprovisionnementPayload) =>
    post<Approvisionnement>("/inventory/approvisionnements/", payload),
};

export interface BonPdfResponse {
  detail: string;
  tache_id: string;
}

export const affectationsApi = {
  list: (params?: ListParams) =>
    get<Paginated<Affectation>>("/inventory/affectations/", params),
  get: (id: number) => get<Affectation>(`/inventory/affectations/${id}/`),
  create: (payload: AffectationPayload) =>
    post<Affectation>("/inventory/affectations/", payload),
  /**
   * La génération du bon est asynchrone côté serveur (Celery) : l'API répond
   * 202 avec un identifiant de tâche, le PDF étant produit par le worker.
   */
  generateBonPdf: (id: number) =>
    get<BonPdfResponse>(`/inventory/affectations/${id}/bon-pdf/`),
};

export const dotationsApi = {
  list: (params?: ListParams) =>
    get<Paginated<Dotation>>("/inventory/dotations/", params),
  get: (id: number) => get<Dotation>(`/inventory/dotations/${id}/`),
  create: (payload: DotationPayload) =>
    post<Dotation>("/inventory/dotations/", payload),
  generateBonPdf: (id: number) =>
    get<BonPdfResponse>(`/inventory/dotations/${id}/bon-pdf/`),
};
