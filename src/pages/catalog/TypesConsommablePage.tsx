import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { typesConsommableApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { TypeConsommable, TypeConsommablePayload } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Checkbox, Field, Input, Select, SelectOptions } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { ErrorState } from "@/components/feedback/ErrorState";
import {
  CATEGORIE_CONSOMMABLE_LABELS,
  UNITE_MESURE_LABELS,
  UNITE_USAGE_LABELS,
  canManageCatalog,
} from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const EMPTY_FORM: TypeConsommablePayload = {
  designation: "",
  categorie: "TONER",
  reference: "",
  unite_mesure: "UNITE",
  unite_usage: "AUCUN",
  rendement_theorique: null,
  est_tracable_unitairement: true,
  seuil_alerte: 0,
};

export function TypesConsommablePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageCatalog(user);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categorie, setCategorie] = useState("");
  const [tracable, setTracable] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TypeConsommable | null>(null);
  const [form, setForm] = useState<TypeConsommablePayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const params = {
    page,
    search: debouncedSearch || undefined,
    categorie: categorie || undefined,
    est_tracable_unitairement: tracable || undefined,
  };

  const query = useQuery({
    queryKey: queryKeys.typesConsommable(params),
    queryFn: () => typesConsommableApi.list(params),
  });

  const mutation = useMutation({
    mutationFn: (payload: TypeConsommablePayload) =>
      editing
        ? typesConsommableApi.update(editing.id, payload)
        : typesConsommableApi.create(payload),
    onSuccess: async () => {
      toast.success(
        editing ? "Type de consommable mis à jour" : "Type de consommable créé",
        "Le catalogue a été actualisé.",
      );
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const openEdit = (type: TypeConsommable) => {
    setEditing(type);
    setForm({
      designation: type.designation,
      categorie: type.categorie,
      reference: type.reference,
      unite_mesure: type.unite_mesure,
      unite_usage: type.unite_usage,
      rendement_theorique: type.rendement_theorique,
      est_tracable_unitairement: type.est_tracable_unitairement,
      seuil_alerte: type.seuil_alerte,
    });
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    if (!form.designation.trim() || !form.reference.trim()) {
      setGlobalError("La désignation et la référence sont obligatoires.");
      return;
    }
    if (
      form.rendement_theorique !== null &&
      (!Number.isFinite(form.rendement_theorique) || form.rendement_theorique <= 0)
    ) {
      setErrors({
        rendement_theorique: "Le rendement doit être strictement positif ou vide.",
      });
      return;
    }
    mutation.mutate({
      ...form,
      designation: form.designation.trim(),
      reference: form.reference.trim(),
      seuil_alerte: Number(form.seuil_alerte) || 0,
    });
  };

  const categorieOptions = Object.entries(CATEGORIE_CONSOMMABLE_LABELS).map(
    ([value, label]) => ({ value, label }),
  );
  const uniteMesureOptions = Object.entries(UNITE_MESURE_LABELS).map(
    ([value, label]) => ({ value, label }),
  );
  const uniteUsageOptions = Object.entries(UNITE_USAGE_LABELS).map(
    ([value, label]) => ({ value, label }),
  );

  const columns: Column<TypeConsommable>[] = [
    {
      key: "designation",
      header: "Consommable",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{row.designation}</p>
          <span className="table__sub mono">{row.reference}</span>
        </div>
      ),
    },
    {
      key: "categorie",
      header: "Catégorie",
      render: (row) => (
        <Badge tone="violet">
          {CATEGORIE_CONSOMMABLE_LABELS[row.categorie] ?? row.categorie}
        </Badge>
      ),
    },
    {
      key: "unite",
      header: "Mesure",
      render: (row) => (
        <div>
          <p>{UNITE_MESURE_LABELS[row.unite_mesure] ?? row.unite_mesure}</p>
          <span className="table__sub">
            Usage : {UNITE_USAGE_LABELS[row.unite_usage] ?? row.unite_usage}
          </span>
        </div>
      ),
    },
    {
      key: "tracable",
      header: "Traçabilité",
      render: (row) =>
        row.est_tracable_unitairement ? (
          <Badge tone="info">Unitaire</Badge>
        ) : (
          <Badge>Vrac</Badge>
        ),
    },
    {
      key: "stock",
      header: "Stock",
      align: "right",
      render: (row) => (
        <div>
          <p className="table__cell--strong mono">
            {formatNumber(row.quantite_stock_actuelle)}
          </p>
          <span className="table__sub">Seuil {row.seuil_alerte}</span>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      className: "table__cell--actions",
      render: (row) =>
        canWrite ? (
          <div className="table-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => openEdit(row)}
              title="Modifier"
              aria-label={`Modifier ${row.designation}`}
            >
              <Pencil size={16} />
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Types de consommables"
        subtitle="Toner, papier, cartouches… avec unités de mesure, usage et seuils d'alerte."
        actions={
          canWrite ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Nouveau type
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
              placeholder="Désignation ou référence…"
            />
            <Select
              value={categorie}
              onChange={(event) => {
                setCategorie(event.target.value);
                setPage(1);
              }}
              aria-label="Filtrer par catégorie"
              style={{ width: 180 }}
            >
              <option value="">Toutes catégories</option>
              <SelectOptions options={categorieOptions} />
            </Select>
            <Select
              value={tracable}
              onChange={(event) => {
                setTracable(event.target.value);
                setPage(1);
              }}
              aria-label="Filtrer par traçabilité"
              style={{ width: 180 }}
            >
              <option value="">Toutes traçabilités</option>
              <option value="true">Traçable unitairement</option>
              <option value="false">Non traçable</option>
            </Select>
          </div>
          <span className="badge badge--primary">{query.data?.count ?? 0} référence(s)</span>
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
            emptyTitle="Aucun type de consommable"
            emptyText="Ajoutez une référence pour préparer les dotations et les retours."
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
        title={editing ? "Modifier le type" : "Nouveau type de consommable"}
        subtitle="Les consommables traçables unitairement possèdent une fiche physique par pièce."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={mutation.isPending}>
              Annuler
            </Button>
            <Button type="submit" form="type-cons-form" loading={mutation.isPending}>
              {editing ? "Enregistrer" : "Créer le type"}
            </Button>
          </>
        }
      >
        <form id="type-cons-form" onSubmit={handleSubmit}>
          {globalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{globalError}</span>
            </div>
          )}
          <div className="form-grid">
            <Field
              label="Désignation"
              htmlFor="designation"
              required
              error={errors.designation}
              className="field--full"
            >
              <Input
                id="designation"
                value={form.designation}
                onChange={(event) =>
                  setForm((current) => ({ ...current, designation: event.target.value }))
                }
                placeholder="Toner noir haute capacité"
                autoFocus
              />
            </Field>
            <Field label="Catégorie" htmlFor="categorie" required error={errors.categorie}>
              <Select
                id="categorie"
                value={form.categorie}
                onChange={(event) =>
                  setForm((current) => ({ ...current, categorie: event.target.value }))
                }
              >
                <SelectOptions options={categorieOptions} />
              </Select>
            </Field>
            <Field label="Référence" htmlFor="reference" required error={errors.reference}>
              <Input
                id="reference"
                value={form.reference}
                onChange={(event) =>
                  setForm((current) => ({ ...current, reference: event.target.value }))
                }
                placeholder="TN-3480"
              />
            </Field>
            <Field label="Unité de mesure" htmlFor="unite_mesure" required error={errors.unite_mesure}>
              <Select
                id="unite_mesure"
                value={form.unite_mesure}
                onChange={(event) =>
                  setForm((current) => ({ ...current, unite_mesure: event.target.value }))
                }
              >
                <SelectOptions options={uniteMesureOptions} />
              </Select>
            </Field>
            <Field label="Unité d'usage" htmlFor="unite_usage" error={errors.unite_usage}>
              <Select
                id="unite_usage"
                value={form.unite_usage}
                onChange={(event) =>
                  setForm((current) => ({ ...current, unite_usage: event.target.value }))
                }
              >
                <SelectOptions options={uniteUsageOptions} />
              </Select>
            </Field>
            <Field
              label="Rendement théorique"
              htmlFor="rendement"
              hint="Nombre de pages ou d'heures attendu, si applicable."
              error={errors.rendement_theorique}
            >
              <Input
                id="rendement"
                type="number"
                min={1}
                value={form.rendement_theorique ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    rendement_theorique:
                      event.target.value === "" ? null : Number(event.target.value),
                  }))
                }
              />
            </Field>
            <Field
              label="Seuil d'alerte"
              htmlFor="seuil_alerte"
              error={errors.seuil_alerte}
            >
              <Input
                id="seuil_alerte"
                type="number"
                min={0}
                value={form.seuil_alerte}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    seuil_alerte: Number(event.target.value),
                  }))
                }
              />
            </Field>
            <div className="field--full" style={{ display: "flex", alignItems: "center" }}>
              <Checkbox
                label={
                  <span>
                    <strong>Traçable unitairement</strong>
                    <span className="table__sub">
                      Chaque pièce est enregistrée individuellement avec son code-barres.
                    </span>
                  </span>
                }
                checked={form.est_tracable_unitairement}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    est_tracable_unitairement: event.target.checked,
                  }))
                }
              />
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
