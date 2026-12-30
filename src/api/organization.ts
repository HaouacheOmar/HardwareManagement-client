import { get, post, put, remove } from "./client";
import type {
  Departement,
  DepartementPayload,
  Employe,
  EmployePayload,
  EmployeProfile,
  ListParams,
  LoginPayload,
  Paginated,
  RoleMetier,
  RoleMetierPayload,
  RolePermissionCatalogue,
} from "./types";

export const authApi = {
  login: (payload: LoginPayload) =>
    post<EmployeProfile>("/auth/login/", payload),
  logout: () => post<{ detail: string }>("/auth/logout/"),
  me: () => get<EmployeProfile>("/auth/me/"),
  changePassword: (payload: {
    ancien_mot_de_passe: string;
    nouveau_mot_de_passe: string;
    confirmation: string;
  }) => post<{ detail: string }>("/auth/change-password/", payload),
};

export const departementsApi = {
  list: (params?: ListParams) =>
    get<Paginated<Departement>>("/organization/departements/", params),
  get: (id: number) =>
    get<Departement>(`/organization/departements/${id}/`),
  create: (payload: DepartementPayload) =>
    post<Departement>("/organization/departements/", payload),
  update: (id: number, payload: DepartementPayload) =>
    put<Departement>(`/organization/departements/${id}/`, payload),
};

export const employesApi = {
  list: (params?: ListParams) =>
    get<Paginated<Employe>>("/organization/employes/", params),
  get: (id: number) => get<Employe>(`/organization/employes/${id}/`),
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
    get<Paginated<RoleMetier>>("/organization/roles/", params),
  get: (id: number) => get<RoleMetier>(`/organization/roles/${id}/`),
  create: (payload: RoleMetierPayload) =>
    post<RoleMetier>("/organization/roles/", payload),
  update: (id: number, payload: RoleMetierPayload) =>
    put<RoleMetier>(`/organization/roles/${id}/`, payload),
  remove: (id: number) => remove<void>(`/organization/roles/${id}/`),
  catalogue: () =>
    get<RolePermissionCatalogue>("/organization/permissions/"),
};
