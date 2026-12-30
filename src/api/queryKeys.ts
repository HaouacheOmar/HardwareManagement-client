export const queryKeys = {
  auth: ["auth", "me"] as const,
  departements: (params?: Record<string, unknown>) =>
    ["organization", "departements", params ?? {}] as const,
  departement: (id: number) => ["organization", "departement", id] as const,
  employes: (params?: Record<string, unknown>) =>
    ["organization", "employes", params ?? {}] as const,
  employe: (id: number) => ["organization", "employe", id] as const,
  roles: (params?: Record<string, unknown>) =>
    ["organization", "roles", params ?? {}] as const,
  permissionsCatalogue: ["organization", "permissions"] as const,

  typesInvestissement: (params?: Record<string, unknown>) =>
    ["catalog", "types-investissement", params ?? {}] as const,
  typeInvestissement: (id: number) =>
    ["catalog", "type-investissement", id] as const,
  typesConsommable: (params?: Record<string, unknown>) =>
    ["catalog", "types-consommable", params ?? {}] as const,
  typeConsommable: (id: number) =>
    ["catalog", "type-consommable", id] as const,
  investissements: (params?: Record<string, unknown>) =>
    ["catalog", "investissements", params ?? {}] as const,
  investissement: (id: number) => ["catalog", "investissement", id] as const,
  consommables: (params?: Record<string, unknown>) =>
    ["catalog", "consommables", params ?? {}] as const,
  consommable: (id: number) => ["catalog", "consommable", id] as const,

  approvisionnements: (params?: Record<string, unknown>) =>
    ["inventory", "approvisionnements", params ?? {}] as const,
  affectations: (params?: Record<string, unknown>) =>
    ["inventory", "affectations", params ?? {}] as const,
  dotations: (params?: Record<string, unknown>) =>
    ["inventory", "dotations", params ?? {}] as const,

  installations: (params?: Record<string, unknown>) =>
    ["tracking", "installations", params ?? {}] as const,
  releves: (params?: Record<string, unknown>) =>
    ["tracking", "releves", params ?? {}] as const,
  retours: (params?: Record<string, unknown>) =>
    ["tracking", "retours", params ?? {}] as const,
  notifications: (params?: Record<string, unknown>) =>
    ["tracking", "notifications", params ?? {}] as const,
};
