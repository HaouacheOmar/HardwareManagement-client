import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, Plus, RefreshCw } from "lucide-react";
import { consommablesApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type {
  Consommable,
  ConsommablePayload,
  StatutConsommable,
} from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useTypesConsommableLookup } from "@/hooks/useReferenceData";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select, SelectOptions } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { ErrorState } from "@/components/feedback/ErrorState";
import {
  CONSOMMABLE_TRANSITIONS,
  STATUT_CONSOMMABLE_LABELS,
  STATUT_CONSOMMABLE_TONES,
  canManageCatalog,
} from "@/lib/constants";
import { formatDateTime, formatNumber } from "@/lib/format";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const EMPTY_FORM: ConsommablePayload = {
  type_consommable_id: 0,
  code_barre_lot: "",
  usage_declare: null,
};

export function ConsommablesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageCatalog(user);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState("");
  const [typeId, setTypeId] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Consommable | null>(null);
  const [form, setForm] = useState<ConsommablePayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [detailTarget, setDetailTarget] = useState<Consommable | null>(null);
  const [statusTarget, setStatusTarget] = useState<Consommable | null>(null);
  const [newStatut, setNewStatut] = useState<StatutConsommable>("DOTE");

  const debouncedSearch = useDebouncedValue(search, 300);
  const typesQuery = useTypesConsommableLookup();

  const params = {
    page,
    search: debouncedSearch || undefined,
    statut: statut || undefined,
    type_consommable_id: typeId || undefined,
  };

  const query = useQuery({
    queryKey: queryKeys.consommables(params),
    queryFn: () => consommablesApi.list(params),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: ConsommablePayload) =>
      editing
        ? consommablesApi.update(editing.id, payload)
        : consommablesApi.create(payload),
    onSuccess: async () => {
      toast.success(
        editing ? "Consommable mis à jour" : "Consommable créé",
        "Le stock a été actualisé.",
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
    mutationFn: () => consommablesApi.changeStatut(statusTarget!.id, newStatut),
    onSuccess: async () => {
      toast.success(
        "Statut mis à jour",
        `Le statut est désormais « ${STATUT_CONSOMMABLE_LABELS[newStatut]} ».`,
      );
      setStatusTarget(null);
      await invalidate();
    },
    onError: (error) => toast.error("Transition impossible", getErrorMessage(error)),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      type_consommable_id: typesQuery.data?.results[0]?.id ?? 0,
    });
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const openEdit = (consommable: Consommable) => {
    setEditing(consommable);
    setForm({
      type_consommable_id: consommable.type_consommable.id,
      code_barre_lot: consommable.code_barre_lot ?? "",
      usage_declare: consommable.usage_declare,
    });
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    if (!form.type_consommable_id) {
      setErrors({ type_consommable_id: "Sélectionnez un type de consommable." });
      return;
    }
    saveMutation.mutate({
      ...form,
      code_barre_lot: form.code_barre_lot?.trim() || null,
    });
  };

  const openStatus = (consommable: Consommable) => {
    setStatusTarget(consommable);
    setNewStatut(CONSOMMABLE_TRANSITIONS[consommable.statut][0] ?? consommable.statut);
  };

  const typeOptions =
    typesQuery.data?.results.map((type) => ({
      value: type.id,
      label: `${type.designation} · ${type.reference}`,
    })) ?? [];
  const statutOptions = Object.entries(STATUT_CONSOMMABLE_LABELS).map(
    ([value, label]) => ({ value, label }),
  );

  const columns: Column<Consommable>[] = [
    {
      key: "type",
      header: "Consommable",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{row.type_consommable.designation}</p>
          <span className="table__sub">
            {row.type_consommable.reference} · {row.type_consommable.categorie}
          </span>
        </div>
      ),
    },
    {
      key: "code",
      header: "Code-barres / lot",
      render: (row) => (
        <span className="mono">{row.code_barre_lot || "—"}</span>
      ),
    },
    {
      key: "statut",
      header: "Statut",
      render: (row) => (
        <Badge tone={STATUT_CONSOMMABLE_TONES[row.statut]} dot>
          {row.statut_display}
        </Badge>
      ),
    },
    {
      key: "usage",
      header: "Usage déclaré",
      align: "right",
      render: (row) => <span className="mono">{formatNumber(row.usage_declare)}</span>,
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
            aria-label="Consulter le consommable"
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
                aria-label="Modifier le consommable"
              >
                <Pencil size={16} />
              </button>
              {CONSOMMABLE_TRANSITIONS[row.statut].length > 0 && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => openStatus(row)}
                  title="Changer le statut"
                  aria-label="Changer le statut"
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
        title="Consommables"
        subtitle="Pièces physiques traçables unitairement : toners, cartouches, câbles…"
        actions={
          canWrite ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Nouveau consommable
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
              placeholder="Code-barres, désignation…"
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
              aria-label="Filtrer par type"
              style={{ width: 220 }}
            >
              <option value="">Tous les types</option>
              <SelectOptions options={typeOptions} />
            </Select>
          </div>
          <span className="badge badge--primary">{query.data?.count ?? 0} pièce(s)</span>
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
            emptyTitle="Aucun consommable"
            emptyText="Les consommables traçables sont créés via les approvisionnements ou manuellement."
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
        title={editing ? "Modifier le consommable" : "Nouveau consommable"}
        subtitle="Fiche physique d'une pièce traçable unitairement."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saveMutation.isPending}>
              Annuler
            </Button>
            <Button type="submit" form="consommable-form" loading={saveMutation.isPending}>
              {editing ? "Enregistrer" : "Créer le consommable"}
            </Button>
          </>
        }
      >
        <form id="consommable-form" onSubmit={handleSubmit}>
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
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    type_consommable_id: Number(event.target.value),
                  }))
                }
              >
                <option value="">Sélectionner un type…</option>
                <SelectOptions options={typeOptions} />
              </Select>
            </Field>
            <Field
              label="Code-barres / lot"
              htmlFor="code_barre_lot"
              hint="Identifiant physique imprimé sur la pièce, si disponible."
              error={errors.code_barre_lot}
            >
              <Input
                id="code_barre_lot"
                value={form.code_barre_lot ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    code_barre_lot: event.target.value,
                  }))
                }
                placeholder="TON-2026-00123"
              />
            </Field>
            <Field label="Usage déclaré" htmlFor="usage_declare" error={errors.usage_declare}>
              <Input
                id="usage_declare"
                type="number"
                min={0}
                value={form.usage_declare ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    usage_declare:
                      event.target.value === "" ? null : Number(event.target.value),
                  }))
                }
              />
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title="Fiche consommable"
        subtitle={detailTarget?.type_consommable.designation}
        footer={
          <Button variant="ghost" onClick={() => setDetailTarget(null)}>
            Fermer
          </Button>
        }
      >
        {detailTarget && (
          <div className="stack">
            <DetailGrid>
              <DetailItem label="Type" value={detailTarget.type_consommable.designation} />
              <DetailItem label="Référence" value={detailTarget.type_consommable.reference} />
              <DetailItem label="Code-barres / lot" value={detailTarget.code_barre_lot ?? "—"} />
              <DetailItem
                label="Statut"
                value={
                  <Badge tone={STATUT_CONSOMMABLE_TONES[detailTarget.statut]} dot>
                    {detailTarget.statut_display}
                  </Badge>
                }
              />
              <DetailItem label="Usage déclaré" value={formatNumber(detailTarget.usage_declare)} />
              <DetailItem label="Créé le" value={formatDateTime(detailTarget.created_at)} />
              <DetailItem label="Mis à jour le" value={formatDateTime(detailTarget.updated_at)} />
            </DetailGrid>
          </div>
        )}
      </Modal>

      <Modal
        open={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        title="Changer le statut"
        subtitle={statusTarget ? statusTarget.statut_display : undefined}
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
          <Field label="Nouveau statut" htmlFor="new-statut-cons" required>
            <Select
              id="new-statut-cons"
              value={newStatut}
              onChange={(event) => setNewStatut(event.target.value as StatutConsommable)}
            >
              <SelectOptions
                options={CONSOMMABLE_TRANSITIONS[statusTarget.statut].map((value) => ({
                  value,
                  label: STATUT_CONSOMMABLE_LABELS[value],
                }))}
              />
            </Select>
          </Field>
        )}
      </Modal>
    </>
  );
}
