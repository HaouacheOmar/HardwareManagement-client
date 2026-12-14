import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Eye, PackageCheck, Plus, Trash2 } from "lucide-react";
import { dotationsApi } from "@/api/inventory";
import { consommablesApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { Dotation, DotationPayload } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import {
  useDepartementsLookup,
  useEmployesLookup,
  useTypesConsommableLookup,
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
import { CheckboxList } from "@/components/ui/CheckboxList";
import { ErrorState } from "@/components/feedback/ErrorState";
import { canManageStock, isAdminIt, isItDepartment } from "@/lib/constants";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";

interface DotationLineState {
  key: number;
  typeId: number;
  quantite: number;
  consommableIds: number[];
}

let lineCounter = 0;
const nextKey = () => {
  lineCounter += 1;
  return lineCounter;
};

function newLine(typeId = 0): DotationLineState {
  return { key: nextKey(), typeId, quantite: 1, consommableIds: [] };
}

export function DotationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageStock(user);

  const [page, setPage] = useState(1);
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });
  const [departementId, setDepartementId] = useState("");
  const [detailTarget, setDetailTarget] = useState<Dotation | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [deptSourceId, setDeptSourceId] = useState(0);
  const [deptDestinataireId, setDeptDestinataireId] = useState(0);
  const [transmetteurId, setTransmetteurId] = useState(0);
  const [transporteur, setTransporteur] = useState("");
  const [observation, setObservation] = useState("");
  const [lines, setLines] = useState<DotationLineState[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const departementsQuery = useDepartementsLookup();
  const typesQuery = useTypesConsommableLookup();
  const employesQuery = useEmployesLookup(isAdminIt(user));
  const serviceIt = useMemo(
    () => departementsQuery.data?.results.find((d) => d.est_service_it),
    [departementsQuery.data],
  );
  const emetteurLabel = serviceIt
    ? `${serviceIt.nom_departement} (${serviceIt.code_departement})`
    : user?.departement
      ? `${user.departement.nom_departement} (${user.departement.code_departement})`
      : "Service informatique";

  const query = useQuery({
    queryKey: queryKeys.dotations({
      page,
      date_debut: periode.from || undefined,
      date_fin: periode.to || undefined,
      departement_id: departementId || undefined,
    }),
    queryFn: () =>
      dotationsApi.list({
        page,
        date_debut: periode.from || undefined,
        date_fin: periode.to || undefined,
        departement_id: departementId || undefined,
      }),
  });

  const mutation = useMutation({
    mutationFn: (payload: DotationPayload) => dotationsApi.create(payload),
    onSuccess: async () => {
      toast.success(
        "Dotation enregistrée",
        "Le bon de dotation peut désormais être généré.",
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

  const bonMutation = useMutation({
    mutationFn: (id: number) => dotationsApi.generateBonPdf(id),
    onSuccess: (data) => toast.success("Génération du bon lancée", data.detail),
    onError: (error) => toast.error("Génération impossible", getErrorMessage(error)),
  });

  const typeOptions =
    typesQuery.data?.results.map((type) => ({
      value: type.id,
      label: `${type.designation} · ${type.reference}`,
    })) ?? [];

  const openCreate = () => {
    const defaultSource =
      serviceIt?.id ?? (isItDepartment(user) ? user?.departement.id ?? 0 : 0);
    const firstDest =
      departementsQuery.data?.results.find(
        (departement) =>
          !departement.est_service_it && departement.id !== defaultSource,
      )?.id ?? 0;
    setDeptSourceId(defaultSource);
    setDeptDestinataireId(firstDest);
    setTransmetteurId(user?.id ?? 0);
    setTransporteur("");
    setObservation("");
    setLines([newLine(typesQuery.data?.results[0]?.id ?? 0)]);
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const updateLine = (key: number, next: DotationLineState) => {
    setLines((current) => current.map((line) => (line.key === key ? next : line)));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);

    if (!deptSourceId) {
      setErrors({ dept_source_id: "Sélectionnez le département émetteur." });
      return;
    }
    if (!deptDestinataireId || deptDestinataireId === deptSourceId) {
      setErrors({
        dept_destinataire_id: "Sélectionnez un destinataire différent de l'émetteur.",
      });
      return;
    }
    if (!transmetteurId) {
      setErrors({ employe_transmetteur_id: "Sélectionnez le transmetteur." });
      return;
    }
    if (lines.length === 0) {
      setErrors({ lignes: "Ajoutez au moins une ligne de dotation." });
      return;
    }
    if (lines.some((line) => !line.typeId || line.quantite < 1)) {
      setErrors({ lignes: "Chaque ligne doit avoir un type et une quantité valide." });
      return;
    }
    if (new Set(lines.map((line) => line.typeId)).size !== lines.length) {
      setErrors({ lignes: "Un même type de consommable ne peut apparaître qu'une fois." });
      return;
    }

    mutation.mutate({
      dept_source_id: deptSourceId,
      dept_destinataire_id: deptDestinataireId,
      employe_transmetteur_id: transmetteurId,
      transporteur: transporteur.trim() || null,
      observation: observation.trim() || null,
      lignes: lines.map((line) => ({
        type_consommable_id: line.typeId,
        quantite_dotee: line.quantite,
        consommable_ids: line.consommableIds,
      })),
    });
  };

  const departementOptions =
    departementsQuery.data?.results
      .filter((departement) => !departement.est_service_it)
      .map((departement) => ({
        value: departement.id,
        label: `${departement.nom_departement} (${departement.code_departement})`,
      })) ?? [];

  const transmetteurOptions = useMemo(() => {
    if (employesQuery.data) {
      return employesQuery.data.results.map((employe) => ({
        value: employe.id,
        label: `${employe.nom_complet} · ${employe.email}`,
      }));
    }
    if (user) {
      return [{ value: user.id, label: `${user.nom_complet} (moi-même)` }];
    }
    return [];
  }, [employesQuery.data, user]);

  const columns: Column<Dotation>[] = [
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{formatDate(row.date_dotation)}</p>
          <span className="table__sub">Bon #{row.id}</span>
        </div>
      ),
    },
    {
      key: "trajet",
      header: "Mouvement",
      render: (row) => (
        <div className="inline" style={{ flexWrap: "nowrap" }}>
          <Badge>{row.dept_source.code_departement}</Badge>
          <PackageCheck size={14} color="var(--text-muted)" />
          <Badge tone="violet">{row.dept_destinataire.code_departement}</Badge>
        </div>
      ),
    },
    {
      key: "lignes",
      header: "Lignes",
      align: "right",
      render: (row) => (
        <div>
          <p className="mono">{row.lignes.length}</p>
          <span className="table__sub">
            {formatNumber(row.lignes.reduce((total, ligne) => total + ligne.quantite_dotee, 0))} unité(s)
          </span>
        </div>
      ),
    },
    {
      key: "transmetteur",
      header: "Transmetteur",
      render: (row) => (
        <div>
          <p>{row.employe_transmetteur.nom_complet}</p>
          <span className="table__sub">Opérateur : {row.employe_operateur.nom_complet}</span>
        </div>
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
            aria-label="Consulter le bon"
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => bonMutation.mutate(row.id)}
            title="Générer le bon PDF"
            aria-label="Générer le bon PDF"
          >
            <Download size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Mouvements"
        title="Dotations"
        subtitle="Remises de consommables aux départements, avec suivi des unités traçables."
        actions={
          canWrite ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Nouvelle dotation
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="toolbar">
          <div className="toolbar__filters">
            <span className="help-text">
              Les unités traçables doivent être sélectionnées individuellement.
            </span>
            {isItDepartment(user) && (
              <Select
                value={departementId}
                onChange={(event) => {
                  setDepartementId(event.target.value);
                  setPage(1);
                }}
                aria-label="Filtrer par département bénéficiaire"
                style={{ width: 235 }}
              >
                <option value="">Tous les départements</option>
                <SelectOptions options={departementOptions} />
              </Select>
            )}
            <DateRangeFilter
              value={periode}
              onChange={(value) => {
                setPeriode(value);
                setPage(1);
              }}
            />
          </div>
          <span className="badge badge--primary">{query.data?.count ?? 0} bon(s)</span>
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
            emptyTitle="Aucune dotation"
            emptyText="Les remises de consommables aux départements apparaîtront ici."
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
        title="Nouvelle dotation"
        subtitle="Ajoutez une ligne par type de consommable remis."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={mutation.isPending}>
              Annuler
            </Button>
            <Button
              type="submit"
              form="dotation-form"
              loading={mutation.isPending}
              icon={<PackageCheck size={16} />}
            >
              Créer le bon
            </Button>
          </>
        }
      >
        <form id="dotation-form" onSubmit={handleSubmit}>
          {globalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{globalError}</span>
            </div>
          )}

          <div className="form-grid">
            <Field
              label="Département émetteur"
              htmlFor="dept-source"
              hint="Département émetteur unique : le service informatique."
            >
              <Input id="dept-source" value={emetteurLabel} readOnly />
            </Field>
            <Field
              label="Département destinataire"
              htmlFor="dept-dest"
              required
              error={errors.dept_destinataire_id}
            >
              <Select
                id="dept-dest"
                value={deptDestinataireId || ""}
                onChange={(event) => setDeptDestinataireId(Number(event.target.value))}
              >
                <option value="">Sélectionner…</option>
                <SelectOptions
                  options={departementOptions.filter((option) => option.value !== deptSourceId)}
                />
              </Select>
            </Field>
            <Field
              label="Employé transmetteur"
              htmlFor="transmetteur"
              required
              error={errors.employe_transmetteur_id}
              className="field--full"
            >
              <Select
                id="transmetteur"
                value={transmetteurId || ""}
                onChange={(event) => setTransmetteurId(Number(event.target.value))}
              >
                <option value="">Sélectionner…</option>
                <SelectOptions options={transmetteurOptions} />
              </Select>
            </Field>
            <Field
              label="Transporteur"
              htmlFor="transporteur"
              error={errors.transporteur}
              className="field--full"
            >
              <Input
                id="transporteur"
                value={transporteur}
                onChange={(event) => setTransporteur(event.target.value)}
                placeholder="Chronopost, transport interne…"
                maxLength={255}
              />
            </Field>
            <Field label="Observation" htmlFor="observation" className="field--full">
              <Textarea
                id="observation"
                value={observation}
                onChange={(event) => setObservation(event.target.value)}
              />
            </Field>
          </div>

          <div className="stack" style={{ marginTop: 18 }}>
            <div className="section-title">
              <h2>Lignes de dotation</h2>
              <Button
                size="sm"
                variant="secondary"
                icon={<Plus size={15} />}
                onClick={() => setLines((current) => [...current, newLine()])}
              >
                Ajouter une ligne
              </Button>
            </div>

            {lines.map((line) => (
              <DotationLineEditor
                key={line.key}
                line={line}
                typeOptions={typeOptions}
                onChange={(next) => updateLine(line.key, next)}
                onRemove={() =>
                  setLines((current) => current.filter((item) => item.key !== line.key))
                }
              />
            ))}
            {errors.lignes && <p className="field__error">{errors.lignes}</p>}
          </div>
        </form>
      </Modal>

      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title="Bon de dotation"
        subtitle={detailTarget ? `Bon #${detailTarget.id}` : undefined}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDetailTarget(null)}>
              Fermer
            </Button>
            <Button
              icon={<Download size={16} />}
              loading={bonMutation.isPending}
              onClick={() =>
                detailTarget && bonMutation.mutate(detailTarget.id)
              }
            >
              Générer le bon PDF
            </Button>
          </>
        }
      >
        {detailTarget && (
          <div className="stack">
            <DetailGrid>
              <DetailItem label="Émetteur" value={detailTarget.dept_source.nom_departement} />
              <DetailItem
                label="Destinataire"
                value={detailTarget.dept_destinataire.nom_departement}
              />
              <DetailItem label="Transmetteur" value={detailTarget.employe_transmetteur.nom_complet} />
              <DetailItem label="Opérateur" value={detailTarget.employe_operateur.nom_complet} />
              <DetailItem label="Date" value={formatDateTime(detailTarget.date_dotation)} />
              <DetailItem label="Transporteur" value={detailTarget.transporteur || "—"} />
              <DetailItem label="Observation" value={detailTarget.observation || "—"} />
            </DetailGrid>
            <div className="divider" />
            <div className="stack" style={{ gap: 8 }}>
              <p className="detail-item__label">Lignes ({detailTarget.lignes.length})</p>
              {detailTarget.lignes.map((ligne) => (
                <div className="summary-box" key={ligne.id}>
                  <strong>{ligne.type_consommable.designation}</strong> ·{" "}
                  {formatNumber(ligne.quantite_dotee)} unité(s)
                  <span className="table__sub mono">{ligne.type_consommable.reference}</span>
                </div>
              ))}
              {detailTarget.attributions.length > 0 && (
                <>
                  <p className="detail-item__label" style={{ marginTop: 8 }}>
                    Unités traçables remises
                  </p>
                  {detailTarget.attributions.map((attribution) => (
                    <div className="summary-box" key={attribution.id}>
                      {attribution.consommable.code_barre_lot || `Pièce #${attribution.consommable.id}`} ·{" "}
                      {attribution.consommable.type_consommable.designation}
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

function DotationLineEditor({
  line,
  typeOptions,
  onChange,
  onRemove,
}: {
  line: DotationLineState;
  typeOptions: Array<{ value: number; label: string }>;
  onChange: (next: DotationLineState) => void;
  onRemove: () => void;
}) {
  const typesQuery = useTypesConsommableLookup();
  const selectedType = typesQuery.data?.results.find((type) => type.id === line.typeId);
  const tracable = selectedType?.est_tracable_unitairement ?? false;

  const disponiblesQuery = useQuery({
    queryKey: queryKeys.consommables({
      picker: true,
      type_consommable_id: line.typeId,
    }),
    queryFn: () =>
      consommablesApi.list({
        statut: "EN_STOCK",
        type_consommable_id: line.typeId,
        page_size: 100,
      }),
    enabled: tracable && line.typeId > 0,
  });

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="line-item">
        <Field label="Type de consommable">
          <Select
            value={line.typeId || ""}
            onChange={(event) =>
              onChange({
                ...line,
                typeId: Number(event.target.value),
                consommableIds: [],
              })
            }
          >
            <option value="">Sélectionner…</option>
            <SelectOptions options={typeOptions} />
          </Select>
        </Field>
        <Field label="Quantité">
          <Input
            type="number"
            min={1}
            value={line.quantite}
            onChange={(event) =>
              onChange({
                ...line,
                quantite: Math.max(1, Number(event.target.value) || 1),
              })
            }
          />
        </Field>
        <button
          type="button"
          className="icon-btn icon-btn--danger"
          onClick={onRemove}
          title="Supprimer la ligne"
          aria-label="Supprimer la ligne"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {tracable && (
        <div className="stack" style={{ gap: 6 }}>
          <p className="help-text">
            Sélectionnez exactement {line.quantite} unité(s) en stock.
          </p>
          <CheckboxList
            options={
              disponiblesQuery.data?.results.map((consommable) => ({
                value: consommable.id,
                label: consommable.code_barre_lot || `Pièce #${consommable.id}`,
                hint: consommable.type_consommable.designation,
              })) ?? []
            }
            selected={line.consommableIds}
            onChange={(next) => onChange({ ...line, consommableIds: next })}
            emptyText={
              disponiblesQuery.isLoading
                ? "Chargement…"
                : "Aucune unité en stock pour ce type."
            }
            maxHeight={180}
          />
          {line.consommableIds.length !== line.quantite && (
            <p className="field__error">
              {line.consommableIds.length} unité(s) sélectionnée(s) pour une quantité de{" "}
              {line.quantite}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
