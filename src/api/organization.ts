import { get, getList, patch, post, put, remove } from "./client";
import type {
  Departement,
  DepartementPayload,
  Employe,
  EmployePayload,
  EmployeProfile,
  ListParams,
  LoginPayload,
  RoleMetier,
  RoleMetierPayload,
  RolePermissionCatalogue,
} from "./types";

export const authApi = {
  login: (payload: LoginPayload) =>
    post<EmployeProfile>("/auth/login/", payload),
  logout: () => post<{ detail: string }>("/auth/logout/"),
  me: () => get<EmployeProfile>("/auth/me/"),
  updateProfile: (payload: { nom: string; prenom: string; telephone: string }) =>
    patch<EmployeProfile>("/auth/me/", payload),
  changePassword: (payload: {
    ancien_mot_de_passe: string;
    nouveau_mot_de_passe: string;
    confirmation: string;
  }) => post<{ detail: string }>("/auth/change-password/", payload),
};

export const departementsApi = {
  list: (params?: ListParams) =>
    getList<Departement>("/organization/departements/", params),
  create: (payload: DepartementPayload) =>
    post<Departement>("/organization/departements/", payload),
  update: (id: number, payload: DepartementPayload) =>
    put<Departement>(`/organization/departements/${id}/`, payload),
};

export const employesApi = {
  list: (params?: ListParams) =>
    getList<Employe>("/organization/employes/", params),
  create: (payload: EmployePayload) =>
    post<Employe>("/organization/employes/", payload),
  update: (id: number, payload: EmployePayload) =>
    put<Employe>(`/organization/employes/${id}/`, payload),
  toggleActive: (id: number, estActif: boolean) =>
    post<Employe>(`/organization/employes/${id}/toggle-active/`, {
      est_actif: estActif,
    }),
  resetPassword: (
    id: number,
    payload: { nouveau_mot_de_passe: string; confirmation: string },
  ) =>
    post<{ detail: string }>(
      `/organization/employes/${id}/reset-password/`,
      payload,
    ),
};

export const rolesApi = {
  list: (params?: ListParams) =>
    getList<RoleMetier>("/organization/roles/", params),
  create: (payload: RoleMetierPayload) =>
    post<RoleMetier>("/organization/roles/", payload),
  update: (id: number, payload: RoleMetierPayload) =>
    put<RoleMetier>(`/organization/roles/${id}/`, payload),
  remove: (id: number) => remove<void>(`/organization/roles/${id}/`),
  catalogue: () =>
    get<RolePermissionCatalogue>("/organization/permissions/"),
};
