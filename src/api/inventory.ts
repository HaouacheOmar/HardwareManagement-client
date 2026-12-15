import { downloadFile, get, post } from "./client";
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

export const affectationsApi = {
  list: (params?: ListParams) =>
    get<Paginated<Affectation>>("/inventory/affectations/", params),
  get: (id: number) => get<Affectation>(`/inventory/affectations/${id}/`),
  create: (payload: AffectationPayload) =>
    post<Affectation>("/inventory/affectations/", payload),
  /** L'API renvoie directement le bon en pièce jointe téléchargeable. */
  generateBonPdf: (id: number) =>
    downloadFile(
      `/inventory/affectations/${id}/bon-pdf/`,
      `bon-affectation-${id}.pdf`,
    ),
};

export const dotationsApi = {
  list: (params?: ListParams) =>
    get<Paginated<Dotation>>("/inventory/dotations/", params),
  get: (id: number) => get<Dotation>(`/inventory/dotations/${id}/`),
  create: (payload: DotationPayload) =>
    post<Dotation>("/inventory/dotations/", payload),
  generateBonPdf: (id: number) =>
    downloadFile(
      `/inventory/dotations/${id}/bon-pdf/`,
      `bon-dotation-${id}.pdf`,
    ),
};
