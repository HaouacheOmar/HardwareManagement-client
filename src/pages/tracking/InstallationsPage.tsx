import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Plus, Wrench } from "lucide-react";
import { installationsApi } from "@/api/tracking";
import { consommablesApi, investissementsApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { InstallationConsommable, InstallationPayload } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DateRangeFilter, type DateRangeValue } from "@/components/ui/DateRangeFilter";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select, SelectOptions } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { ErrorState } from "@/components/feedback/ErrorState";
import {
  canManageDepartmentAssets,
  canManageStock,
} from "@/lib/constants";
import { formatDateTime, formatNumber } from "@/lib/format";

const EMPTY_FORM: InstallationPayload = {
  consommable_id: 0,
  investissement_id: 0,
  compteur_inv_debut: 0,
};

export function InstallationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canInstall = canManageDepartmentAssets(user);
  const canRetire = canManageStock(user);

  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });
  const [detailTarget, setDetailTarget] = useState<InstallationConsommable | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [retraitTarget, setRetraitTarget] = useState<InstallationConsommable | null>(null);
  const [compteurFin, setCompteurFin] = useState(0);
  const [form, setForm] = useState<InstallationPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.installations({
      page,
      actives: filter === "active" ? 1 : undefined,
      date_debut: periode.from || undefined,
      date_fin: periode.to || undefined,
    }),
    queryFn: () =>
      installationsApi.list({
        page,
        actives: filter === "active" ? 1 : undefined,
        date_debut: periode.from || undefined,
        date_fin: periode.to || undefined,
      }),
  });

  const consommablesQuery = useQuery({
    queryKey: queryKeys.consommables({ picker: true, statut: "DOTE" }),
    queryFn: () => consommablesApi.list({ statut: "DOTE", page_size: 100 }),
    enabled: modalOpen,
  });

  const investissementsQuery = useQuery({
    queryKey: queryKeys.investissements({ picker: true, installation: true }),
    queryFn: () =>
      investissementsApi.list({ statut: "AFFECTE", page_size: 100 }),
    enabled: modalOpen,
  });

  const createMutation = useMutation({
    mutationFn: (payload: InstallationPayload) => installationsApi.create(payload),
    onSuccess: async () => {
      toast.success(
        "Consommable installé",
        "Le consommable est désormais monté sur l'équipement.",
      );
      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["tracking"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const retraitMutation = useMutation({
    mutationFn: () =>
      installationsApi.retirer(retraitTarget!.id, { compteur_inv_fin: compteurFin }),
    onSuccess: async () => {
      toast.success("Consommable retiré", "L'installation est désormais clôturée.");
      setRetraitTarget(null);
      await queryClient.invalidateQueries({ queryKey: ["tracking"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: (error) => toast.error("Retrait impossible", getErrorMessage(error)),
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
    if (!form.consommable_id) {
      setErrors({ consommable_id: "Sélectionnez le consommable à installer." });
      return;
    }
    if (!form.investissement_id) {
      setErrors({ investissement_id: "Sélectionnez l'équipement cible." });
      return;
    }
    createMutation.mutate(form);
  };

  const consommableOptions =
    consommablesQuery.data?.results.map((consommable) => ({
      value: consommable.id,
      label: consommable.code_barre_lot || `Pièce #${consommable.id}`,
      hint: consommable.type_consommable.designation,
    })) ?? [];

  const investissementOptions =
    investissementsQuery.data?.results.map((investissement) => ({
      value: investissement.id,
      label: `${investissement.code_inventaire} · ${investissement.type_investissement.designation}`,
    })) ?? [];

  const columns: Column<InstallationConsommable>[] = [
    {
      key: "consommable",
      header: "Consommable",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{row.consommable.type_consommable.designation}</p>
          <span className="table__sub mono">
            {row.consommable.code_barre_lot || `Pièce #${row.consommable.id}`}
          </span>
        </div>
      ),
    },
    {
      key: "equipement",
      header: "Équipement",
      render: (row) => (
        <div>
          <p className="mono">{row.investissement.code_inventaire}</p>
          <span className="table__sub">{row.investissement.type_investissement.designation}</span>
        </div>
      ),
    },
    {
      key: "periode",
      header: "Période",
      render: (row) => (
        <div>
          <p>{formatDateTime(row.date_installation)}</p>
          <span className="table__sub">
            {row.date_retrait ? `Retiré le ${formatDateTime(row.date_retrait)}` : "Toujours installé"}
          </span>
        </div>
      ),
    },
    {
      key: "compteur",
      header: "Compteurs",
      align: "right",
      render: (row) => (
        <div>
          <p className="mono">
            {formatNumber(row.compteur_inv_debut)} → {formatNumber(row.compteur_inv_fin)}
          </p>
          <span className="table__sub">Début → fin</span>
        </div>
      ),
    },
    {
      key: "statut",
      header: "État",
      render: (row) => (
        <Badge tone={row.est_active ? "success" : "neutral"} dot>
          {row.est_active ? "Active" : "Clôturée"}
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
            onClick={() => setDetailTarget(row)}
            title="Consulter"
            aria-label="Consulter l'installation"
          >
            <Eye size={16} />
          </button>
          {canRetire && row.est_active && (
            <button
              type="button"
              className="icon-btn icon-btn--danger"
              onClick={() => {
                setRetraitTarget(row);
                setCompteurFin(row.compteur_inv_debut);
              }}
              title="Retirer le consommable"
              aria-label="Retirer le consommable"
            >
              <Wrench size={16} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Suivi d'exploitation"
        title="Installations"
        subtitle="Pose et retrait des consommables sur les équipements du parc."
        actions={
          canInstall ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Installer un consommable
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="toolbar">
          <div className="toolbar__filters">
            <Tabs
              options={[
                { value: "all", label: "Toutes" },
                { value: "active", label: "Actives" },
              ]}
              value={filter}
              onChange={(value) => {
                setFilter(value);
                setPage(1);
              }}
            />
            <DateRangeFilter
              value={periode}
              onChange={(value) => {
                setPeriode(value);
                setPage(1);
              }}
            />
          </div>
          <span className="badge badge--primary">{query.data?.count ?? 0} installation(s)</span>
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
            emptyTitle="Aucune installation"
            emptyText="Les consommables installés sur les équipements apparaîtront ici."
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
        title="Installer un consommable"
        subtitle="La compatibilité modèle/consommable est contrôlée par le serveur."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={createMutation.isPending}>
              Annuler
            </Button>
            <Button type="submit" form="installation-form" loading={createMutation.isPending}>
              Enregistrer l'installation
            </Button>
          </>
        }
      >
        <form id="installation-form" onSubmit={handleSubmit}>
          {globalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{globalError}</span>
            </div>
          )}
          <div className="stack">
            <Field
              label="Consommable doté"
              htmlFor="consommable"
              required
              error={errors.consommable_id}
            >
              <Select
                id="consommable"
                value={form.consommable_id || ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    consommable_id: Number(event.target.value),
                  }))
                }
              >
                <option value="">Sélectionner une pièce…</option>
                <SelectOptions options={consommableOptions} />
              </Select>
            </Field>
            <Field
              label="Équipement cible"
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
            <Field
              label="Compteur de l'équipement au moment de la pose"
              htmlFor="compteur_debut"
              required
              error={errors.compteur_inv_debut}
            >
              <Input
                id="compteur_debut"
                type="number"
                min={0}
                value={form.compteur_inv_debut}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    compteur_inv_debut: Number(event.target.value),
                  }))
                }
              />
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={retraitTarget !== null}
        onClose={() => setRetraitTarget(null)}
        title="Retirer le consommable"
        subtitle={retraitTarget?.consommable.type_consommable.designation}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRetraitTarget(null)}>
              Annuler
            </Button>
            <Button
              variant="danger"
              onClick={() => retraitMutation.mutate()}
              loading={retraitMutation.isPending}
            >
              Confirmer le retrait
            </Button>
          </>
        }
      >
        <Field
          label="Compteur de l'équipement au retrait"
          htmlFor="compteur_fin"
          required
        >
          <Input
            id="compteur_fin"
            type="number"
            min={retraitTarget?.compteur_inv_debut ?? 0}
            value={compteurFin}
            onChange={(event) => setCompteurFin(Number(event.target.value))}
          />
        </Field>
      </Modal>

      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title="Fiche installation"
        subtitle={detailTarget?.investissement.code_inventaire}
        footer={
          <Button variant="ghost" onClick={() => setDetailTarget(null)}>
            Fermer
          </Button>
        }
      >
        {detailTarget && (
          <DetailGrid>
            <DetailItem
              label="Consommable"
              value={detailTarget.consommable.type_consommable.designation}
            />
            <DetailItem
              label="Code-barres / lot"
              value={detailTarget.consommable.code_barre_lot ?? "—"}
            />
            <DetailItem
              label="Équipement"
              value={`${detailTarget.investissement.code_inventaire} · ${detailTarget.investissement.type_investissement.designation}`}
            />
            <DetailItem label="Installé le" value={formatDateTime(detailTarget.date_installation)} />
            <DetailItem
              label="Retiré le"
              value={detailTarget.date_retrait ? formatDateTime(detailTarget.date_retrait) : "—"}
            />
            <DetailItem
              label="Compteur début"
              value={formatNumber(detailTarget.compteur_inv_debut)}
            />
            <DetailItem
              label="Compteur fin"
              value={formatNumber(detailTarget.compteur_inv_fin)}
            />
            <DetailItem
              label="État"
              value={
                <Badge tone={detailTarget.est_active ? "success" : "neutral"} dot>
                  {detailTarget.est_active ? "Active" : "Clôturée"}
                </Badge>
              }
            />
          </DetailGrid>
        )}
      </Modal>
    </>
  );
}
