import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import { installationsApi } from "@/api/tracking";
import { investissementsApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type {
  InstallationEquipementPayload,
  Investissement,
  ResultatTestSNMP,
  TesterConnexionSNMPPayload,
  VersionSNMP,
} from "@/api/types";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import { FormError } from "@/components/ui/FormError";
import { Modal } from "@/components/ui/Modal";
import { SearchSelect } from "@/components/ui/SearchSelect";
import { SnmpMismatchWarning } from "@/components/snmp/SnmpMismatchWarning";
import { formatNumber } from "@/lib/format";
import {
  buildEquipementForm,
  categorieLabel,
  isEquipementInstalle,
  isImprimante,
  isSerieIncoherente,
} from "./equipement";

/** Texte d'un équipement dans la liste de choix, avec son état réseau. */
function optionLabel(equipement: Investissement): string {
  const infos = [categorieLabel(equipement)];
  if (equipement.adresse_ip) infos.push(equipement.adresse_ip);
  if (equipement.snmp_actif) infos.push("SNMP");
  if (!isEquipementInstalle(equipement)) infos.push("À installer");
  return `${equipement.code_inventaire} · ${equipement.type_investissement.designation} (${infos.join(" · ")})`;
}

/**
 * Règle l'adresse IP et SNMP d'un équipement.
 * Sans `target`, l'utilisateur choisit d'abord l'équipement dans la liste.
 * Affichez ce composant seulement quand la fenêtre est ouverte : chaque
 * ouverture repart ainsi d'un formulaire neuf.
 */
export function EquipementFormModal({
  target,
  onClose,
  onSaved,
}: {
  target: Investissement | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [equipement, setEquipement] = useState(target);
  const [form, setForm] = useState(() => buildEquipementForm(target ?? undefined));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const dejaInstalle = equipement !== null && isEquipementInstalle(equipement);
  const imprimante = isImprimante(equipement);

  const saveMutation = useMutation({
    mutationFn: (payload: InstallationEquipementPayload) =>
      installationsApi.installerEquipement(payload),
    onSuccess: async (updated) => {
      toast.success(
        dejaInstalle ? "Installation modifiée" : "Équipement installé",
        `La configuration réseau de ${updated.code_inventaire} a été enregistrée.`,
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

  const testMutation = useMutation({
    mutationFn: (payload: TesterConnexionSNMPPayload) =>
      installationsApi.testerSnmpEquipement(payload),
    onError: (error) => setGlobalError(getErrorMessage(error)),
  });
  const testResult = testMutation.data;

  // Dès que le formulaire change, l'ancien test et les anciennes erreurs
  // ne veulent plus rien dire.
  const clearMessages = () => {
    testMutation.reset();
    setErrors({});
    setGlobalError(null);
  };

  const updateField = <K extends keyof InstallationEquipementPayload>(
    key: K,
    value: InstallationEquipementPayload[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    clearMessages();
  };

  const handleSelect = (choisi: Investissement) => {
    setEquipement(choisi);
    setForm(buildEquipementForm(choisi));
    clearMessages();
  };

  // Champs envoyés au serveur, pour le test comme pour l'enregistrement.
  const reseau = {
    investissement_id: form.investissement_id,
    snmp_port: form.snmp_port || 161,
    snmp_version: form.snmp_version,
    snmp_oid_compteur: form.snmp_oid_compteur?.trim() || "",
    // Champ vide : on ne l'envoie pas, le serveur garde la valeur actuelle.
    ...(form.snmp_community?.trim() && {
      snmp_community: form.snmp_community.trim(),
    }),
  };
  const adresseIp = form.adresse_ip?.trim() ?? "";

  const handleTest = () => {
    clearMessages();
    if (!adresseIp) {
      setErrors({
        adresse_ip: "Renseignez l'adresse IP avant de tester la connexion SNMP.",
      });
      return;
    }
    testMutation.mutate({ ...reseau, adresse_ip: adresseIp });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    if (!form.investissement_id) {
      setErrors({ investissement_id: "Sélectionnez l'équipement à installer." });
      return;
    }
    if (form.snmp_actif && !adresseIp) {
      setErrors({
        adresse_ip:
          "Renseignez l'adresse IP statique pour activer la supervision SNMP.",
      });
      return;
    }
    saveMutation.mutate({
      ...reseau,
      adresse_ip: adresseIp || null,
      snmp_actif: form.snmp_actif,
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={
        dejaInstalle
          ? "Modifier l'installation de l'équipement"
          : "Installer un équipement"
      }
      subtitle={
        equipement
          ? `${equipement.code_inventaire} · Ajustez l'adresse IP réseau et la supervision SNMP.`
          : "Attribuez son adresse IP statique et configurez la supervision SNMP si nécessaire."
      }
      footer={
        <>
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={saveMutation.isPending}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            form="equipement-installation-form"
            loading={saveMutation.isPending}
          >
            {dejaInstalle
              ? "Enregistrer les modifications"
              : "Enregistrer l'installation"}
          </Button>
        </>
      }
    >
      <form id="equipement-installation-form" onSubmit={handleSubmit}>
        <FormError message={globalError} />
        <div className="stack">
          <Field
            label="Équipement"
            htmlFor="equipement"
            required
            error={errors.investissement_id}
            hint={
              target
                ? `${target.type_investissement.designation} · ${target.departement_actuel?.nom_departement ?? "Magasin IT"}`
                : "Seuls les équipements affectés à votre périmètre sont proposés."
            }
          >
            {target ? (
              <Input id="equipement" value={optionLabel(target)} disabled />
            ) : (
              <SearchSelect
                id="equipement"
                selected={equipement}
                onSelect={handleSelect}
                getLabel={optionLabel}
                queryKey={queryKeys.investissements}
                list={investissementsApi.list}
                params={{ statut: "AFFECTE" }}
                placeholder="Code inventaire, adresse IP, numéro de série…"
                emptyText="Aucun équipement affecté dans votre périmètre. Affectez d'abord l'équipement depuis la rubrique Affectations."
              />
            )}
          </Field>

          <Field
            label="Adresse IP"
            htmlFor="equipement_ip"
            required={form.snmp_actif}
            error={errors.adresse_ip}
            hint={
              dejaInstalle
                ? "Modifiez l'adresse IP en cas de changement de réseau ou videz-la pour la retirer."
                : "L'adresse IP doit être statique et unique dans le parc."
            }
          >
            <Input
              id="equipement_ip"
              value={form.adresse_ip ?? ""}
              placeholder="192.168.10.24"
              onChange={(event) =>
                updateField("adresse_ip", event.target.value)
              }
            />
          </Field>

          <div className="snmp-panel">
            <div className="snmp-panel__head">
              <div>
                <p className="snmp-panel__title">
                  <Radio size={15} /> Supervision SNMP
                </p>
                <span className="help-text">
                  {imprimante
                    ? "Activez SNMP pour relever automatiquement le compteur et vérifier le numéro de série."
                    : "Activez SNMP pour les équipements compatibles (imprimantes, switches, onduleurs…)."}
                </span>
              </div>
              <Checkbox
                label="Activer la supervision SNMP"
                checked={form.snmp_actif}
                onChange={(event) =>
                  updateField("snmp_actif", event.target.checked)
                }
              />
            </div>

            {form.snmp_actif && (
              <>
                <div className="field-row">
                  <Field
                    label="Port SNMP"
                    htmlFor="equipement_snmp_port"
                    error={errors.snmp_port}
                  >
                    <Input
                      id="equipement_snmp_port"
                      type="number"
                      min={1}
                      max={65535}
                      value={form.snmp_port}
                      onChange={(event) =>
                        updateField("snmp_port", Number(event.target.value))
                      }
                    />
                  </Field>
                  <Field
                    label="Version SNMP"
                    htmlFor="equipement_snmp_version"
                    error={errors.snmp_version}
                  >
                    <Select
                      id="equipement_snmp_version"
                      value={form.snmp_version}
                      onChange={(event) =>
                        updateField(
                          "snmp_version",
                          event.target.value as VersionSNMP,
                        )
                      }
                    >
                      <option value="v2c">v2c (communauté)</option>
                      <option value="v1">
                        v1 (communauté, équipements anciens)
                      </option>
                      <option value="v3" disabled>
                        v3 (bientôt pris en charge)
                      </option>
                    </Select>
                  </Field>
                </div>

                <div className="field-row">
                  <Field
                    label="Communauté SNMP"
                    htmlFor="equipement_snmp_community"
                    hint={
                      dejaInstalle
                        ? "Laisser vide pour conserver la communauté actuelle."
                        : "Laisser vide pour utiliser la communauté par défaut (public)."
                    }
                  >
                    <Input
                      id="equipement_snmp_community"
                      type="password"
                      autoComplete="off"
                      value={form.snmp_community ?? ""}
                      onChange={(event) =>
                        updateField("snmp_community", event.target.value)
                      }
                    />
                  </Field>
                  <Field
                    label="OID du compteur (optionnel)"
                    htmlFor="equipement_snmp_oid"
                    hint={
                      imprimante
                        ? "Vide = OID standard Printer MIB (1.3.6.1.2.1.43.10.2.1.4.1.1)."
                        : "Facultatif : sans OID, le test interroge MIB-II (sysDescr / sysName)."
                    }
                  >
                    <Input
                      id="equipement_snmp_oid"
                      value={form.snmp_oid_compteur ?? ""}
                      placeholder={
                        imprimante
                          ? "1.3.6.1.2.1.43.10.2.1.4.1.1"
                          : "1.3.6.1.2.1.1.1.0"
                      }
                      onChange={(event) =>
                        updateField("snmp_oid_compteur", event.target.value)
                      }
                    />
                  </Field>
                </div>

                <div className="snmp-panel__actions">
                  <span className="help-text">
                    Vérifiez que l'équipement communique en SNMP avant d'enregistrer.
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    icon={<Radio size={15} />}
                    loading={testMutation.isPending}
                    disabled={!form.investissement_id}
                    onClick={handleTest}
                  >
                    Tester la connexion SNMP
                  </Button>
                </div>

                {testResult && (
                  <ResultatTest
                    resultat={testResult}
                    equipement={equipement}
                    adresseIp={form.adresse_ip}
                    onCorrected={(updated) => {
                      setEquipement(updated);
                      testMutation.reset();
                    }}
                    // On recopie la nouvelle IP, sinon « Enregistrer »
                    // remettrait l'ancienne.
                    onIpChanged={(updated) => {
                      setEquipement(updated);
                      updateField("adresse_ip", updated.adresse_ip ?? "");
                    }}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}

/** Résultat du test SNMP : réussite, mauvais appareil ou échec. */
function ResultatTest({
  resultat,
  equipement,
  adresseIp,
  onCorrected,
  onIpChanged,
}: {
  resultat: ResultatTestSNMP;
  equipement: Investissement | null;
  adresseIp?: string | null;
  onCorrected: (updated: Investissement) => void;
  onIpChanged: (updated: Investissement) => void;
}) {
  if (resultat.statut === "SUCCES") {
    return (
      <div className="summary-box summary-box--success">
        <strong>Connexion SNMP établie</strong> ({resultat.duree_ms} ms)
        {" — "}
        {resultat.message}
        {resultat.compteur !== null && (
          <>
            {" · "}Compteur lu :{" "}
            <strong>{formatNumber(resultat.compteur)}</strong>
          </>
        )}
        {resultat.numero_serie_lu && (
          <>
            {" · "}N/S lu :{" "}
            <span className="mono">{resultat.numero_serie_lu}</span>
          </>
        )}
        {(resultat.sys_name || resultat.sys_descr) && (
          <>
            {" · "}Réponse :{" "}
            <span>
              {resultat.sys_name || resultat.sys_descr}
            </span>
          </>
        )}
      </div>
    );
  }

  if (equipement && isSerieIncoherente(resultat)) {
    return (
      <SnmpMismatchWarning
        equipementId={equipement.id}
        codeInventaire={equipement.code_inventaire}
        numeroSerieLu={resultat.numero_serie_lu}
        numeroSerieAttendu={resultat.numero_serie_attendu}
        adresseIp={adresseIp || equipement.adresse_ip}
        message={resultat.message}
        onCorrected={onCorrected}
        onIpChanged={onIpChanged}
      />
    );
  }

  return (
    <div className="summary-box summary-box--danger" role="alert">
      <strong>Échec du test SNMP</strong> ({resultat.duree_ms} ms)
      {" — "}
      {resultat.message}
    </div>
  );
}
