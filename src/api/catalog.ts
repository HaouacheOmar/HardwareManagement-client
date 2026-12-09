import { get, getList, patch, post, put } from "./client";
import type {
  Consommable,
  ConsommablePayload,
  Investissement,
  InvestissementPayload,
  ListParams,
  StatutConsommable,
  StatutInvestissement,
  TypeConsommable,
  TypeConsommablePayload,
  TypeInvestissement,
  TypeInvestissementDetail,
  TypeInvestissementPayload,
} from "./types";

export const typesInvestissementApi = {
  list: (params?: ListParams) =>
    getList<TypeInvestissement>("/catalog/types-investissement/", params),
  get: (id: number) =>
    get<TypeInvestissementDetail>(`/catalog/types-investissement/${id}/`),
  create: (payload: TypeInvestissementPayload) =>
    post<TypeInvestissement>("/catalog/types-investissement/", payload),
  update: (id: number, payload: TypeInvestissementPayload) =>
    put<TypeInvestissement>(
      `/catalog/types-investissement/${id}/`,
      payload,
    ),
  setCompatibilites: (id: number, typeConsommableIds: number[]) =>
    put<{ detail: string }>(
      `/catalog/types-investissement/${id}/compatibilites/`,
      { type_consommable_ids: typeConsommableIds },
    ),
};

export const typesConsommableApi = {
  list: (params?: ListParams) =>
    getList<TypeConsommable>("/catalog/types-consommable/", params),
  get: (id: number) =>
    get<TypeConsommable>(`/catalog/types-consommable/${id}/`),
  create: (payload: TypeConsommablePayload) =>
    post<TypeConsommable>("/catalog/types-consommable/", payload),
  update: (id: number, payload: TypeConsommablePayload) =>
    put<TypeConsommable>(`/catalog/types-consommable/${id}/`, payload),
};

export const investissementsApi = {
  list: (params?: ListParams) =>
    getList<Investissement>("/catalog/investissements/", params),
  get: (id: number) =>
    get<Investissement>(`/catalog/investissements/${id}/`),
  create: (payload: InvestissementPayload) =>
    post<Investissement>("/catalog/investissements/", payload),
  nextCode: (params: {
    type_investissement_id: number;
    date_acquisition?: string;
    quantite?: number;
  }) =>
    get<{ code_inventaire: string; codes?: string[] }>(
      "/catalog/investissements/next-code/",
      params,
    ),
  update: (id: number, payload: InvestissementPayload) =>
    put<Investissement>(`/catalog/investissements/${id}/`, payload),
  changeStatut: (
    id: number,
    statut: StatutInvestissement,
    observation?: string,
  ) =>
    post<Investissement>(`/catalog/investissements/${id}/statut/`, {
      statut,
      observation,
    }),
  patch: (id: number, payload: Partial<InvestissementPayload>) =>
    patch<Investissement>(`/catalog/investissements/${id}/`, payload),
};

export const consommablesApi = {
  list: (params?: ListParams) =>
    getList<Consommable>("/catalog/consommables/", params),
  get: (id: number) => get<Consommable>(`/catalog/consommables/${id}/`),
  create: (payload: ConsommablePayload) =>
    post<Consommable>("/catalog/consommables/", payload),
  update: (id: number, payload: ConsommablePayload) =>
    put<Consommable>(`/catalog/consommables/${id}/`, payload),
  changeStatut: (id: number, statut: StatutConsommable) =>
    post<Consommable>(`/catalog/consommables/${id}/statut/`, { statut }),
  patch: (id: number, payload: Partial<ConsommablePayload>) =>
    patch<Consommable>(`/catalog/consommables/${id}/`, payload),
};
