import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Plus, Radio, RotateCcw, Stethoscope } from "lucide-react";
import { relevesApi, retoursApi } from "@/api/tracking";
import { consommablesApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type {
  RetourConsommable,
  RetourPayload,
  VerdictDiagnostic,
} from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useTypesConsommableLookup } from "@/hooks/useReferenceData";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DateRangeFilter, type DateRangeValue } from "@/components/ui/DateRangeFilter";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select, SelectOptions, Textarea } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { ErrorState } from "@/components/feedback/ErrorState";
import {
  VERDICT_LABELS,
  VERDICT_OPTIONS,
  VERDICT_TONES,
  canManageStock,
  canReportReturn,
} from "@/lib/constants";
import { formatDateTime, formatNumber } from "@/lib/format";

const EMPTY_FORM: RetourPayload = {
  type_consommable_id: 0,
  consommable_id: null,
  quantite_retournee: 1,
  motif_retour: "",
};

export function RetoursPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canDiagnose = canManageStock(user);
  const canDeclare = canReportReturn(user);

  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("pending");
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });
  const [detailTarget, setDetailTarget] = useState<RetourConsommable | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<RetourPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [diagnoseTarget, setDiagnoseTarget] = useState<RetourConsommable | null>(null);
  const [verdict, setVerdict] = useState<VerdictDiagnostic | "">("");
  const [commentaire, setCommentaire] = useState("");
  const [compteurFin, setCompteurFin] = useState("");

  const typesQuery = useTypesConsommableLookup();

  const query = useQuery({
    queryKey: queryKeys.retours({
      page,
      date_debut: periode.from || undefined,
      date_fin: periode.to || undefined,
    }),
    queryFn: () =>
      retoursApi.list({
        page,
        date_debut: periode.from || undefined,
        date_fin: periode.to || undefined,
      }),
  });

  const selectedType = typesQuery.data?.results.find(
    (type) => type.id === form.type_consommable_id,
  );
  const traceable = selectedType?.est_tracable_unitairement ?? false;

  const consommablesQuery = useQuery({
    queryKey: queryKeys.consommables({
      picker: true,
      retour: true,
      type_consommable_id: form.type_consommable_id,
    }),
    queryFn: () =>
      consommablesApi.list({
        type_consommable_id: form.type_consommable_id,
        page_size: 100,
      }),
    enabled: modalOpen && traceable && form.type_consommable_id > 0,
  });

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
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const openDiagnose = (retour: RetourConsommable) => {
    setDiagnoseTarget(retour);
    setVerdict("");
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
      if (!form.consommable_id) {
        setErrors({ consommable_id: "Sélectionnez la pièce physique concernée." });
        return;
      }
      if (form.quantite_retournee !== 1) {
        setErrors({ quantite_retournee: "Un consommable traçable se retourne à l'unité." });
        return;
      }
    }

    createMutation.mutate({
      type_consommable_id: form.type_consommable_id,
      consommable_id: traceable ? form.consommable_id : null,
      quantite_retournee: traceable ? 1 : form.quantite_retournee,
      motif_retour: form.motif_retour.trim(),
    });
  };

  const rows = useMemo(() => {
    const results = query.data?.results ?? [];
    if (filter === "pending") return results.filter((retour) => !retour.est_traite);
    if (filter === "treated") return results.filter((retour) => retour.est_traite);
    return results;
  }, [query.data?.results, filter]);

  const pendingCount =
    query.data?.results.filter((retour) => !retour.est_traite).length ?? 0;

  const typeOptions =
    typesQuery.data?.results.map((type) => ({
      value: type.id,
      label: `${type.designation} · ${type.reference}`,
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
              onChange={setFilter}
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

        {query.isError ? (
          <div style={{ padding: 20 }}>
            <ErrorState error={query.error} />
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            isLoading={query.isLoading}
            emptyTitle={
              filter === "pending" ? "Aucun retour en attente" : "Aucun retour"
            }
            emptyText={
              filter === "pending"
                ? "Tous les retours visibles ont été diagnostiqués."
                : "Les retours déclarés par les départements apparaîtront ici."
            }
            footer={
              query.data && query.data.count > 0 ? (
                <Pagination
                  page={query.data.page}
                  numPages={query.data.num_pages}
                  count={query.data.count}
                  pageSize={query.data.page_size}
                  onChange={setPage}
                />
              ) : undefined
            }
          />
        )}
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
          {globalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{globalError}</span>
            </div>
          )}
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
                  setForm((current) => ({
                    ...current,
                    type_consommable_id: value,
                    consommable_id: null,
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
                <Select
                  id="consommable_id"
                  value={form.consommable_id ?? ""}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      consommable_id: event.target.value
                        ? Number(event.target.value)
                        : null,
                    }))
                  }
                >
                  <option value="">Sélectionner une pièce…</option>
                  <SelectOptions
                    options={
                      consommablesQuery.data?.results
                        .filter(
                          (consommable) =>
                            consommable.statut === "DOTE" ||
                            consommable.statut === "INSTALLE",
                        )
                        .map((consommable) => ({
                          value: consommable.id,
                          label: `${consommable.code_barre_lot || `Pièce #${consommable.id}`} · ${
                            consommable.statut_display
                          }`,
                        })) ?? []
                    }
                  />
                </Select>
              </Field>
            ) : (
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
              onClick={() => diagnoseMutation.mutate()}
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

              <Field label="Verdict technique" htmlFor="verdict">
                <Select
                  id="verdict"
                  value={verdict}
                  onChange={(event) => setVerdict(event.target.value as VerdictDiagnostic | "")}
                >
                  <option value="">
                    Calcul automatique (comparaison compteur / rendement)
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
