import type {
  EmployeProfile,
  PermissionCode,
  Role,
  StatutConsommable,
  StatutInvestissement,
  VerdictDiagnostic,
} from "@/api/types";

export const ROLE_LABELS: Record<string, string> = {
  ADMIN_IT: "Administrateur IT",
  OPERATEUR_IT: "Opérateur IT",
  EMPLOYE: "Employé",
};

export const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({
  value: value as Role,
  label,
}));

export const CATEGORIE_INVESTISSEMENT_LABELS: Record<string, string> = {
  PC: "PC",
  ECRAN: "Écran",
  SWITCH: "Switch",
  IMPRIMANTE: "Imprimante",
  ONDULEUR: "Onduleur",
  AUTRE: "Autre",
};

export const UNITE_COMPTEUR_LABELS: Record<string, string> = {
  AUCUN: "Aucun",
  PAGES: "Pages",
  HEURES: "Heures",
};

export const CATEGORIE_CONSOMMABLE_LABELS: Record<string, string> = {
  TONER: "Toner",
  PAPIER: "Papier",
  CARTOUCHE: "Cartouche",
  CABLE: "Câble",
  BATTERIE: "Batterie",
  AUTRE: "Autre",
};

export const UNITE_MESURE_LABELS: Record<string, string> = {
  UNITE: "Unité",
  RAMETTE: "Ramette",
  BOITE: "Boîte",
  METRE: "Mètre",
};

export const UNITE_USAGE_LABELS: Record<string, string> = {
  AUCUN: "Aucun",
  PAGES: "Pages",
  HEURES: "Heures",
  CYCLES: "Cycles",
};

export const STATUT_INVESTISSEMENT_LABELS: Record<StatutInvestissement, string> = {
  EN_STOCK: "En stock",
  AFFECTE: "Affecté",
  EN_PANNE: "En panne",
  REFORME: "Réformé",
};

export const STATUT_CONSOMMABLE_LABELS: Record<StatutConsommable, string> = {
  EN_STOCK: "En stock",
  DOTE: "Doté",
  INSTALLE: "Installé",
  RETOURNE: "Retourné",
  CONSOMME: "Consommé",
};

export const MOUVEMENT_LABELS: Record<string, string> = {
  STOCKAGE_INITIAL: "Stockage initial",
  RESTOCKAGE: "Restockage",
};

export const VERDICT_LABELS: Record<VerdictDiagnostic, string> = {
  DEFAUT_CONSOMMABLE: "Défaut du consommable",
  ANOMALIE_DEPT: "Anomalie du département",
  USURE_NORMALE: "Usure normale",
  ERREUR_DOTATION: "Erreur de dotation",
};

export const VERDICT_OPTIONS = Object.entries(VERDICT_LABELS).map(
  ([value, label]) => ({ value: value as VerdictDiagnostic, label }),
);

export type BadgeTone =
  | "neutral"
  | "primary"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "violet";

export const STATUT_INVESTISSEMENT_TONES: Record<StatutInvestissement, BadgeTone> =
  {
    EN_STOCK: "neutral",
    AFFECTE: "primary",
    EN_PANNE: "warning",
    REFORME: "danger",
  };

export const STATUT_CONSOMMABLE_TONES: Record<StatutConsommable, BadgeTone> = {
  EN_STOCK: "neutral",
  DOTE: "violet",
  INSTALLE: "success",
  RETOURNE: "warning",
  CONSOMME: "danger",
};

export const VERDICT_TONES: Record<VerdictDiagnostic, BadgeTone> = {
  DEFAUT_CONSOMMABLE: "danger",
  ANOMALIE_DEPT: "warning",
  USURE_NORMALE: "success",
  ERREUR_DOTATION: "info",
};

export const ROLE_TONES: Record<string, BadgeTone> = {
  ADMIN_IT: "primary",
  OPERATEUR_IT: "violet",
  EMPLOYE: "neutral",
};

export function getRoleLabel(role: string, libelle?: string | null): string {
  return libelle || ROLE_LABELS[role] || role;
}

export function getRoleLabelForUser(
  user: Pick<EmployeProfile, "role" | "role_libelle"> | null | undefined,
): string {
  if (!user) return "";
  return getRoleLabel(user.role, user.role_libelle);
}

export function getRoleTone(role: string): BadgeTone {
  return ROLE_TONES[role] ?? "info";
}

export function isItDepartment(user: EmployeProfile | null | undefined): boolean {
  return Boolean(user?.departement?.est_service_it);
}

export function isAdminIt(user: EmployeProfile | null | undefined): boolean {
  return user?.role === "ADMIN_IT" && isItDepartment(user);
}

/**
 * Vérifie un privilège effectif du profil. Les privilèges métier sont
 * accordés aux comptes actifs du service informatique (miroir du backend).
 */
export function hasPermission(
  user: EmployeProfile | null | undefined,
  permission: PermissionCode | string,
  options: { requireIt?: boolean } = {},
): boolean {
  if (!user?.est_actif) return false;
  const requireIt = options.requireIt ?? true;
  if (requireIt && !isItDepartment(user)) return false;
  return (user.permissions ?? []).includes(permission);
}

/** Gestion des rôles : strictement réservée à ADMIN_IT (miroir du backend). */
export function canManageRoles(
  user: EmployeProfile | null | undefined,
): boolean {
  return isAdminIt(user);
}

export function canManageOrganisation(
  user: EmployeProfile | null | undefined,
): boolean {
  return hasPermission(user, "gerer_organisation");
}

export function canManageEmployes(
  user: EmployeProfile | null | undefined,
): boolean {
  return hasPermission(user, "gerer_employes");
}

export function canManageCatalog(
  user: EmployeProfile | null | undefined,
): boolean {
  return hasPermission(user, "gerer_catalogue");
}

/** Opérations de stock autorisées aux comptes IT privilégiés. */
export function canManageStock(
  user: EmployeProfile | null | undefined,
): boolean {
  return hasPermission(user, "gerer_stock");
}

/** Le retrait relève du stock ou du suivi (miroir du backend). */
export function canRetireConsommable(
  user: EmployeProfile | null | undefined,
): boolean {
  return hasPermission(user, "gerer_stock") || hasPermission(user, "gerer_suivi");
}

export function canManageSuivi(
  user: EmployeProfile | null | undefined,
): boolean {
  return hasPermission(user, "gerer_suivi");
}

/**
 * Alertes d'incohérence SNMP : strictement réservées à ADMIN_IT et à
 * l'Opérateur IT actifs du service informatique disposant du privilège.
 */
export function isSnmpMismatchHandler(
  user: EmployeProfile | null | undefined,
): boolean {
  return (
    hasPermission(user, "corriger_equipement_snmp") &&
    (user?.role === "ADMIN_IT" || user?.role === "OPERATEUR_IT")
  );
}

export function canCorrectSnmp(
  user: EmployeProfile | null | undefined,
): boolean {
  return isSnmpMismatchHandler(user);
}

export function canReportReturn(
  user: EmployeProfile | null | undefined,
): boolean {
  return Boolean(user?.est_actif && user?.departement);
}

/**
 * Les comptes IT privilégiés agissent sur tout le parc ; un employé ne peut
 * agir que sur les actifs (équipements, consommables) de son département.
 */
export function canManageDepartmentAssets(
  user: EmployeProfile | null | undefined,
): boolean {
  return (
    canManageStock(user) ||
    canManageSuivi(user) ||
    (canReportReturn(user) && !isItDepartment(user))
  );
}

export const INVESTISSEMENT_TRANSITIONS: Record<
  StatutInvestissement,
  StatutInvestissement[]
> = {
  EN_STOCK: ["AFFECTE", "EN_PANNE", "REFORME"],
  AFFECTE: ["EN_STOCK", "EN_PANNE", "REFORME"],
  EN_PANNE: ["EN_STOCK", "AFFECTE", "REFORME"],
  REFORME: [],
};

export const CONSOMMABLE_TRANSITIONS: Record<
  StatutConsommable,
  StatutConsommable[]
> = {
  EN_STOCK: ["DOTE", "INSTALLE"],
  DOTE: ["INSTALLE", "RETOURNE", "EN_STOCK"],
  INSTALLE: ["RETOURNE", "CONSOMME"],
  RETOURNE: ["CONSOMME", "EN_STOCK"],
  CONSOMME: [],
};
