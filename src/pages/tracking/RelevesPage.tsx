import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Gauge, Plus } from "lucide-react";
import { relevesApi } from "@/api/tracking";
import { investissementsApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { ReleveCompteur, RelevePayload } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DateRangeFilter, type DateRangeValue } from "@/components/ui/DateRangeFilter";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select, SelectOptions } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { ErrorState } from "@/components/feedback/ErrorState";
import { canManageDepartmentAssets } from "@/lib/constants";
import {
  firstDayOfMonthIso,
  formatDate,
  formatDateTime,
  formatNumber,
  todayIso,
} from "@/lib/format";

const EMPTY_FORM: RelevePayload = {
  investissement_id: 0,
  date_debut_periode: firstDayOfMonthIso(),
  date_fin_periode: todayIso(),
  compteur_debut: 0,
  compteur_fin: 0,
};

export function RelevesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageDepartmentAssets(user);

  const [page, setPage] = useState(1);
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });
  const [detailTarget, setDetailTarget] = useState<ReleveCompteur | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<RelevePayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.releves({
      page,
      date_debut: periode.from || undefined,
      date_fin: periode.to || undefined,
    }),
    queryFn: () =>
      relevesApi.list({
        page,
        date_debut: periode.from || undefined,
        date_fin: periode.to || undefined,
      }),
  });

  const investissementsQuery = useQuery({
    queryKey: queryKeys.investissements({ picker: true, releve: true }),
    queryFn: () => investissementsApi.list({ page_size: 100 }),
    enabled: modalOpen,
  });

  const mutation = useMutation({
    mutationFn: (payload: RelevePayload) => relevesApi.create(payload),
    onSuccess: async () => {
      toast.success("Relevé enregistré", "L'historique du compteur a été actualisé.");
      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["tracking"] });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    if (!form.investissement_id) {
      setErrors({ investissement_id: "Sélectionnez un équipement." });
      return;
    }
    if (form.date_fin_periode < form.date_debut_periode) {
      setErrors({ date_fin_periode: "La date de fin doit suivre la date de début." });
      return;
    }
    if (form.compteur_fin < form.compteur_debut) {
      setErrors({ compteur_fin: "Le compteur de fin doit être supérieur ou égal au début." });
      return;
    }
    mutation.mutate(form);
  };

  const investissementOptions =
    investissementsQuery.data?.results.map((investissement) => ({
      value: investissement.id,
      label: `${investissement.code_inventaire} · ${investissement.type_investissement.designation}`,
    })) ?? [];

  const columns: Column<ReleveCompteur>[] = [
    {
      key: "equipement",
      header: "Équipement",
      render: (row) => (
        <div>
          <p className="table__cell--strong mono">{row.investissement.code_inventaire}</p>
          <span className="table__sub">{row.investissement.type_investissement.designation}</span>
        </div>
      ),
    },
    {
      key: "periode",
      header: "Période",
      render: (row) => (
        <div>
          <p>
            {formatDate(row.date_debut_periode)} → {formatDate(row.date_fin_periode)}
          </p>
          <span className="table__sub">Relevé #{row.id}</span>
        </div>
      ),
    },
    {
      key: "compteurs",
      header: "Compteurs",
      align: "right",
      render: (row) => (
        <div>
          <p className="mono">
            {formatNumber(row.compteur_debut)} → {formatNumber(row.compteur_fin)}
          </p>
          <span className="table__sub">
            Unité : {row.investissement.type_investissement.unite_compteur}
          </span>
        </div>
      ),
    },
    {
      key: "consommation",
      header: "Consommation",
      align: "right",
      render: (row) => (
        <span className="badge badge--primary mono">{formatNumber(row.consommation)}</span>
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
            aria-label="Consulter le relevé"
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
        eyebrow="Suivi d'exploitation"
        title="Relevés de compteurs"
        subtitle="Consommation périodique des équipements (pages, heures, cycles…)."
        actions={
          canWrite ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Nouveau relevé
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="toolbar">
          <div className="toolbar__filters">
            <span className="help-text">
              Les relevés alimentent l'historique de consommation du parc.
            </span>
            <DateRangeFilter
              value={periode}
              onChange={(value) => {
                setPeriode(value);
                setPage(1);
              }}
            />
          </div>
          <span className="badge badge--primary">{query.data?.count ?? 0} relevé(s)</span>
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
            emptyTitle="Aucun relevé"
            emptyText="Enregistrez un premier relevé pour suivre la consommation des équipements."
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
        title="Nouveau relevé de compteur"
        subtitle="Les compteurs doivent être croissants sur la période."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={mutation.isPending}>
              Annuler
            </Button>
            <Button
              type="submit"
              form="releve-form"
              loading={mutation.isPending}
              icon={<Gauge size={16} />}
            >
              Enregistrer
            </Button>
          </>
        }
      >
        <form id="releve-form" onSubmit={handleSubmit}>
          {globalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{globalError}</span>
            </div>
          )}
          <div className="stack">
            <Field
              label="Équipement"
              htmlFor="investissement"
              required
              error={errors.investissement_id}
            >
              <Select
                id="investissement"
                value={form.investissement_id || ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    investissement_id: Number(event.target.value),
                  }))
                }
              >
                <option value="">Sélectionner un équipement…</option>
                <SelectOptions options={investissementOptions} />
              </Select>
            </Field>

            <div className="field-row">
              <Field
                label="Début de période"
                htmlFor="date_debut"
                required
                error={errors.date_debut_periode}
              >
                <Input
                  id="date_debut"
                  type="date"
                  value={form.date_debut_periode}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      date_debut_periode: event.target.value,
                    }))
                  }
                />
              </Field>
              <Field
                label="Fin de période"
                htmlFor="date_fin"
                required
                error={errors.date_fin_periode}
              >
                <Input
                  id="date_fin"
                  type="date"
                  value={form.date_fin_periode}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      date_fin_periode: event.target.value,
                    }))
                  }
                />
              </Field>
            </div>

            <div className="field-row">
              <Field
                label="Compteur début"
                htmlFor="compteur_debut"
                required
                error={errors.compteur_debut}
              >
                <Input
                  id="compteur_debut"
                  type="number"
                  min={0}
                  value={form.compteur_debut}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      compteur_debut: Number(event.target.value),
                    }))
                  }
                />
              </Field>
              <Field
                label="Compteur fin"
                htmlFor="compteur_fin"
                required
                error={errors.compteur_fin}
              >
                <Input
                  id="compteur_fin"
                  type="number"
                  min={0}
                  value={form.compteur_fin}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      compteur_fin: Number(event.target.value),
                    }))
                  }
                />
              </Field>
            </div>

            <div className="summary-box">
              Consommation calculée :{" "}
              <strong>{formatNumber(Math.max(0, form.compteur_fin - form.compteur_debut))}</strong>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title="Détail du relevé"
        subtitle={detailTarget ? `Relevé #${detailTarget.id}` : undefined}
        footer={
          <Button variant="ghost" onClick={() => setDetailTarget(null)}>
            Fermer
          </Button>
        }
      >
        {detailTarget && (
          <DetailGrid>
            <DetailItem
              label="Équipement"
              value={`${detailTarget.investissement.code_inventaire} · ${detailTarget.investissement.type_investissement.designation}`}
            />
            <DetailItem
              label="Période"
              value={`${formatDate(detailTarget.date_debut_periode)} → ${formatDate(
                detailTarget.date_fin_periode,
              )}`}
            />
            <DetailItem label="Compteur début" value={formatNumber(detailTarget.compteur_debut)} />
            <DetailItem label="Compteur fin" value={formatNumber(detailTarget.compteur_fin)} />
            <DetailItem label="Consommation" value={formatNumber(detailTarget.consommation)} />
            <DetailItem
              label="Unité"
              value={detailTarget.investissement.type_investissement.unite_compteur}
            />
            <DetailItem label="Enregistré le" value={formatDateTime(detailTarget.date_fin_periode)} />
          </DetailGrid>
        )}
      </Modal>
    </>
  );
}
