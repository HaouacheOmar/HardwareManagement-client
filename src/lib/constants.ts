import type {
  EmployeProfile,
  Role,
  StatutConsommable,
  StatutInvestissement,
  VerdictDiagnostic,
} from "@/api/types";

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN_IT: "Administrateur IT",
  GESTIONNAIRE_STOCK: "Gestionnaire de stock",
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

export const ROLE_TONES: Record<Role, BadgeTone> = {
  ADMIN_IT: "primary",
  GESTIONNAIRE_STOCK: "violet",
  EMPLOYE: "neutral",
};

export function isItDepartment(user: EmployeProfile | null | undefined): boolean {
  return Boolean(user?.departement?.est_service_it);
}

export function isAdminIt(user: EmployeProfile | null | undefined): boolean {
  return user?.role === "ADMIN_IT" && isItDepartment(user);
}

export function canManageCatalog(
  user: EmployeProfile | null | undefined,
): boolean {
  return user?.role === "ADMIN_IT" || user?.role === "GESTIONNAIRE_STOCK";
}

/**
 * Opérations de stock : réservées à l'administrateur IT et au gestionnaire de
 * stock du service informatique, sur l'ensemble du parc.
 */
export function canManageStock(
  user: EmployeProfile | null | undefined,
): boolean {
  return (
    (user?.role === "ADMIN_IT" || user?.role === "GESTIONNAIRE_STOCK") &&
    isItDepartment(user)
  );
}

export function canReportReturn(
  user: EmployeProfile | null | undefined,
): boolean {
  return Boolean(user?.est_actif && user?.departement);
}

/**
 * Le gestionnaire de stock IT agit sur tout le parc ; un employé ne peut agir
 * que sur les actifs (équipements, consommables) de son propre département.
 */
export function canManageDepartmentAssets(
  user: EmployeProfile | null | undefined,
): boolean {
  return (
    canManageStock(user) || (canReportReturn(user) && !isItDepartment(user))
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
