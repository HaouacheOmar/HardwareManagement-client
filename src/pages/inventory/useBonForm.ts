import { useState } from "react";
import type { AffectationPayload } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useDepartementsLookup } from "@/hooks/useReferenceData";

type EnTeteBon = Omit<AffectationPayload, "investissement_ids">;

const EN_TETE_VIDE = {
  destinataireId: 0,
  transmetteur: "",
  observation: "",
};

/**
 * En-tête commun aux bons d'affectation et de dotation : qui donne, qui reçoit,
 * qui transporte. Chaque page ajoute ensuite ses propres lignes.
 */
export function useBonForm() {
  const { user } = useAuth();
  const departements = useDepartementsLookup().data?.results ?? [];
  const [enTete, setEnTete] = useState(EN_TETE_VIDE);

  // Le service informatique est le seul département qui émet des bons.
  const emetteur =
    departements.find((departement) => departement.est_service_it) ??
    (user?.departement.est_service_it ? user.departement : undefined);
  const beneficiaires = departements.filter(
    (departement) => !departement.est_service_it,
  );

  const reset = () =>
    setEnTete({
      ...EN_TETE_VIDE,
      destinataireId: beneficiaires[0]?.id ?? 0,
      transmetteur: user?.nom_complet ?? "",
    });

  /** Renvoie les erreurs par champ ; un objet vide veut dire « tout est bon ». */
  const valider = (): Record<string, string> => {
    if (!emetteur) {
      return {
        dept_source_id:
          "Aucun service informatique n'est enregistré : créez-le d'abord.",
      };
    }
    if (!enTete.destinataireId) {
      return {
        dept_destinataire_id: "Sélectionnez le département destinataire.",
      };
    }
    if (!enTete.transmetteur.trim()) {
      return { employe_transmetteur: "Saisissez le nom du transmetteur." };
    }
    return {};
  };

  const toPayload = (): EnTeteBon => ({
    dept_source_id: emetteur?.id ?? 0,
    dept_destinataire_id: enTete.destinataireId,
    employe_transmetteur: enTete.transmetteur.trim(),
    observation: enTete.observation.trim() || null,
  });

  return {
    enTete,
    setChamp: (champ: Partial<typeof EN_TETE_VIDE>) =>
      setEnTete((current) => ({ ...current, ...champ })),
    emetteurLabel: emetteur
      ? `${emetteur.nom_departement} (${emetteur.code_departement})`
      : "Service informatique",
    departementOptions: beneficiaires.map((departement) => ({
      value: departement.id,
      label: `${departement.nom_departement} (${departement.code_departement})`,
    })),
    reset,
    valider,
    toPayload,
  };
}

export type BonForm = ReturnType<typeof useBonForm>;
