import { downloadFile, getList, post } from "./client";
import type {
  Affectation,
  AffectationPayload,
  Approvisionnement,
  ApprovisionnementPayload,
  Dotation,
  DotationPayload,
  ListParams,
} from "./types";

export const approvisionnementsApi = {
  list: (params?: ListParams) =>
    getList<Approvisionnement>(
      "/inventory/approvisionnements/",
      params,
    ),
  create: (payload: ApprovisionnementPayload) =>
    post<Approvisionnement>("/inventory/approvisionnements/", payload),
};

export const affectationsApi = {
  list: (params?: ListParams) =>
    getList<Affectation>("/inventory/affectations/", params),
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
    getList<Dotation>("/inventory/dotations/", params),
  create: (payload: DotationPayload) =>
    post<Dotation>("/inventory/dotations/", payload),
  generateBonPdf: (id: number) =>
    downloadFile(
      `/inventory/dotations/${id}/bon-pdf/`,
      `bon-dotation-${id}.pdf`,
    ),
};
