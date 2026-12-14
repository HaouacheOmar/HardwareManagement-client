import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, Download, Eye, Plus } from "lucide-react";
import { affectationsApi } from "@/api/inventory";
import { investissementsApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { Affectation, AffectationPayload } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import {
  useDepartementsLookup,
  useEmployesLookup,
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
import { formatDate, formatDateTime } from "@/lib/format";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

export function AffectationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageStock(user);

  const [page, setPage] = useState(1);
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });
  const [departementId, setDepartementId] = useState("");
  const [detailTarget, setDetailTarget] = useState<Affectation | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [deptSourceId, setDeptSourceId] = useState(0);
  const [deptDestinataireId, setDeptDestinataireId] = useState(0);
  const [transmetteurId, setTransmetteurId] = useState(0);
  const [transporteur, setTransporteur] = useState("");
  const [observation, setObservation] = useState("");
  const [selectedInvestissements, setSelectedInvestissements] = useState<number[]>([]);
  const [equipSearch, setEquipSearch] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const debouncedEquipSearch = useDebouncedValue(equipSearch, 250);
  const departementsQuery = useDepartementsLookup();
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
    queryKey: queryKeys.affectations({
      page,
      date_debut: periode.from || undefined,
      date_fin: periode.to || undefined,
      departement_id: departementId || undefined,
    }),
    queryFn: () =>
      affectationsApi.list({
        page,
        date_debut: periode.from || undefined,
        date_fin: periode.to || undefined,
        departement_id: departementId || undefined,
      }),
  });

  const equipmentQuery = useQuery({
    queryKey: queryKeys.investissements({
      picker: true,
      search: debouncedEquipSearch || undefined,
    }),
    queryFn: () =>
      investissementsApi.list({
        statut: "EN_STOCK",
        page_size: 100,
        search: debouncedEquipSearch || undefined,
      }),
    enabled: modalOpen,
  });

  const mutation = useMutation({
    mutationFn: (payload: AffectationPayload) => affectationsApi.create(payload),
    onSuccess: async () => {
      toast.success(
        "Affectation enregistrée",
        "Le bon d'affectation peut désormais être généré.",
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
    mutationFn: (id: number) => affectationsApi.generateBonPdf(id),
    onSuccess: (data) => toast.success("Génération du bon lancée", data.detail),
    onError: (error) => toast.error("Génération impossible", getErrorMessage(error)),
  });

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
    setSelectedInvestissements([]);
    setEquipSearch("");
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    if (!deptSourceId) {
      setErrors({ dept_source_id: "Sélectionnez le département émetteur." });
      return;
    }
    if (!deptDestinataireId) {
      setErrors({ dept_destinataire_id: "Sélectionnez le département destinataire." });
      return;
    }
    if (deptSourceId === deptDestinataireId) {
      setErrors({ dept_destinataire_id: "Le destinataire doit être différent de l'émetteur." });
      return;
    }
    if (!transmetteurId) {
      setErrors({ employe_transmetteur_id: "Sélectionnez le transmetteur." });
      return;
    }
    if (selectedInvestissements.length === 0) {
      setErrors({ investissement_ids: "Sélectionnez au moins un équipement." });
      return;
    }

    mutation.mutate({
      dept_source_id: deptSourceId,
      dept_destinataire_id: deptDestinataireId,
      employe_transmetteur_id: transmetteurId,
      transporteur: transporteur.trim() || null,
      observation: observation.trim() || null,
      investissement_ids: selectedInvestissements,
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

  const equipmentOptions =
    equipmentQuery.data?.results.map((investissement) => ({
      value: investissement.id,
      label: investissement.code_inventaire,
      hint: `${investissement.type_investissement.designation} · ${
        investissement.numero_serie ?? "sans N/S"
      }`,
    })) ?? [];

  const columns: Column<Affectation>[] = [
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{formatDate(row.date_affectation)}</p>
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
          <ArrowRightLeft size={14} color="var(--text-muted)" />
          <Badge tone="primary">{row.dept_destinataire.code_departement}</Badge>
        </div>
      ),
    },
    {
      key: "equipements",
      header: "Équipements",
      align: "right",
      render: (row) => <span className="mono">{row.lignes.length}</span>,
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
        title="Affectations"
        subtitle="Transferts d'équipements du magasin IT vers les départements, avec bon PDF."
        actions={
          canWrite ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Nouvelle affectation
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="toolbar">
          <div className="toolbar__filters">
            <span className="help-text">
              Bon d'affectation généré automatiquement à l'enregistrement.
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
            emptyTitle="Aucune affectation"
            emptyText="Les transferts d'équipements entre le magasin IT et les départements apparaîtront ici."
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
        title="Nouvelle affectation"
        subtitle="Sélectionnez les équipements en stock à transférer."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={mutation.isPending}>
              Annuler
            </Button>
            <Button
              type="submit"
              form="affectation-form"
              loading={mutation.isPending}
              icon={<ArrowRightLeft size={16} />}
            >
              Créer le bon
            </Button>
          </>
        }
      >
        <form id="affectation-form" onSubmit={handleSubmit}>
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
                  options={departementOptions.filter(
                    (option) => option.value !== deptSourceId,
                  )}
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
                placeholder="Contexte, référence de commande…"
              />
            </Field>
          </div>

          <div className="stack" style={{ marginTop: 18 }}>
            <div className="section-title">
              <h2>Équipements en stock</h2>
              <span className="help-text">
                {selectedInvestissements.length} sélectionné(s)
              </span>
            </div>
            <Field label="Rechercher un équipement" htmlFor="equip-search">
              <input
                id="equip-search"
                className="input"
                type="search"
                value={equipSearch}
                onChange={(event) => setEquipSearch(event.target.value)}
                placeholder="Code inventaire, numéro de série…"
              />
            </Field>
            <CheckboxList
              options={equipmentOptions}
              selected={selectedInvestissements}
              onChange={setSelectedInvestissements}
              emptyText={
                equipmentQuery.isLoading
                  ? "Chargement des équipements…"
                  : "Aucun équipement en stock ne correspond."
              }
            />
            {errors.investissement_ids && (
              <p className="field__error">{errors.investissement_ids}</p>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title="Bon d'affectation"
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
              onClick={() => detailTarget && bonMutation.mutate(detailTarget.id)}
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
              <DetailItem label="Date" value={formatDateTime(detailTarget.date_affectation)} />
              <DetailItem label="Transporteur" value={detailTarget.transporteur || "—"} />
              <DetailItem label="Observation" value={detailTarget.observation || "—"} />
            </DetailGrid>
            <div className="divider" />
            <div className="stack" style={{ gap: 8 }}>
              <p className="detail-item__label">
                Équipements ({detailTarget.lignes.length})
              </p>
              {detailTarget.lignes.map((ligne) => (
                <div className="summary-box" key={ligne.id}>
                  <strong className="mono">{ligne.investissement.code_inventaire}</strong> ·{" "}
                  {ligne.investissement.type_investissement.designation}
                  {ligne.investissement.numero_serie
                    ? ` · N/S ${ligne.investissement.numero_serie}`
                    : ""}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
