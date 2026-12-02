import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, Pencil, Plus, RefreshCw } from "lucide-react";
import { typesConsommableApi, typesInvestissementApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type {
  TypeInvestissement,
  TypeInvestissementPayload,
} from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select, SelectOptions } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { CheckboxList } from "@/components/ui/CheckboxList";
import { ErrorState } from "@/components/feedback/ErrorState";
import {
  CATEGORIE_INVESTISSEMENT_LABELS,
  STATUT_INVESTISSEMENT_TONES,
  UNITE_COMPTEUR_LABELS,
  canManageCatalog,
} from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const EMPTY_FORM: TypeInvestissementPayload = {
  designation: "",
  categorie: "PC",
  marque: "",
  reference: "",
  unite_compteur: "AUCUN",
  seuil_alerte: 0,
};

function toPayload(type: TypeInvestissement): TypeInvestissementPayload {
  return {
    designation: type.designation,
    categorie: type.categorie,
    marque: type.marque,
    reference: type.reference,
    unite_compteur: type.unite_compteur,
    seuil_alerte: type.seuil_alerte,
  };
}

export function TypesInvestissementPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageCatalog(user);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categorie, setCategorie] = useState("");
  const [alerte, setAlerte] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TypeInvestissement | null>(null);
  const [form, setForm] = useState<TypeInvestissementPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [compatTarget, setCompatTarget] = useState<TypeInvestissement | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const params = {
    page,
    search: debouncedSearch || undefined,
    categorie: categorie || undefined,
    en_alerte: alerte || undefined,
  };

  const query = useQuery({
    queryKey: queryKeys.typesInvestissement(params),
    queryFn: () => typesInvestissementApi.list(params),
  });

  const mutation = useMutation({
    mutationFn: (payload: TypeInvestissementPayload) =>
      editing
        ? typesInvestissementApi.update(editing.id, payload)
        : typesInvestissementApi.create(payload),
    onSuccess: async () => {
      toast.success(
        editing ? "Type d'équipement mis à jour" : "Type d'équipement créé",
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

  const openEdit = (type: TypeInvestissement) => {
    setEditing(type);
    setForm(toPayload(type));
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    if (!form.designation.trim() || !form.marque.trim() || !form.reference.trim()) {
      setGlobalError("La désignation, la marque et la référence sont obligatoires.");
      return;
    }
    mutation.mutate({
      ...form,
      designation: form.designation.trim(),
      marque: form.marque.trim(),
      reference: form.reference.trim(),
      seuil_alerte: Number(form.seuil_alerte) || 0,
    });
  };

  const categorieOptions = Object.entries(CATEGORIE_INVESTISSEMENT_LABELS).map(
    ([value, label]) => ({ value, label }),
  );
  const uniteOptions = Object.entries(UNITE_COMPTEUR_LABELS).map(
    ([value, label]) => ({ value, label }),
  );

  const columns: Column<TypeInvestissement>[] = [
    {
      key: "designation",
      header: "Modèle",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{row.designation}</p>
          <span className="table__sub">
            {row.marque} · <span className="mono">{row.reference}</span>
          </span>
        </div>
      ),
    },
    {
      key: "categorie",
      header: "Catégorie",
      render: (row) => (
        <Badge tone="primary">
          {CATEGORIE_INVESTISSEMENT_LABELS[row.categorie] ?? row.categorie}
        </Badge>
      ),
    },
    {
      key: "compteur",
      header: "Compteur",
      render: (row) => (
        <span className="text-secondary">
          {UNITE_COMPTEUR_LABELS[row.unite_compteur] ?? row.unite_compteur}
        </span>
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
      key: "alerte",
      header: "État",
      render: (row) =>
        row.est_en_alerte ? (
          <Badge tone={STATUT_INVESTISSEMENT_TONES.EN_STOCK} dot>
            Alerte stock
          </Badge>
        ) : (
          <Badge tone="success" dot>
            Disponible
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
            onClick={() => setCompatTarget(row)}
            title="Compatibilités"
            aria-label={`Compatibilités de ${row.designation}`}
          >
            <Link2 size={16} />
          </button>
          {canWrite && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => openEdit(row)}
              title="Modifier"
              aria-label={`Modifier ${row.designation}`}
            >
              <Pencil size={16} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Types d'équipements"
        subtitle="Modèles de matériel suivis en stock, avec leurs unités de compteur et seuils d'alerte."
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
              placeholder="Désignation, marque, référence…"
            />
            <Select
              value={categorie}
              onChange={(event) => {
                setCategorie(event.target.value);
                setPage(1);
              }}
              aria-label="Filtrer par catégorie"
              style={{ width: 190 }}
            >
              <option value="">Toutes catégories</option>
              <SelectOptions options={categorieOptions} />
            </Select>
            <Select
              value={alerte}
              onChange={(event) => {
                setAlerte(event.target.value);
                setPage(1);
              }}
              aria-label="Filtrer par alerte"
              style={{ width: 170 }}
            >
              <option value="">Tous les stocks</option>
              <option value="true">En alerte</option>
              <option value="false">Stock sain</option>
            </Select>
          </div>
          <span className="badge badge--primary">{query.data?.count ?? 0} modèle(s)</span>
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
            emptyTitle="Aucun type d'équipement"
            emptyText="Ajoutez un modèle au catalogue avant de pouvoir approvisionner le stock."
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
        title={editing ? "Modifier le type" : "Nouveau type d'équipement"}
        subtitle="Les quantités en stock évoluent via les approvisionnements."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={mutation.isPending}>
              Annuler
            </Button>
            <Button type="submit" form="type-inv-form" loading={mutation.isPending}>
              {editing ? "Enregistrer" : "Créer le type"}
            </Button>
          </>
        }
      >
        <form id="type-inv-form" onSubmit={handleSubmit}>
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
                placeholder="Ordinateur portable pro 14"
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
            <Field label="Marque" htmlFor="marque" required error={errors.marque}>
              <Input
                id="marque"
                value={form.marque}
                onChange={(event) =>
                  setForm((current) => ({ ...current, marque: event.target.value }))
                }
                placeholder="Dell"
              />
            </Field>
            <Field label="Référence constructeur" htmlFor="reference" required error={errors.reference}>
              <Input
                id="reference"
                value={form.reference}
                onChange={(event) =>
                  setForm((current) => ({ ...current, reference: event.target.value }))
                }
                placeholder="LAT-5440-16"
              />
            </Field>
            <Field
              label="Unité de compteur"
              htmlFor="unite_compteur"
              hint="Utilisée pour les relevés d'exploitation (pages, heures…)."
              error={errors.unite_compteur}
            >
              <Select
                id="unite_compteur"
                value={form.unite_compteur}
                onChange={(event) =>
                  setForm((current) => ({ ...current, unite_compteur: event.target.value }))
                }
              >
                <SelectOptions options={uniteOptions} />
              </Select>
            </Field>
            <Field
              label="Seuil d'alerte"
              htmlFor="seuil_alerte"
              hint="Une alerte est levée lorsque le stock atteint ce niveau."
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
          </div>
        </form>
      </Modal>

      <CompatibilitesModal
        type={compatTarget}
        canWrite={canWrite}
        onClose={() => setCompatTarget(null)}
        onSaved={() => {
          setCompatTarget(null);
          toast.success("Compatibilités mises à jour", "La matrice a été enregistrée.");
          void queryClient.invalidateQueries({ queryKey: ["catalog"] });
        }}
      />
    </>
  );
}

function CompatibilitesModal({
  type,
  canWrite,
  onClose,
  onSaved,
}: {
  type: TypeInvestissement | null;
  canWrite: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [selected, setSelected] = useState<number[]>([]);

  const detailQuery = useQuery({
    queryKey: queryKeys.typeInvestissement(type?.id ?? 0),
    queryFn: () => typesInvestissementApi.get(type!.id),
    enabled: type !== null,
  });

  const typesQuery = useQuery({
    queryKey: queryKeys.typesConsommable({ page_size: 100 }),
    queryFn: () => typesConsommableApi.list({ page_size: 100 }),
    enabled: type !== null,
  });

  useEffect(() => {
    if (detailQuery.data) {
      setSelected(
        detailQuery.data.consommables_compatibles.map((item) => item.id),
      );
    }
  }, [detailQuery.data]);

  const mutation = useMutation({
    mutationFn: () => typesInvestissementApi.setCompatibilites(type!.id, selected),
    onSuccess: onSaved,
    onError: (error) => toast.error("Enregistrement impossible", getErrorMessage(error)),
  });

  return (
    <Modal
      open={type !== null}
      onClose={onClose}
      title="Consommables compatibles"
      subtitle={type ? `${type.designation} · ${type.reference}` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          {canWrite && (
            <Button
              onClick={() => mutation.mutate()}
              loading={mutation.isPending}
              icon={<RefreshCw size={16} />}
            >
              Enregistrer la matrice
            </Button>
          )}
        </>
      }
    >
      {detailQuery.isError || typesQuery.isError ? (
        <ErrorState error={detailQuery.error ?? typesQuery.error} />
      ) : (
        <div className="stack">
          <p className="help-text">
            Sélectionnez les types de consommables qui peuvent être installés sur ce
            modèle d'équipement. Cette matrice est contrôlée lors des installations.
          </p>
          <CheckboxList
            options={
              typesQuery.data?.results.map((item) => ({
                value: item.id,
                label: item.designation,
                hint: `${item.reference} · ${item.categorie}`,
              })) ?? []
            }
            selected={selected}
            onChange={canWrite ? setSelected : () => undefined}
            searchable
            emptyText={
              typesQuery.isLoading
                ? "Chargement des consommables…"
                : "Aucun type de consommable au catalogue."
            }
          />
        </div>
      )}
    </Modal>
  );
}
