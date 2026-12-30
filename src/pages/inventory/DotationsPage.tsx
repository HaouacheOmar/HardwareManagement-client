import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PackageCheck, Plus, Trash2 } from "lucide-react";
import { dotationsApi } from "@/api/inventory";
import { consommablesApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { Dotation, DotationPayload } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useTypesConsommableLookup } from "@/hooks/useReferenceData";
import { FormError } from "@/components/ui/FormError";
import { QueryTable } from "@/components/ui/QueryTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select, SelectOptions } from "@/components/ui/Field";
import { CheckboxList } from "@/components/ui/CheckboxList";
import { SearchInput } from "@/components/ui/SearchInput";
import { canManageStock } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import {
  BonDetailModal,
  BonHeaderFields,
  BonToolbar,
  bonColumns,
  useBonFilters,
  useBonPdf,
} from "./BonParts";
import { useBonForm } from "./useBonForm";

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

  const filters = useBonFilters();
  const [detailTarget, setDetailTarget] = useState<Dotation | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const form = useBonForm();
  const [lines, setLines] = useState<DotationLineState[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const typesQuery = useTypesConsommableLookup();

  const query = useQuery({
    queryKey: queryKeys.dotations(filters.params),
    queryFn: () => dotationsApi.list(filters.params),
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

  const bonMutation = useBonPdf(dotationsApi.generateBonPdf, "bon de dotation");

  const typeOptions =
    typesQuery.data?.results.map((type) => ({
      value: type.id,
      label: `${type.designation} · ${type.reference}`,
    })) ?? [];

  const openCreate = () => {
    form.reset();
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

    const enTeteErrors = form.valider();
    if (Object.keys(enTeteErrors).length > 0) {
      setErrors(enTeteErrors);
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
      ...form.toPayload(),
      lignes: lines.map((line) => ({
        type_consommable_id: line.typeId,
        quantite_dotee: line.quantite,
        consommable_ids: line.consommableIds,
      })),
    });
  };

  const columns = bonColumns<Dotation>({
    icon: <PackageCheck size={14} color="var(--text-muted)" />,
    tone: "violet",
    lignes: {
      key: "lignes",
      header: "Lignes",
      align: "right",
      render: (row) => (
        <div>
          <p className="mono">{row.lignes.length}</p>
          <span className="table__sub">
            {formatNumber(
              row.lignes.reduce((total, ligne) => total + ligne.quantite_dotee, 0),
            )}{" "}
            unité(s)
          </span>
        </div>
      ),
    },
    onView: setDetailTarget,
    onPdf: bonMutation.mutate,
  });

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
        <BonToolbar
          filters={filters}
          departementOptions={form.departementOptions}
          help="Les unités traçables doivent être sélectionnées individuellement."
          count={query.data?.count ?? 0}
        />

        <QueryTable
          query={query}
          columns={columns}
          emptyTitle="Aucune dotation"
          emptyText="Les remises de consommables aux départements apparaîtront ici."
          onPageChange={filters.setPage}
        />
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
          <FormError message={globalError} />

          <BonHeaderFields form={form} errors={errors} />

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

      <BonDetailModal
        bon={detailTarget}
        title="Bon de dotation"
        isDownloading={bonMutation.isPending}
        onClose={() => setDetailTarget(null)}
        onPdf={bonMutation.mutate}
      >
        <p className="detail-item__label">Lignes ({detailTarget?.lignes.length})</p>
        {detailTarget?.lignes.map((ligne) => (
          <div className="summary-box" key={ligne.id}>
            <strong>{ligne.type_consommable.designation}</strong> ·{" "}
            {formatNumber(ligne.quantite_dotee)} unité(s)
            <span className="table__sub mono">{ligne.type_consommable.reference}</span>
          </div>
        ))}
        {detailTarget !== null && detailTarget.attributions.length > 0 && (
          <>
            <p className="detail-item__label" style={{ marginTop: 8 }}>
              Unités traçables remises
            </p>
            {detailTarget.attributions.map(({ id, consommable }) => (
              <div className="summary-box" key={id}>
                {consommable.code_barre_lot || `Pièce #${consommable.id}`} ·{" "}
                {consommable.type_consommable.designation}
              </div>
            ))}
          </>
        )}
      </BonDetailModal>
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

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());
  const params = {
    statut: "EN_STOCK",
    type_consommable_id: line.typeId,
    page_size: 100,
    search: debouncedSearch || undefined,
  };
  const disponiblesQuery = useQuery({
    queryKey: queryKeys.consommables(params),
    queryFn: () => consommablesApi.list(params),
    enabled: tracable && line.typeId > 0,
  });
  const affichees = disponiblesQuery.data?.results.length ?? 0;
  const total = disponiblesQuery.data?.count ?? 0;

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="line-item">
        <Field label="Type de consommable">
          <Select
            value={line.typeId || ""}
            onChange={(event) => {
              setSearch("");
              onChange({
                ...line,
                typeId: Number(event.target.value),
                consommableIds: [],
              });
            }}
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
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Rechercher : code-barres ou numéro de pièce…"
          />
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
                : debouncedSearch
                  ? "Aucune unité en stock ne correspond."
                  : "Aucune unité en stock pour ce type."
            }
            maxHeight={180}
          />
          {total > affichees && (
            <p className="help-text">
              {affichees} unités affichées sur {formatNumber(total)} : précisez la
              recherche.
            </p>
          )}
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
