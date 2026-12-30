import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { installationsApi } from "@/api/tracking";
import { consommablesApi, investissementsApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { Consommable, Investissement } from "@/api/types";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { FormError } from "@/components/ui/FormError";
import { Modal } from "@/components/ui/Modal";
import { SearchSelect } from "@/components/ui/SearchSelect";

/**
 * Pose un consommable sur un équipement.
 * Affichez ce composant seulement quand la fenêtre est ouverte : chaque
 * ouverture repart ainsi d'un formulaire neuf.
 */
export function ConsommableFormModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [consommable, setConsommable] = useState<Consommable | null>(null);
  const [equipement, setEquipement] = useState<Investissement | null>(null);
  const [compteurDebut, setCompteurDebut] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: installationsApi.create,
    onSuccess: async () => {
      toast.success(
        "Consommable installé",
        "Le consommable est désormais monté sur l'équipement.",
      );
      onSaved();
      await queryClient.invalidateQueries({ queryKey: ["tracking"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    if (!consommable) {
      setErrors({ consommable_id: "Sélectionnez le consommable à installer." });
      return;
    }
    if (!equipement) {
      setErrors({ investissement_id: "Sélectionnez l'équipement cible." });
      return;
    }
    mutation.mutate({
      consommable_id: consommable.id,
      investissement_id: equipement.id,
      compteur_inv_debut: compteurDebut,
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Installer un consommable"
      subtitle="La compatibilité modèle/consommable est contrôlée par le serveur."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Annuler
          </Button>
          <Button type="submit" form="installation-form" loading={mutation.isPending}>
            Enregistrer l'installation
          </Button>
        </>
      }
    >
      <form id="installation-form" onSubmit={handleSubmit}>
        <FormError message={globalError} />
        <div className="stack">
          <Field
            label="Consommable doté"
            htmlFor="consommable"
            required
            error={errors.consommable_id}
          >
            <SearchSelect
              id="consommable"
              selected={consommable}
              onSelect={setConsommable}
              getLabel={(item) =>
                `${item.code_barre_lot || `Pièce #${item.id}`} · ${item.type_consommable.designation}`
              }
              queryKey={queryKeys.consommables}
              list={consommablesApi.list}
              params={{ statut: "DOTE" }}
              placeholder="Code-barres, désignation, référence…"
              emptyText="Aucune pièce dotée à installer."
            />
          </Field>
          <Field
            label="Équipement cible"
            htmlFor="investissement"
            required
            error={errors.investissement_id}
          >
            <SearchSelect
              id="investissement"
              selected={equipement}
              onSelect={setEquipement}
              getLabel={(item) =>
                `${item.code_inventaire} · ${item.type_investissement.designation}`
              }
              queryKey={queryKeys.investissements}
              list={investissementsApi.list}
              params={{ statut: "AFFECTE" }}
              placeholder="Code inventaire, numéro de série, modèle…"
              emptyText="Aucun équipement affecté dans votre périmètre."
            />
          </Field>
          <Field
            label="Compteur de l'équipement au moment de la pose"
            htmlFor="compteur_debut"
            required
            error={errors.compteur_inv_debut}
          >
            <Input
              id="compteur_debut"
              type="number"
              min={0}
              value={compteurDebut}
              onChange={(event) => setCompteurDebut(Number(event.target.value))}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
