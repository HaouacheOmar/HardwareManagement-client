import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, Plus } from "lucide-react";
import { affectationsApi } from "@/api/inventory";
import { investissementsApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { Affectation, AffectationPayload } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { FormError } from "@/components/ui/FormError";
import { QueryTable } from "@/components/ui/QueryTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { SearchInput } from "@/components/ui/SearchInput";
import { CheckboxList } from "@/components/ui/CheckboxList";
import { canManageStock } from "@/lib/constants";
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

export function AffectationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageStock(user);

  const filters = useBonFilters();
  const [detailTarget, setDetailTarget] = useState<Affectation | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const form = useBonForm();
  const [selectedInvestissements, setSelectedInvestissements] = useState<number[]>([]);
  const [equipSearch, setEquipSearch] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const debouncedEquipSearch = useDebouncedValue(equipSearch, 250);
  const query = useQuery({
    queryKey: queryKeys.affectations(filters.params),
    queryFn: () => affectationsApi.list(filters.params),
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

  const bonMutation = useBonPdf(affectationsApi.generateBonPdf, "bon d'affectation");

  const openCreate = () => {
    form.reset();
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
    const enTeteErrors = form.valider();
    if (Object.keys(enTeteErrors).length > 0) {
      setErrors(enTeteErrors);
      return;
    }
    if (selectedInvestissements.length === 0) {
      setErrors({ investissement_ids: "Sélectionnez au moins un équipement." });
      return;
    }

    mutation.mutate({
      ...form.toPayload(),
      investissement_ids: selectedInvestissements,
    });
  };

  const equipmentOptions =
    equipmentQuery.data?.results.map((investissement) => ({
      value: investissement.id,
      label: investissement.code_inventaire,
      hint: `${investissement.type_investissement.designation} · ${
        investissement.numero_serie ?? "sans N/S"
      }`,
    })) ?? [];

  const columns = bonColumns<Affectation>({
    icon: <ArrowRightLeft size={14} color="var(--text-muted)" />,
    tone: "primary",
    lignes: {
      key: "equipements",
      header: "Équipements",
      align: "right",
      render: (row) => <span className="mono">{row.lignes.length}</span>,
    },
    onView: setDetailTarget,
    onPdf: bonMutation.mutate,
  });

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
        <BonToolbar
          filters={filters}
          departementOptions={form.departementOptions}
          help="Bon d'affectation généré automatiquement à l'enregistrement."
          count={query.data?.count ?? 0}
        />

        <QueryTable
          query={query}
          columns={columns}
          emptyTitle="Aucune affectation"
          emptyText="Les transferts d'équipements entre le magasin IT et les départements apparaîtront ici."
          onPageChange={filters.setPage}
        />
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
          <FormError message={globalError} />
          <BonHeaderFields form={form} errors={errors} />

          <div className="stack" style={{ marginTop: 18 }}>
            <div className="section-title">
              <h2>Équipements en stock</h2>
              <span className="help-text">
                {selectedInvestissements.length} sélectionné(s)
              </span>
            </div>
            <SearchInput
              value={equipSearch}
              onChange={setEquipSearch}
              placeholder="Rechercher : code inventaire, numéro de série…"
            />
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

      <BonDetailModal
        bon={detailTarget}
        title="Bon d'affectation"
        isDownloading={bonMutation.isPending}
        onClose={() => setDetailTarget(null)}
        onPdf={bonMutation.mutate}
      >
        <p className="detail-item__label">
          Équipements ({detailTarget?.lignes.length})
        </p>
        {detailTarget?.lignes.map((ligne) => (
          <div className="summary-box" key={ligne.id}>
            <strong className="mono">{ligne.investissement.code_inventaire}</strong> ·{" "}
            {ligne.investissement.type_investissement.designation}
            {ligne.investissement.numero_serie
              ? ` · N/S ${ligne.investissement.numero_serie}`
              : ""}
          </div>
        ))}
      </BonDetailModal>
    </>
  );
}
