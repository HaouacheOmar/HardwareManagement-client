import { get, post } from "./client";
import type {
  DiagnosticPayload,
  InstallationConsommable,
  InstallationPayload,
  ListParams,
  Paginated,
  ReleveCompteur,
  RelevePayload,
  RetourConsommable,
  RetourPayload,
  RetraitPayload,
} from "./types";

export const installationsApi = {
  list: (params?: ListParams) =>
    get<Paginated<InstallationConsommable>>("/tracking/installations/", params),
  get: (id: number) =>
    get<InstallationConsommable>(`/tracking/installations/${id}/`),
  create: (payload: InstallationPayload) =>
    post<InstallationConsommable>("/tracking/installations/", payload),
  retirer: (id: number, payload: RetraitPayload) =>
    post<InstallationConsommable>(
      `/tracking/installations/${id}/retirer/`,
      payload,
    ),
};

export const relevesApi = {
  list: (params?: ListParams) =>
    get<Paginated<ReleveCompteur>>("/tracking/releves-compteur/", params),
  get: (id: number) =>
    get<ReleveCompteur>(`/tracking/releves-compteur/${id}/`),
  create: (payload: RelevePayload) =>
    post<ReleveCompteur>("/tracking/releves-compteur/", payload),
};

export const retoursApi = {
  list: (params?: ListParams) =>
    get<Paginated<RetourConsommable>>("/tracking/retours/", params),
  get: (id: number) =>
    get<RetourConsommable>(`/tracking/retours/${id}/`),
  create: (payload: RetourPayload) =>
    post<RetourConsommable>("/tracking/retours/", payload),
  diagnostiquer: (id: number, payload: DiagnosticPayload) =>
    post<RetourConsommable>(
      `/tracking/retours/${id}/diagnostiquer/`,
      payload,
    ),
};
