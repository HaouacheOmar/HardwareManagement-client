import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, PackagePlus, Plus, Trash2 } from "lucide-react";
import { investissementsApi } from "@/api/catalog";
import { approvisionnementsApi } from "@/api/inventory";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type {
  Approvisionnement,
  ApprovisionnementPayload,
  TypeMouvement,
} from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import {
  useTypesConsommableLookup,
  useTypesInvestissementLookup,
} from "@/hooks/useReferenceData";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DateRangeFilter, type DateRangeValue } from "@/components/ui/DateRangeFilter";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select, SelectOptions, Textarea } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { ErrorState } from "@/components/feedback/ErrorState";
import { MOUVEMENT_LABELS, canManageStock } from "@/lib/constants";
import { formatDateTime, formatNumber } from "@/lib/format";

type Mode = "INVESTISSEMENT" | "CONSOMMABLE";

interface EquipementRow {
  code_inventaire: string;
  numero_serie: string;
  date_acquisition: string;
  compteur_actuel: string;
  /** Vrai dès que l'utilisateur a saisi le code à la main. */
  code_touched?: boolean;
}

interface ConsommableRow {
  code_barre_lot: string;
}

function resizeEquipements(rows: EquipementRow[], count: number): EquipementRow[] {
  if (count <= rows.length) return rows.slice(0, count);
  return [
    ...rows,
    ...Array.from({ length: count - rows.length }, () => ({
      code_inventaire: "",
      numero_serie: "",
      date_acquisition: "",
      compteur_actuel: "",
      code_touched: false,
    })),
  ];
}

function resizeConsommables(rows: ConsommableRow[], count: number): ConsommableRow[] {
  if (count <= rows.length) return rows.slice(0, count);
  return [
    ...rows,
    ...Array.from({ length: count - rows.length }, () => ({ code_barre_lot: "" })),
  ];
}

export function ApprovisionnementsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageStock(user);

  const [page, setPage] = useState(1);
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });
  const [detailTarget, setDetailTarget] = useState<Approvisionnement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("INVESTISSEMENT");
  const [typeInvestissementId, setTypeInvestissementId] = useState(0);
  const [typeConsommableId, setTypeConsommableId] = useState(0);
  const [typeMouvement, setTypeMouvement] = useState<TypeMouvement>("STOCKAGE_INITIAL");
  const [quantite, setQuantite] = useState(1);
  const [observation, setObservation] = useState("");
  const [equipements, setEquipements] = useState<EquipementRow[]>([]);
  const [consommables, setConsommables] = useState<ConsommableRow[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const typesInvQuery = useTypesInvestissementLookup();
  const typesConsQuery = useTypesConsommableLookup();

  const query = useQuery({
    queryKey: queryKeys.approvisionnements({
      page,
      date_debut: periode.from || undefined,
      date_fin: periode.to || undefined,
    }),
    queryFn: () =>
      approvisionnementsApi.list({
        page,
        date_debut: periode.from || undefined,
        date_fin: periode.to || undefined,
      }),
  });

  const selectedConsommableType = useMemo(
    () => typesConsQuery.data?.results.find((type) => type.id === typeConsommableId),
    [typesConsQuery.data?.results, typeConsommableId],
  );
  const tracable = selectedConsommableType?.est_tracable_unitairement ?? false;

  const dateAcquisitionReference = equipements[0]?.date_acquisition ?? "";

  const nextCodesQuery = useQuery({
    queryKey: [
      "catalog",
      "investissements",
      "next-code",
      typeInvestissementId,
      dateAcquisitionReference,
      quantite,
    ],
    queryFn: () =>
      investissementsApi.nextCode({
        type_investissement_id: typeInvestissementId,
        date_acquisition: dateAcquisitionReference || undefined,
        quantite,
      }),
    enabled: modalOpen && mode === "INVESTISSEMENT" && typeInvestissementId > 0,
    staleTime: 0,
  });

  // Garantit une ligne par unité dès l'ouverture ou le changement d'onglet,
  // sans attendre une modification manuelle de la quantité.
  useEffect(() => {
    if (!modalOpen) return;
    setEquipements((rows) => resizeEquipements(rows, quantite));
    setConsommables((rows) => resizeConsommables(rows, quantite));
  }, [modalOpen, mode, quantite]);

  // Pré-remplit les codes d'inventaire des lignes non modifiées à la main.
  useEffect(() => {
    if (!modalOpen || mode !== "INVESTISSEMENT") return;
    const data = nextCodesQuery.data;
    const generated =
      data?.codes ?? (data?.code_inventaire ? [data.code_inventaire] : []);
    if (generated.length === 0) return;
    setEquipements((rows) =>
      rows.map((row, index) => {
        const code = generated[index];
        if (!code || row.code_touched || row.code_inventaire === code) return row;
        return { ...row, code_inventaire: code };
      }),
    );
  }, [modalOpen, mode, nextCodesQuery.data]);

  const resetForm = () => {
    setMode("INVESTISSEMENT");
    setTypeInvestissementId(typesInvQuery.data?.results[0]?.id ?? 0);
    setTypeConsommableId(typesConsQuery.data?.results[0]?.id ?? 0);
    setTypeMouvement("STOCKAGE_INITIAL");
    setQuantite(1);
    setObservation("");
    setEquipements(resizeEquipements([], 1));
    setConsommables([]);
    setErrors({});
    setGlobalError(null);
  };

  const openCreate = () => {
    resetForm();
    setModalOpen(true);
  };

  const mutation = useMutation({
    mutationFn: (payload: ApprovisionnementPayload) =>
      approvisionnementsApi.create(payload),
    onSuccess: async () => {
      toast.success(
        "Approvisionnement enregistré",
        "Le stock et le parc ont été actualisés.",
      );
      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["inventory"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const handleQuantiteChange = (value: number) => {
    const next = Number.isFinite(value) ? Math.max(1, Math.min(100, Math.round(value))) : 1;
    setQuantite(next);
    setEquipements((rows) => resizeEquipements(rows, next));
    setConsommables((rows) => resizeConsommables(rows, next));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);

    if (mode === "INVESTISSEMENT" && !typeInvestissementId) {
      setErrors({ type_investissement_id: "Sélectionnez un modèle d'équipement." });
      return;
    }
    if (mode === "CONSOMMABLE" && !typeConsommableId) {
      setErrors({ type_consommable_id: "Sélectionnez un type de consommable." });
      return;
    }

    const payload: ApprovisionnementPayload = {
      type_mouvement: typeMouvement,
      quantite_ajoutee: quantite,
      observation: observation.trim() || null,
    };

    if (mode === "INVESTISSEMENT") {
      payload.type_investissement_id = typeInvestissementId;
      const missing = equipements.findIndex((row) => !row.code_inventaire.trim());
      if (missing !== -1) {
        setErrors({ equipements: `Renseignez le code d'inventaire de la ligne ${missing + 1}.` });
        return;
      }
      payload.equipements = equipements.map((row) => ({
        code_inventaire: row.code_inventaire.trim(),
        numero_serie: row.numero_serie.trim() || null,
        date_acquisition: row.date_acquisition || undefined,
        compteur_actuel: row.compteur_actuel === "" ? null : Number(row.compteur_actuel),
      }));
    } else {
      payload.type_consommable_id = typeConsommableId;
      if (tracable) {
        payload.consommables = consommables.map((row) => ({
          code_barre_lot: row.code_barre_lot.trim() || null,
        }));
      }
    }

    mutation.mutate(payload);
  };

  const columns: Column<Approvisionnement>[] = [
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{formatDateTime(row.date_mouvement)}</p>
          <span className="table__sub">{row.employe_operateur.nom_complet}</span>
        </div>
      ),
    },
    {
      key: "cible",
      header: "Référence",
      render: (row) => (
        <div>
          <p>{row.type_investissement?.designation ?? row.type_consommable?.designation ?? "—"}</p>
          <span className="table__sub">
            {row.type_investissement
              ? `${row.type_investissement.marque} · ${row.type_investissement.reference}`
              : row.type_consommable?.reference}
          </span>
        </div>
      ),
    },
    {
      key: "mouvement",
      header: "Mouvement",
      render: (row) => (
        <Badge tone={row.type_mouvement === "STOCKAGE_INITIAL" ? "primary" : "info"}>
          {MOUVEMENT_LABELS[row.type_mouvement] ?? row.type_mouvement_display}
        </Badge>
      ),
    },
    {
      key: "quantite",
      header: "Quantité",
      align: "right",
      render: (row) => <span className="mono">{formatNumber(row.quantite_ajoutee)}</span>,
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
            aria-label="Consulter l'approvisionnement"
          >
            <Eye size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Mouvements"
        title="Approvisionnements"
        subtitle="Entrées en stock initiales et restockages du magasin informatique."
        actions={
          canWrite ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Nouvel approvisionnement
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="toolbar">
          <div className="toolbar__filters">
            <span className="help-text">
              Historique réservé au service informatique.
            </span>
            <DateRangeFilter
              value={periode}
              onChange={(value) => {
                setPeriode(value);
                setPage(1);
              }}
            />
          </div>
          <span className="badge badge--primary">{query.data?.count ?? 0} entrée(s)</span>
        </div>

        {query.isError ? (
          <div style={{ padding: 20 }}>
            <ErrorState error={query.error} />
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={query.data?.results ?? []}
            rowKey={(row) => row.id}
            isLoading={query.isLoading}
            emptyTitle="Aucun approvisionnement"
            emptyText="Enregistrez une première entrée de stock pour alimenter le catalogue physique."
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
        title="Nouvel approvisionnement"
        subtitle="Chaque unité ajoutée crée la fiche physique correspondante."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={mutation.isPending}>
              Annuler
            </Button>
            <Button
              type="submit"
              form="appro-form"
              loading={mutation.isPending}
              icon={<PackagePlus size={16} />}
            >
              Enregistrer l'entrée
            </Button>
          </>
        }
      >
        <form id="appro-form" onSubmit={handleSubmit}>
          {globalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{globalError}</span>
            </div>
          )}

          <div className="stack">
            <div className="tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "INVESTISSEMENT"}
                className={mode === "INVESTISSEMENT" ? "tabs__tab tabs__tab--active" : "tabs__tab"}
                onClick={() => setMode("INVESTISSEMENT")}
              >
                Équipements
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "CONSOMMABLE"}
                className={mode === "CONSOMMABLE" ? "tabs__tab tabs__tab--active" : "tabs__tab"}
                onClick={() => setMode("CONSOMMABLE")}
              >
                Consommables
              </button>
            </div>

            <div className="form-grid">
              {mode === "INVESTISSEMENT" ? (
                <Field
                  label="Modèle d'équipement"
                  htmlFor="type-inv"
                  required
                  error={errors.type_investissement_id}
                  className="field--full"
                >
                  <Select
                    id="type-inv"
                    value={typeInvestissementId || ""}
                    onChange={(event) => setTypeInvestissementId(Number(event.target.value))}
                  >
                    <option value="">Sélectionner un modèle…</option>
                    <SelectOptions
                      options={
                        typesInvQuery.data?.results.map((type) => ({
                          value: type.id,
                          label: `${type.designation} · ${type.reference}`,
                        })) ?? []
                      }
                    />
                  </Select>
                </Field>
              ) : (
                <Field
                  label="Type de consommable"
                  htmlFor="type-cons"
                  required
                  error={errors.type_consommable_id}
                  className="field--full"
                >
                  <Select
                    id="type-cons"
                    value={typeConsommableId || ""}
                    onChange={(event) => setTypeConsommableId(Number(event.target.value))}
                  >
                    <option value="">Sélectionner un type…</option>
                    <SelectOptions
                      options={
                        typesConsQuery.data?.results.map((type) => ({
                          value: type.id,
                          label: `${type.designation} · ${type.reference}`,
                        })) ?? []
                      }
                    />
                  </Select>
                </Field>
              )}

              <Field label="Type de mouvement" htmlFor="type-mouvement" required>
                <Select
                  id="type-mouvement"
                  value={typeMouvement}
                  onChange={(event) => setTypeMouvement(event.target.value as TypeMouvement)}
                >
                  <option value="STOCKAGE_INITIAL">Stockage initial</option>
                  <option value="RESTOCKAGE">Restockage</option>
                </Select>
              </Field>

              <Field label="Quantité ajoutée" htmlFor="quantite" required error={errors.quantite_ajoutee}>
                <Input
                  id="quantite"
                  type="number"
                  min={1}
                  max={100}
                  value={quantite}
                  onChange={(event) => handleQuantiteChange(Number(event.target.value))}
                />
              </Field>

              <Field label="Observation" htmlFor="observation" className="field--full">
                <Textarea
                  id="observation"
                  value={observation}
                  onChange={(event) => setObservation(event.target.value)}
                  placeholder="Bon de livraison, fournisseur, remarques…"
                />
              </Field>
            </div>

            {mode === "INVESTISSEMENT" ? (
              <div className="stack">
                <div className="section-title">
                  <h2>Unités reçues ({equipements.length})</h2>
                  <span className="help-text">Chaque ligne crée un équipement.</span>
                </div>
                {equipements.map((row, index) => (
                  <div className="line-item" key={index}>
                    <Field
                      label={`Code inventaire #${index + 1}`}
                      required
                      hint={
                        index === 0
                          ? "Généré automatiquement à partir du modèle et de la date ; modifiable si besoin."
                          : undefined
                      }
                    >
                      <Input
                        value={row.code_inventaire}
                        onChange={(event) =>
                          setEquipements((rows) =>
                            rows.map((item, position) =>
                              position === index
                                ? {
                                    ...item,
                                    code_inventaire: event.target.value,
                                    code_touched: true,
                                  }
                                : item,
                            ),
                          )
                        }
                        placeholder="INV-2026-0001"
                      />
                    </Field>
                    <Field label="Numéro de série">
                      <Input
                        value={row.numero_serie}
                        onChange={(event) =>
                          setEquipements((rows) =>
                            rows.map((item, position) =>
                              position === index
                                ? { ...item, numero_serie: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      onClick={() =>
                        setEquipements((rows) => rows.filter((_, position) => position !== index))
                      }
                      title="Retirer la ligne"
                      aria-label="Retirer la ligne"
                    >
                      <Trash2 size={16} />
                    </button>
                    <Field label="Date d'acquisition">
                      <Input
                        type="date"
                        value={row.date_acquisition}
                        onChange={(event) =>
                          setEquipements((rows) =>
                            rows.map((item, position) =>
                              position === index
                                ? { ...item, date_acquisition: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                    <Field label="Compteur initial">
                      <Input
                        type="number"
                        min={0}
                        value={row.compteur_actuel}
                        onChange={(event) =>
                          setEquipements((rows) =>
                            rows.map((item, position) =>
                              position === index
                                ? { ...item, compteur_actuel: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                    </Field>
                  </div>
                ))}
                {errors.equipements && <p className="field__error">{errors.equipements}</p>}
              </div>
            ) : tracable ? (
              <div className="stack">
                <div className="section-title">
                  <h2>Pièces reçues ({consommables.length})</h2>
                  <span className="help-text">Codes-barres optionnels.</span>
                </div>
                {consommables.map((row, index) => (
                  <div className="line-item line-item--wide" key={index}>
                    <Field label={`Code-barres / lot #${index + 1}`}>
                      <Input
                        value={row.code_barre_lot}
                        onChange={(event) =>
                          setConsommables((rows) =>
                            rows.map((item, position) =>
                              position === index
                                ? { ...item, code_barre_lot: event.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="TON-2026-0001"
                      />
                    </Field>
                  </div>
                ))}
              </div>
            ) : (
              <div className="summary-box">
                Ce type n'est pas traçable unitairement : seule la quantité en stock est
                augmentée, sans création de fiche physique.
              </div>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title="Détail de l'approvisionnement"
        subtitle={detailTarget ? formatDateTime(detailTarget.date_mouvement) : undefined}
        footer={
          <Button variant="ghost" onClick={() => setDetailTarget(null)}>
            Fermer
          </Button>
        }
      >
        {detailTarget && (
          <DetailGrid>
            <DetailItem
              label="Référence"
              value={
                detailTarget.type_investissement?.designation ??
                detailTarget.type_consommable?.designation ??
                "—"
              }
            />
            <DetailItem label="Mouvement" value={detailTarget.type_mouvement_display} />
            <DetailItem label="Quantité" value={formatNumber(detailTarget.quantite_ajoutee)} />
            <DetailItem label="Opérateur" value={detailTarget.employe_operateur.nom_complet} />
            <DetailItem label="Date" value={formatDateTime(detailTarget.date_mouvement)} />
            <DetailItem label="Observation" value={detailTarget.observation || "—"} />
          </DetailGrid>
        )}
      </Modal>
    </>
  );
}
