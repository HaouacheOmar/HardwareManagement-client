import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Wrench } from "lucide-react";
import { installationsApi } from "@/api/tracking";
import { getErrorMessage } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { InstallationConsommable } from "@/api/types";
import { useToast } from "@/contexts/ToastContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { Column } from "@/components/ui/DataTable";
import { DateRangeFilter, type DateRangeValue } from "@/components/ui/DateRangeFilter";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { QueryTable } from "@/components/ui/QueryTable";
import { Tabs } from "@/components/ui/Tabs";
import { formatDateTime, formatNumber } from "@/lib/format";

/** Historique des consommables posés, avec leur retrait. */
export function ConsommablesSection({ canRetire }: { canRetire: boolean }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });
  const [detailTarget, setDetailTarget] = useState<InstallationConsommable | null>(null);
  const [retraitTarget, setRetraitTarget] = useState<InstallationConsommable | null>(null);
  const [compteurFin, setCompteurFin] = useState(0);

  const params = {
    page,
    actives: filter === "active" ? 1 : undefined,
    date_debut: periode.from || undefined,
    date_fin: periode.to || undefined,
  };
  const query = useQuery({
    queryKey: queryKeys.installations(params),
    queryFn: () => installationsApi.list(params),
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

        <QueryTable
          query={query}
          columns={columns}
          emptyTitle="Aucune installation"
          emptyText="Les consommables installés sur les équipements apparaîtront ici."
          onPageChange={setPage}
        />
      </Card>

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
