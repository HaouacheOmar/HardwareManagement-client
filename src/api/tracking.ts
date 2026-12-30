import { get, post } from "./client";
import type {
  ChangerAdresseIpSnmpPayload,
  CorrigerFicheSnmpPayload,
  DiagnosticPayload,
  InstallationConsommable,
  InstallationEquipementPayload,
  InstallationPayload,
  Investissement,
  LectureSNMP,
  ListParams,
  NotificationAlerte,
  Paginated,
  ReleveCompteur,
  RelevePayload,
  ResultatTestSNMP,
  RetourConsommable,
  RetourPayload,
  RetraitPayload,
  TesterConnexionSNMPPayload,
} from "./types";

export const installationsApi = {
  list: (params?: ListParams) =>
    get<Paginated<InstallationConsommable>>("/tracking/installations/", params),
  get: (id: number) =>
    get<InstallationConsommable>(`/tracking/installations/${id}/`),
  create: (payload: InstallationPayload) =>
    post<InstallationConsommable>("/tracking/installations/", payload),
  installerEquipement: (payload: InstallationEquipementPayload) =>
    post<Investissement>("/tracking/installations/equipement/", payload),
  testerSnmpEquipement: (payload: TesterConnexionSNMPPayload) =>
    post<ResultatTestSNMP>(
      "/tracking/installations/equipement/tester-snmp/",
      payload,
    ),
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
  lireSnmp: (investissementId: number) =>
    post<LectureSNMP>("/tracking/releves-compteur/lire-snmp/", {
      investissement_id: investissementId,
    }),
  derniereLecture: (investissementId: number) =>
    get<{ lecture: LectureSNMP | null }>(
      "/tracking/releves-compteur/derniere-lecture/",
      { investissement_id: investissementId },
    ),
};

export const notificationsApi = {
  list: (params?: ListParams) =>
    get<Paginated<NotificationAlerte>>("/tracking/notifications/", params),
  markRead: (id: number) =>
    post<NotificationAlerte>(`/tracking/notifications/${id}/lire/`),
  markAllRead: () =>
    post<{ detail: string }>("/tracking/notifications/tout-lire/"),
};

export const snmpCorrectionsApi = {
  corrigerFiche: (id: number, payload: CorrigerFicheSnmpPayload = {}) =>
    post<Investissement>(`/tracking/equipements/${id}/corriger-fiche/`, payload),
  changerAdresseIp: (id: number, payload: ChangerAdresseIpSnmpPayload) =>
    post<Investissement>(`/tracking/equipements/${id}/changer-adresse-ip/`, payload),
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
