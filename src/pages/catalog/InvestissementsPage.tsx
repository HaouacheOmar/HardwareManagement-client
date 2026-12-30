import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, Plus, RefreshCw } from "lucide-react";
import { investissementsApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type {
  Investissement,
  InvestissementPayload,
  StatutInvestissement,
} from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useDepartementsLookup, useTypesInvestissementLookup } from "@/hooks/useReferenceData";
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
import { SearchInput } from "@/components/ui/SearchInput";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import {
  INVESTISSEMENT_TRANSITIONS,
  STATUT_INVESTISSEMENT_LABELS,
  STATUT_INVESTISSEMENT_TONES,
  canManageCatalog,
  isAdminIt,
  isItDepartment,
} from "@/lib/constants";
import { formatDate, formatNumber, todayIso } from "@/lib/format";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { HistoriqueStatuts } from "./HistoriqueStatuts";

const statutOptions = Object.entries(STATUT_INVESTISSEMENT_LABELS).map(
  ([value, label]) => ({ value, label }),
);

const EMPTY_FORM: InvestissementPayload = {
  type_investissement_id: 0,
  departement_actuel_id: null,
  code_inventaire: "",
  numero_serie: "",
  date_acquisition: todayIso(),
  compteur_actuel: null,
};

export function InvestissementsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageCatalog(user);
  const it = isItDepartment(user);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState("");
  const [typeId, setTypeId] = useState("");
  const [departementId, setDepartementId] = useState("");
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Investissement | null>(null);
  const [form, setForm] = useState<InvestissementPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [codeTouched, setCodeTouched] = useState(false);

  const [detailTarget, setDetailTarget] = useState<Investissement | null>(null);
  const [statusTarget, setStatusTarget] = useState<Investissement | null>(null);
  const [newStatut, setNewStatut] = useState<StatutInvestissement>("EN_STOCK");
  const [observation, setObservation] = useState("");

  const debouncedSearch = useDebouncedValue(search, 300);
  const typesQuery = useTypesInvestissementLookup();
  const departementsQuery = useDepartementsLookup();

  const nextCodeQuery = useQuery({
    queryKey: [
      "catalog",
      "investissements",
      "next-code",
      form.type_investissement_id,
      form.date_acquisition,
    ],
    queryFn: () =>
      investissementsApi.nextCode({
        type_investissement_id: form.type_investissement_id,
        date_acquisition: form.date_acquisition || undefined,
      }),
    enabled: modalOpen && !editing && form.type_investissement_id > 0,
    staleTime: 0,
  });

  useEffect(() => {
    if (editing || !modalOpen || codeTouched) return;
    const generated = nextCodeQuery.data?.code_inventaire;
    if (!generated) return;
    setForm((current) =>
      current.code_inventaire === generated
        ? current
        : { ...current, code_inventaire: generated },
    );
  }, [editing, modalOpen, codeTouched, nextCodeQuery.data]);

  const params = {
    page,
    search: debouncedSearch || undefined,
    statut: statut || undefined,
    type_investissement_id: typeId || undefined,
    departement_id: it ? departementId || undefined : undefined,
    date_debut: periode.from || undefined,
    date_fin: periode.to || undefined,
  };

  const query = useQuery({
    queryKey: queryKeys.investissements(params),
    queryFn: () => investissementsApi.list(params),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: InvestissementPayload) =>
      editing
        ? investissementsApi.update(editing.id, payload)
        : investissementsApi.create(payload),
    onSuccess: async () => {
      toast.success(
        editing ? "Équipement mis à jour" : "Équipement créé",
        "Le parc a été actualisé.",
      );
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      await invalidate();
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const statusMutation = useMutation({
    mutationFn: () =>
      investissementsApi.changeStatut(statusTarget!.id, newStatut, observation),
    onSuccess: async () => {
      toast.success(
        "Statut mis à jour",
        `Le statut est désormais « ${STATUT_INVESTISSEMENT_LABELS[newStatut]} ».`,
      );
      setStatusTarget(null);
      setObservation("");
      await invalidate();
    },
    onError: (error) => toast.error("Transition impossible", getErrorMessage(error)),
  });

  const openCreate = () => {
    setEditing(null);
    setCodeTouched(false);
    setForm({
      ...EMPTY_FORM,
      type_investissement_id: typesQuery.data?.results[0]?.id ?? 0,
      date_acquisition: todayIso(),
    });
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const openEdit = (investissement: Investissement) => {
    setEditing(investissement);
    setCodeTouched(false);
    setForm({
      type_investissement_id: investissement.type_investissement.id,
      departement_actuel_id: investissement.departement_actuel?.id ?? null,
      code_inventaire: investissement.code_inventaire,
      numero_serie: investissement.numero_serie ?? "",
      date_acquisition: investissement.date_acquisition,
      compteur_actuel: investissement.compteur_actuel,
    });
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    if (!form.type_investissement_id) {
      setErrors({ type_investissement_id: "Sélectionnez un modèle." });
      return;
    }
    if (editing && !form.code_inventaire.trim()) {
      setErrors({ code_inventaire: "Le code inventaire est obligatoire." });
      return;
    }
    if (!form.date_acquisition) {
      setErrors({ date_acquisition: "La date d'acquisition est obligatoire." });
      return;
    }
    const payload: InvestissementPayload = {
      ...form,
      code_inventaire: form.code_inventaire.trim(),
      numero_serie: form.numero_serie?.trim() || null,
      // Le serveur refuse ce champ en modification : seul un bon d'affectation
      // change le département d'un équipement.
      departement_actuel_id: editing ? undefined : form.departement_actuel_id || null,
      // Compteur inchangé : on ne l'envoie pas. Un relevé a pu l'augmenter
      // depuis l'ouverture de la fenêtre et on l'écraserait.
      compteur_actuel:
        editing && form.compteur_actuel === editing.compteur_actuel
          ? undefined
          : form.compteur_actuel,
    };
    saveMutation.mutate(payload);
  };

  const openStatus = (investissement: Investissement) => {
    setStatusTarget(investissement);
    setNewStatut(INVESTISSEMENT_TRANSITIONS[investissement.statut][0] ?? investissement.statut);
    setObservation("");
  };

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

  const columns: Column<Investissement>[] = [
    {
      key: "code",
      header: "Code inventaire",
      render: (row) => (
        <div>
          <p className="table__cell--strong mono">{row.code_inventaire}</p>
          <span className="table__sub">
            {row.numero_serie ? `N/S ${row.numero_serie}` : "Sans numéro de série"}
          </span>
        </div>
      ),
    },
    {
      key: "type",
      header: "Modèle",
      render: (row) => (
        <div>
          <p>{row.type_investissement.designation}</p>
          <span className="table__sub">
            {row.type_investissement.marque} · {row.type_investissement.reference}
          </span>
        </div>
      ),
    },
    {
      key: "departement",
      header: "Département",
      render: (row) =>
        row.departement_actuel ? (
          <div>
            <p>{row.departement_actuel.nom_departement}</p>
            <span className="table__sub">{row.departement_actuel.code_departement}</span>
          </div>
        ) : (
          <span className="text-muted">Magasin IT</span>
        ),
    },
    {
      key: "statut",
      header: "Statut",
      render: (row) => (
        <Badge tone={STATUT_INVESTISSEMENT_TONES[row.statut]} dot>
          {row.statut_display}
        </Badge>
      ),
    },
    {
      key: "compteur",
      header: "Compteur",
      align: "right",
      render: (row) => (
        <span className="mono">{formatNumber(row.compteur_actuel)}</span>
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
            aria-label={`Consulter ${row.code_inventaire}`}
          >
            <Eye size={16} />
          </button>
          {canWrite && (
            <>
              <button
                type="button"
                className="icon-btn"
                onClick={() => openEdit(row)}
                title="Modifier"
                aria-label={`Modifier ${row.code_inventaire}`}
              >
                <Pencil size={16} />
              </button>
              {INVESTISSEMENT_TRANSITIONS[row.statut].length > 0 && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => openStatus(row)}
                  title="Changer le statut"
                  aria-label={`Changer le statut de ${row.code_inventaire}`}
                >
                  <RefreshCw size={16} />
                </button>
              )}
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Équipements"
        subtitle="Unités physiques du parc : codes d'inventaire, affectations et états."
        actions={
          canWrite ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Nouvel équipement
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="toolbar">
          <div className="toolbar__filters">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Code, numéro de série, modèle…"
            />
            <Select
              value={statut}
              onChange={(event) => {
                setStatut(event.target.value);
                setPage(1);
              }}
              aria-label="Filtrer par statut"
              style={{ width: 165 }}
            >
              <option value="">Tous les statuts</option>
              <SelectOptions options={statutOptions} />
            </Select>
            <Select
              value={typeId}
              onChange={(event) => {
                setTypeId(event.target.value);
                setPage(1);
              }}
              aria-label="Filtrer par modèle"
              style={{ width: 210 }}
            >
              <option value="">Tous les modèles</option>
              <SelectOptions options={typeOptions} />
            </Select>
            {it && (
              <Select
                value={departementId}
                onChange={(event) => {
                  setDepartementId(event.target.value);
                  setPage(1);
                }}
                aria-label="Filtrer par département"
                style={{ width: 200 }}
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
          <span className="badge badge--primary">{query.data?.count ?? 0} équipement(s)</span>
        </div>

        <QueryTable
          query={query}
          columns={columns}
          emptyTitle="Aucun équipement"
          emptyText="Les équipements sont généralement créés via un approvisionnement."
          onPageChange={setPage}
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Modifier l'équipement" : "Nouvel équipement"}
        subtitle="Préférez les approvisionnements pour alimenter le stock."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saveMutation.isPending}>
              Annuler
            </Button>
            <Button type="submit" form="investissement-form" loading={saveMutation.isPending}>
              {editing ? "Enregistrer" : "Créer l'équipement"}
            </Button>
          </>
        }
      >
        <form id="investissement-form" onSubmit={handleSubmit}>
          <FormError message={globalError} />
          <div className="form-grid">
            <Field
              label="Modèle"
              htmlFor="type_investissement_id"
              required
              error={errors.type_investissement_id}
              className="field--full"
            >
              <Select
                id="type_investissement_id"
                value={form.type_investissement_id || ""}
                onChange={(event) => {
                  setCodeTouched(false);
                  setForm((current) => ({
                    ...current,
                    type_investissement_id: Number(event.target.value),
                    code_inventaire: "",
                  }));
                }}
              >
                <option value="">Sélectionner un modèle…</option>
                <SelectOptions options={typeOptions} />
              </Select>
            </Field>
            <Field
              label="Code inventaire"
              htmlFor="code_inventaire"
              required
              hint={
                editing
                  ? "Le code peut être modifié si nécessaire."
                  : "Généré automatiquement à partir du modèle et de l'année ; modifiable si besoin."
              }
              error={errors.code_inventaire}
            >
              <Input
                id="code_inventaire"
                value={form.code_inventaire}
                onChange={(event) => {
                  setCodeTouched(true);
                  setForm((current) => ({
                    ...current,
                    code_inventaire: event.target.value,
                  }));
                }}
                placeholder="INV-2026-M404DN-0001"
              />
            </Field>
            <Field label="Numéro de série" htmlFor="numero_serie" error={errors.numero_serie}>
              <Input
                id="numero_serie"
                value={form.numero_serie ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    numero_serie: event.target.value,
                  }))
                }
              />
            </Field>
            <Field
              label="Date d'acquisition"
              htmlFor="date_acquisition"
              required
              error={errors.date_acquisition}
            >
              <Input
                id="date_acquisition"
                type="date"
                value={form.date_acquisition}
                onChange={(event) => {
                  setCodeTouched(false);
                  setForm((current) => ({
                    ...current,
                    date_acquisition: event.target.value,
                    code_inventaire: "",
                  }));
                }}
              />
            </Field>
            <Field
              label="Compteur actuel"
              htmlFor="compteur_actuel"
              hint={
                editing && !isAdminIt(user)
                  ? "Il ne peut qu'augmenter ; l'administrateur IT peut le corriger."
                  : undefined
              }
              error={errors.compteur_actuel}
            >
              <Input
                id="compteur_actuel"
                type="number"
                min={0}
                value={form.compteur_actuel ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    compteur_actuel:
                      event.target.value === "" ? null : Number(event.target.value),
                  }))
                }
              />
            </Field>
            <Field
              label="Département détenteur"
              htmlFor="departement_actuel_id"
              hint={
                editing
                  ? "Pour changer de département, créez une affectation."
                  : "Laisser vide si l'équipement est encore au magasin IT."
              }
              error={errors.departement_actuel_id}
              className="field--full"
            >
              <Select
                id="departement_actuel_id"
                disabled={editing !== null}
                value={form.departement_actuel_id ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    departement_actuel_id: event.target.value
                      ? Number(event.target.value)
                      : null,
                  }))
                }
              >
                <option value="">Magasin IT (aucun département)</option>
                <SelectOptions options={departementOptions} />
              </Select>
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title="Fiche équipement"
        subtitle={detailTarget?.code_inventaire}
        footer={
          <Button variant="ghost" onClick={() => setDetailTarget(null)}>
            Fermer
          </Button>
        }
      >
        {detailTarget && (
          <div className="stack">
            <DetailGrid>
              <DetailItem label="Modèle" value={detailTarget.type_investissement.designation} />
              <DetailItem label="Marque" value={detailTarget.type_investissement.marque} />
              <DetailItem label="Référence" value={detailTarget.type_investissement.reference} />
              <DetailItem label="Numéro de série" value={detailTarget.numero_serie ?? "—"} />
              <DetailItem label="Date d'acquisition" value={formatDate(detailTarget.date_acquisition)} />
              <DetailItem
                label="Statut"
                value={
                  <Badge tone={STATUT_INVESTISSEMENT_TONES[detailTarget.statut]} dot>
                    {detailTarget.statut_display}
                  </Badge>
                }
              />
              <DetailItem
                label="Département"
                value={detailTarget.departement_actuel?.nom_departement ?? "Magasin IT"}
              />
              <DetailItem label="Compteur actuel" value={formatNumber(detailTarget.compteur_actuel)} />
              <DetailItem label="Adresse IP" value={detailTarget.adresse_ip ?? "Non attribuée"} />
              <DetailItem
                label="Supervision SNMP"
                value={
                  <Badge tone={detailTarget.snmp_actif ? "success" : "neutral"} dot>
                    {detailTarget.snmp_actif ? "Activée" : "Désactivée"}
                  </Badge>
                }
              />
              {detailTarget.snmp_actif && (
                <>
                  <DetailItem
                    label="Version / port"
                    value={`${detailTarget.snmp_version} · port ${detailTarget.snmp_port}`}
                  />
                  <DetailItem
                    label="OID du compteur"
                    value={detailTarget.snmp_oid_compteur || "Standard Printer MIB"}
                  />
                </>
              )}
            </DetailGrid>
            <div className="divider" />
            {it && <HistoriqueStatuts investissementId={detailTarget.id} />}
            <p className="help-text">
              Dernière mise à jour : {formatDate(detailTarget.updated_at)}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        title="Changer le statut"
        subtitle={statusTarget ? `${statusTarget.code_inventaire} · ${statusTarget.statut_display}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setStatusTarget(null)}>
              Annuler
            </Button>
            <Button onClick={() => statusMutation.mutate()} loading={statusMutation.isPending}>
              Appliquer
            </Button>
          </>
        }
      >
        {statusTarget && (
          <div className="stack">
            <Field label="Nouveau statut" htmlFor="new-statut" required>
              <Select
                id="new-statut"
                value={newStatut}
                onChange={(event) => setNewStatut(event.target.value as StatutInvestissement)}
              >
                <SelectOptions
                  options={INVESTISSEMENT_TRANSITIONS[statusTarget.statut].map((value) => ({
                    value,
                    label: STATUT_INVESTISSEMENT_LABELS[value],
                  }))}
                />
              </Select>
            </Field>
            <Field label="Observation" htmlFor="observation">
              <Textarea
                id="observation"
                value={observation}
                maxLength={500}
                onChange={(event) => setObservation(event.target.value)}
                placeholder="Motif du changement de statut…"
              />
            </Field>
            {newStatut === "AFFECTE" && !statusTarget.departement_actuel && (
              <div className="summary-box">
                Aucun département n'est rattaché à cet équipement. Créez plutôt une
                affectation : elle change le statut et produit le bon.
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
