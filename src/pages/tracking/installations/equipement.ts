import type {
  InstallationEquipementPayload,
  Investissement,
  ResultatTestSNMP,
} from "@/api/types";
import { CATEGORIE_INVESTISSEMENT_LABELS } from "@/lib/constants";

const FORMULAIRE_VIDE: InstallationEquipementPayload = {
  investissement_id: 0,
  adresse_ip: "",
  snmp_actif: false,
  snmp_port: 161,
  snmp_version: "v2c",
  snmp_community: "",
  snmp_oid_compteur: "",
};

/** Un équipement est « installé » dès qu'il a une adresse IP ou SNMP. */
export function isEquipementInstalle(equipement: Investissement): boolean {
  return Boolean(equipement.adresse_ip || equipement.snmp_actif);
}

export function isImprimante(equipement: Investissement | null): boolean {
  return equipement?.type_investissement.categorie === "IMPRIMANTE";
}

export function categorieLabel(equipement: Investissement): string {
  const { categorie } = equipement.type_investissement;
  return CATEGORIE_INVESTISSEMENT_LABELS[categorie] ?? categorie;
}

/** L'appareil a répondu, mais ce n'est pas celui de la fiche. */
export function isSerieIncoherente(resultat: ResultatTestSNMP): boolean {
  return Boolean(
    resultat.code_erreur === "numero_serie_incoherent" &&
      resultat.numero_serie_lu &&
      resultat.numero_serie_attendu,
  );
}

/** Prépare le formulaire à partir de la fiche de l'équipement choisi. */
export function buildEquipementForm(
  equipement?: Investissement,
): InstallationEquipementPayload {
  if (!equipement) return FORMULAIRE_VIDE;
  return {
    investissement_id: equipement.id,
    adresse_ip: equipement.adresse_ip ?? "",
    // On propose SNMP d'office pour une imprimante jamais installée.
    snmp_actif: isEquipementInstalle(equipement)
      ? equipement.snmp_actif
      : isImprimante(equipement),
    snmp_port: equipement.snmp_port ?? 161,
    snmp_version: equipement.snmp_version ?? "v2c",
    // Le serveur ne renvoie jamais la communauté : c'est un secret.
    snmp_community: "",
    snmp_oid_compteur: equipement.snmp_oid_compteur ?? "",
  };
}
