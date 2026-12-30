import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Plus, Radio, RotateCcw, Stethoscope } from "lucide-react";
import { relevesApi, retoursApi } from "@/api/tracking";
import { consommablesApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type {
  Consommable,
  RetourConsommable,
  RetourPayload,
  VerdictDiagnostic,
} from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useDepartementsLookup, useTypesConsommableLookup } from "@/hooks/useReferenceData";
import { FormError } from "@/components/ui/FormError";
import { QueryTable } from "@/components/ui/QueryTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Column } from "@/components/ui/DataTable";
import { DateRangeFilter, type DateRangeValue } from "@/components/ui/DateRangeFilter";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select, SelectOptions, Textarea } from "@/components/ui/Field";
import { SearchSelect } from "@/components/ui/SearchSelect";
import { Tabs } from "@/components/ui/Tabs";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import {
  VERDICT_LABELS,
  VERDICT_OPTIONS,
  VERDICT_TONES,
  canManageDepartmentAssets,
  canManageSuivi,
  isItDepartment,
} from "@/lib/constants";
import { formatDateTime, formatNumber } from "@/lib/format";

const EMPTY_FORM: RetourPayload = {
  type_consommable_id: 0,
  departement_id: null,
  quantite_retournee: 1,
  motif_retour: "",
};

export function RetoursPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canDiagnose = canManageSuivi(user);
  const canDeclare = canManageDepartmentAssets(user);

  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("pending");
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });
  const [detailTarget, setDetailTarget] = useState<RetourConsommable | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<RetourPayload>(EMPTY_FORM);
  const [piece, setPiece] = useState<Consommable | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [diagnoseTarget, setDiagnoseTarget] = useState<RetourConsommable | null>(null);
  const [verdict, setVerdict] = useState<VerdictDiagnostic | "">("");
  const [commentaire, setCommentaire] = useState("");
  const [compteurFin, setCompteurFin] = useState("");
  const [verdictError, setVerdictError] = useState<string | undefined>();
  // Sans installation, il n'y a aucun compteur à comparer : l'IT doit choisir.
  const verdictCalculable =
    diagnoseTarget?.consommable != null && diagnoseTarget.consommable.statut !== "DOTE";

  const isIt = isItDepartment(user);
  const typesQuery = useTypesConsommableLookup();
  const departementsQuery = useDepartementsLookup();

  const periodeParams = {
    date_debut: periode.from || undefined,
    date_fin: periode.to || undefined,
  };
  const params = {
    ...periodeParams,
    page,
    est_traite: filter === "all" ? undefined : filter === "treated",
  };
  const query = useQuery({
    queryKey: queryKeys.retours(params),
    queryFn: () => retoursApi.list(params),
  });

  // Une page d'un seul élément suffit : on ne lit que le total.
  const enAttenteParams = { ...periodeParams, est_traite: false, page_size: 1 };
  const enAttenteQuery = useQuery({
    queryKey: queryKeys.retours(enAttenteParams),
    queryFn: () => retoursApi.list(enAttenteParams),
  });

  const selectedType = typesQuery.data?.results.find(
    (type) => type.id === form.type_consommable_id,
  );
  const traceable = selectedType?.est_tracable_unitairement ?? false;

  const createMutation = useMutation({
    mutationFn: (payload: RetourPayload) => retoursApi.create(payload),
    onSuccess: async () => {
      toast.success(
        "Retour déclaré",
        "Le dossier est transmis au service informatique pour diagnostic.",
      );
      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["tracking"] });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const lectureSnmpMutation = useMutation({
    mutationFn: (investissementId: number) => relevesApi.lireSnmp(investissementId),
    onSuccess: (resultat) => {
      if (resultat.statut === "SUCCES" && resultat.compteur !== null) {
        setCompteurFin(String(resultat.compteur));
        toast.success(
          "Compteur lu par SNMP",
          `${formatNumber(resultat.compteur)} pages relevées sur l'équipement.`,
        );
      } else {
        toast.error(
          "Lecture SNMP impossible",
          resultat.message || "L'équipement n'a pas répondu.",
        );
      }
    },
    onError: (error) => toast.error("Lecture SNMP impossible", getErrorMessage(error)),
  });

  const diagnoseMutation = useMutation({
    mutationFn: () =>
      retoursApi.diagnostiquer(diagnoseTarget!.id, {
        verdict_diagnostic: verdict || null,
        commentaire_it: commentaire.trim() || null,
        compteur_inv_fin: compteurFin === "" ? null : Number(compteurFin),
      }),
    onSuccess: async () => {
      toast.success("Diagnostic enregistré", "Le dossier de retour est clôturé.");
      setDiagnoseTarget(null);
      await queryClient.invalidateQueries({ queryKey: ["tracking"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: (error) => toast.error("Diagnostic impossible", getErrorMessage(error)),
  });

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      type_consommable_id: typesQuery.data?.results[0]?.id ?? 0,
    });
    setPiece(null);
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const openDiagnose = (retour: RetourConsommable) => {
    setDiagnoseTarget(retour);
    setVerdict("");
    setVerdictError(undefined);
    setCommentaire("");
    setCompteurFin("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);

    if (!form.type_consommable_id) {
      setErrors({ type_consommable_id: "Sélectionnez le type de consommable." });
      return;
    }
    if (!form.motif_retour.trim()) {
      setErrors({ motif_retour: "Précisez le motif du retour." });
      return;
    }
    if (traceable) {
      if (!piece) {
        setErrors({ consommable_id: "Sélectionnez la pièce physique concernée." });
        return;
      }
      if (form.quantite_retournee !== 1) {
        setErrors({ quantite_retournee: "Un consommable traçable se retourne à l'unité." });
        return;
      }
    } else if (isIt && !form.departement_id) {
      setErrors({ departement_id: "Sélectionnez le département qui rend le consommable." });
      return;
    }

    createMutation.mutate({
      type_consommable_id: form.type_consommable_id,
      consommable_id: traceable ? piece?.id : null,
      departement_id: isIt && !traceable ? form.departement_id : undefined,
      quantite_retournee: traceable ? 1 : form.quantite_retournee,
      motif_retour: form.motif_retour.trim(),
    });
  };

  const pendingCount = enAttenteQuery.data?.count ?? 0;

  const typeOptions =
    typesQuery.data?.results.map((type) => ({
      value: type.id,
      label: `${type.designation} · ${type.reference}`,
    })) ?? [];

  const departementOptions =
    departementsQuery.data?.results.map((departement) => ({
      value: departement.id,
      label: `${departement.nom_departement} (${departement.code_departement})`,
    })) ?? [];

  const columns: Column<RetourConsommable>[] = [
    {
      key: "type",
      header: "Consommable",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{row.type_consommable.designation}</p>
          <span className="table__sub mono">
            {row.consommable?.code_barre_lot || row.type_consommable.reference}
          </span>
        </div>
      ),
    },
    {
      key: "departement",
      header: "Département",
      render: (row) => (
        <div>
          <p>{row.departement_retour.nom_departement}</p>
          <span className="table__sub">{row.departement_retour.code_departement}</span>
        </div>
      ),
    },
    {
      key: "date",
      header: "Retour",
      render: (row) => (
        <div>
          <p>{formatDateTime(row.date_retour)}</p>
          <span className="table__sub">
            {formatNumber(row.quantite_retournee)} unité(s)
          </span>
        </div>
      ),
    },
    {
      key: "motif",
      header: "Motif",
      render: (row) => <span className="text-secondary">{row.motif_retour}</span>,
    },
    {
      key: "verdict",
      header: "Diagnostic",
      render: (row) =>
        row.verdict_diagnostic ? (
          <Badge tone={VERDICT_TONES[row.verdict_diagnostic]}>
            {row.verdict_diagnostic_display}
          </Badge>
        ) : (
          <Badge tone="warning" dot>
            En attente
          </Badge>
        ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      className: "table__cell--actions",
      render: (row) => (
        <div className="table-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDetailTarget(row)}
            title="Consulter"
            aria-label="Consulter le retour"
          >
            <Eye size={16} />
          </button>
          {canDiagnose && !row.est_traite && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => openDiagnose(row)}
              title="Diagnostiquer"
              aria-label="Diagnostiquer le retour"
            >
              <Stethoscope size={16} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Suivi d'exploitation"
        title="Retours & diagnostic"
        subtitle="Déclaration des retours par les départements et audit technique du service IT."
        actions={
          canDeclare ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Déclarer un retour
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="toolbar">
          <div className="toolbar__filters">
            <Tabs
              options={[
                { value: "pending", label: `En attente (${pendingCount})` },
                { value: "treated", label: "Traités" },
                { value: "all", label: "Tous" },
              ]}
              value={filter}
              onChange={(value) => {
                setFilter(value);
                setPage(1);
              }}
            />
            <DateRangeFilter
              value={periode}
              onChange={(value) => {
                setPeriode(value);
                setPage(1);
              }}
            />
          </div>
          <span className="badge badge--primary">{query.data?.count ?? 0} dossier(s)</span>
        </div>

        <QueryTable
          query={query}
          columns={columns}
          emptyTitle={
            filter === "pending" ? "Aucun retour en attente" : "Aucun retour"
          }
          emptyText={
            filter === "pending"
              ? "Tous les retours visibles ont été diagnostiqués."
              : "Les retours déclarés par les départements apparaîtront ici."
          }
          onPageChange={setPage}
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Déclarer un retour"
        subtitle="Le service informatique contrôlera la pièce et posera un verdict."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={createMutation.isPending}>
              Annuler
            </Button>
            <Button
              type="submit"
              form="retour-form"
              loading={createMutation.isPending}
              icon={<RotateCcw size={16} />}
            >
              Déclarer le retour
            </Button>
          </>
        }
      >
        <form id="retour-form" onSubmit={handleSubmit}>
          <FormError message={globalError} />
          <div className="stack">
            <Field
              label="Type de consommable"
              htmlFor="type_consommable_id"
              required
              error={errors.type_consommable_id}
            >
              <Select
                id="type_consommable_id"
                value={form.type_consommable_id || ""}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  const type = typesQuery.data?.results.find((item) => item.id === value);
                  setPiece(null);
                  setForm((current) => ({
                    ...current,
                    type_consommable_id: value,
                    quantite_retournee: type?.est_tracable_unitairement ? 1 : current.quantite_retournee,
                  }));
                }}
              >
                <option value="">Sélectionner un type…</option>
                <SelectOptions options={typeOptions} />
              </Select>
            </Field>

            {traceable ? (
              <Field
                label="Pièce physique"
                htmlFor="consommable_id"
                required
                error={errors.consommable_id}
                hint="Sélectionnez l'unité concernée par le retour."
              >
                <SearchSelect
                  id="consommable_id"
                  selected={piece}
                  onSelect={setPiece}
                  getLabel={(item) =>
                    `${item.code_barre_lot || `Pièce #${item.id}`} · ${item.statut_display}`
                  }
                  queryKey={queryKeys.consommables}
                  list={consommablesApi.list}
                  params={{
                    type_consommable_id: form.type_consommable_id,
                    statut: "DOTE,INSTALLE",
                  }}
                  placeholder="Code-barres ou numéro de pièce…"
                  emptyText="Aucune pièce de ce type n'est dotée ou installée."
                />
              </Field>
            ) : (
              <>
                {isIt && (
                  <Field
                    label="Département"
                    htmlFor="departement_id"
                    required
                    error={errors.departement_id}
                    hint="Département qui rend le consommable."
                  >
                    <Select
                      id="departement_id"
                      value={form.departement_id ?? ""}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          departement_id: Number(event.target.value) || null,
                        }))
                      }
                    >
                      <option value="">Sélectionner un département…</option>
                      <SelectOptions options={departementOptions} />
                    </Select>
                  </Field>
                )}
                <Field
                  label="Quantité retournée"
                  htmlFor="quantite"
                  required
                  error={errors.quantite_retournee}
                >
                  <Input
                    id="quantite"
                    type="number"
                    min={1}
                    value={form.quantite_retournee}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        quantite_retournee: Math.max(1, Number(event.target.value) || 1),
                      }))
                    }
                  />
                </Field>
              </>
            )}

            <Field label="Motif du retour" htmlFor="motif" required error={errors.motif_retour}>
              <Textarea
                id="motif"
                value={form.motif_retour}
                onChange={(event) =>
                  setForm((current) => ({ ...current, motif_retour: event.target.value }))
                }
                placeholder="Fin de vie, pièce défectueuse, erreur de dotation…"
              />
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={diagnoseTarget !== null}
        onClose={() => setDiagnoseTarget(null)}
        title="Diagnostic du retour"
        subtitle={
          diagnoseTarget
            ? `${diagnoseTarget.type_consommable.designation} · ${diagnoseTarget.departement_retour.nom_departement}`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDiagnoseTarget(null)}>
              Annuler
            </Button>
            <Button
              onClick={() => {
                if (!verdict && !verdictCalculable) {
                  setVerdictError("Choisissez le verdict.");
                  return;
                }
                setVerdictError(undefined);
                diagnoseMutation.mutate();
              }}
              loading={diagnoseMutation.isPending}
            >
              Clôturer le dossier
            </Button>
          </>
        }
      >
        {diagnoseTarget && (() => {
          const diagnoseType = typesQuery.data?.results.find(
            (item) => item.id === diagnoseTarget.type_consommable.id,
          );
          const inst = diagnoseTarget.installation_active;
          const snmpDisponible = Boolean(inst?.snmp_actif && inst?.adresse_ip);
          return (
            <div className="stack">
              <div className="summary-box">
                Motif déclaré : <strong>{diagnoseTarget.motif_retour}</strong>
                {inst && (
                  <>
                    <br />
                    Équipement : <strong className="mono">{inst.code_inventaire}</strong> ·{" "}
                    {inst.designation} (compteur pose :{" "}
                    <strong>{formatNumber(inst.compteur_inv_debut)}</strong>)
                  </>
                )}
                {diagnoseType?.rendement_theorique && (
                  <>
                    <br />
                    Rendement théorique :{" "}
                    <strong>{formatNumber(diagnoseType.rendement_theorique)}</strong>{" "}
                    {diagnoseType.unite_usage_display}
                  </>
                )}
                {diagnoseTarget.usage_declare_dept !== null && (
                  <>
                    <br />
                    Usage déclaré : {formatNumber(diagnoseTarget.usage_declare_dept)}
                  </>
                )}
              </div>

              {inst && snmpDisponible && (
                <div className="snmp-panel">
                  <div className="snmp-panel__head">
                    <div>
                      <p className="snmp-panel__title">
                        <Radio size={15} /> Compteur SNMP ({inst.adresse_ip})
                      </p>
                      <span className="help-text">
                        Lisez le compteur actuel de l'équipement ou laissez vide pour lecture automatique lors de la clôture.
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={<Radio size={15} />}
                      loading={lectureSnmpMutation.isPending}
                      onClick={() => lectureSnmpMutation.mutate(inst.investissement_id)}
                    >
                      Lire le compteur
                    </Button>
                  </div>
                </div>
              )}

              <Field
                label="Verdict technique"
                htmlFor="verdict"
                required={!verdictCalculable}
                error={verdictError}
                hint={
                  verdictCalculable
                    ? undefined
                    : "Aucun compteur à comparer : le verdict est à choisir. « Erreur de dotation » remet l'article en stock."
                }
              >
                <Select
                  id="verdict"
                  value={verdict}
                  onChange={(event) => setVerdict(event.target.value as VerdictDiagnostic | "")}
                >
                  <option value="">
                    {verdictCalculable
                      ? "Calcul automatique (comparaison compteur / rendement)"
                      : "Sélectionner un verdict…"}
                  </option>
                  <SelectOptions options={VERDICT_OPTIONS} />
                </Select>
              </Field>
              <Field
                label="Compteur constaté à la réception"
                htmlFor="compteur_fin"
                hint={
                  snmpDisponible
                    ? "Pré-rempli via SNMP ou laissé vide pour lecture automatique à la clôture."
                    : "Laisser vide si non applicable (utilise le dernier compteur connu de l'équipement)."
                }
              >
                <Input
                  id="compteur_fin"
                  type="number"
                  min={inst?.compteur_inv_debut ?? 0}
                  value={compteurFin}
                  onChange={(event) => setCompteurFin(event.target.value)}
                />
              </Field>
              <Field label="Commentaire IT" htmlFor="commentaire">
                <Textarea
                  id="commentaire"
                  value={commentaire}
                  onChange={(event) => setCommentaire(event.target.value)}
                  placeholder="Constats, pièces jointes, suite à donner…"
                />
              </Field>
            </div>
          );
        })()}
      </Modal>

      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title="Dossier de retour"
        subtitle={detailTarget ? `Retour #${detailTarget.id}` : undefined}
        footer={
          <Button variant="ghost" onClick={() => setDetailTarget(null)}>
            Fermer
          </Button>
        }
      >
        {detailTarget && (
          <DetailGrid>
            <DetailItem label="Type" value={detailTarget.type_consommable.designation} />
            <DetailItem
              label="Pièce"
              value={detailTarget.consommable?.code_barre_lot ?? "Non traçable"}
            />
            {detailTarget.installation_active && (
              <DetailItem
                label="Équipement installé"
                value={`${detailTarget.installation_active.code_inventaire} · ${detailTarget.installation_active.designation}`}
              />
            )}
            <DetailItem label="Département" value={detailTarget.departement_retour.nom_departement} />
            <DetailItem label="Date" value={formatDateTime(detailTarget.date_retour)} />
            <DetailItem
              label="Quantité"
              value={formatNumber(detailTarget.quantite_retournee)}
            />
            <DetailItem label="Motif" value={detailTarget.motif_retour} />
            {detailTarget.usage_declare_dept !== null && (
              <DetailItem
                label="Usage déclaré"
                value={formatNumber(detailTarget.usage_declare_dept)}
              />
            )}
            <DetailItem
              label="Usage vérifié"
              value={formatNumber(detailTarget.usage_verifie_inv)}
            />
            <DetailItem
              label="Verdict"
              value={
                detailTarget.verdict_diagnostic
                  ? VERDICT_LABELS[detailTarget.verdict_diagnostic]
                  : "En attente"
              }
            />
            <DetailItem label="Commentaire IT" value={detailTarget.commentaire_it || "—"} />
            <DetailItem
              label="Statut"
              value={
                <Badge tone={detailTarget.est_traite ? "success" : "warning"} dot>
                  {detailTarget.est_traite ? "Traité" : "En attente"}
                </Badge>
              }
            />
          </DetailGrid>
        )}
      </Modal>
    </>
  );
}
