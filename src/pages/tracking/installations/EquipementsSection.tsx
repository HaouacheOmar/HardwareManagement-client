import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Eye, Pencil, Printer, Radio } from "lucide-react";
import { installationsApi } from "@/api/tracking";
import { investissementsApi } from "@/api/catalog";
import { getErrorMessage } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { Investissement, ResultatTestSNMP } from "@/api/types";
import { useToast } from "@/contexts/ToastContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { Column } from "@/components/ui/DataTable";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { Modal } from "@/components/ui/Modal";
import { QueryTable } from "@/components/ui/QueryTable";
import { SearchInput } from "@/components/ui/SearchInput";
import { Tabs } from "@/components/ui/Tabs";
import { SnmpMismatchWarning } from "@/components/snmp/SnmpMismatchWarning";
import {
  STATUT_INVESTISSEMENT_LABELS,
  STATUT_INVESTISSEMENT_TONES,
} from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import {
  categorieLabel,
  isEquipementInstalle,
  isImprimante,
  isSerieIncoherente,
} from "./equipement";

/** Liste des équipements affectés, avec leur réseau et leur test SNMP. */
export function EquipementsSection({
  canInstall,
  onEdit,
}: {
  canInstall: boolean;
  onEdit: (equipement: Investissement) => void;
}) {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [reseau, setReseau] = useState("all");
  const [search, setSearch] = useState("");
  const [detailTarget, setDetailTarget] = useState<Investissement | null>(null);
  const [mismatch, setMismatch] = useState<{
    equipement: Investissement;
    resultat: ResultatTestSNMP;
  } | null>(null);

  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const params = {
    page,
    statut: "AFFECTE",
    reseau: reseau === "all" ? undefined : reseau,
    search: debouncedSearch || undefined,
  };
  const query = useQuery({
    queryKey: queryKeys.investissements(params),
    queryFn: () => investissementsApi.list(params),
  });

  const testMutation = useMutation({
    mutationFn: (equipement: Investissement) =>
      installationsApi.testerSnmpEquipement({
        investissement_id: equipement.id,
      }),
    onSuccess: (resultat, equipement) => {
      if (resultat.statut === "SUCCES") {
        const details: string[] = [];
        if (resultat.compteur !== null) {
          details.push(`compteur : ${formatNumber(resultat.compteur)}`);
        }
        if (resultat.sys_name) {
          details.push(resultat.sys_name);
        }
        const suffix = details.length > 0 ? ` (${details.join(" · ")})` : "";
        toast.success(
          `SNMP OK · ${equipement.code_inventaire}`,
          `Réponse en ${resultat.duree_ms} ms${suffix}.`,
        );
      } else if (isSerieIncoherente(resultat)) {
        setMismatch({ equipement, resultat });
      } else {
        toast.error(
          `Échec SNMP · ${equipement.code_inventaire}`,
          resultat.message || "L'équipement ne répond pas en SNMP.",
        );
      }
    },
    onError: (error, equipement) => {
      toast.error(
        `Échec SNMP · ${equipement.code_inventaire}`,
        getErrorMessage(error),
      );
    },
  });

  const isTesting = (equipement: Investissement) =>
    testMutation.isPending && testMutation.variables.id === equipement.id;

  const columns: Column<Investissement>[] = [
    {
      key: "equipement",
      header: "Équipement",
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
      key: "modele",
      header: "Modèle",
      render: (row) => (
        <div>
          <p>{row.type_investissement.designation}</p>
          <span className="table__sub">
            {categorieLabel(row)} · {row.type_investissement.marque}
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
      key: "ip",
      header: "Adresse IP",
      render: (row) =>
        row.adresse_ip ? (
          <span className="mono">{row.adresse_ip}</span>
        ) : (
          <span className="text-muted">Non attribuée</span>
        ),
    },
    {
      key: "snmp",
      header: "Supervision SNMP",
      render: (row) => {
        if (row.snmp_actif) {
          return (
            <Badge tone="success" dot>
              SNMP {row.snmp_version} · :{row.snmp_port}
            </Badge>
          );
        }
        if (row.adresse_ip) {
          return <Badge tone="neutral">IP sans SNMP</Badge>;
        }
        return <Badge tone="warning">À installer</Badge>;
      },
    },
    {
      key: "actions",
      header: "",
      align: "right",
      className: "table__cell--actions",
      render: (row) => {
        const installe = isEquipementInstalle(row);
        return (
          <div className="table-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setDetailTarget(row)}
              title="Consulter l'installation"
              aria-label={`Consulter l'installation de ${row.code_inventaire}`}
            >
              <Eye size={16} />
            </button>
            {canInstall && row.snmp_actif && row.adresse_ip && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => testMutation.mutate(row)}
                disabled={isTesting(row)}
                title="Tester la connexion SNMP"
                aria-label={`Tester la connexion SNMP de ${row.code_inventaire}`}
              >
                <Radio size={16} />
              </button>
            )}
            {canInstall && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => onEdit(row)}
                title={installe ? "Modifier l'installation" : "Installer l'équipement"}
                aria-label={
                  installe
                    ? `Modifier l'installation de ${row.code_inventaire}`
                    : `Installer ${row.code_inventaire}`
                }
              >
                {installe ? <Pencil size={16} /> : <Printer size={16} />}
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <Card>
      <div className="toolbar">
        <div className="toolbar__filters">
          <Tabs
            options={[
              { value: "all", label: "Tous" },
              { value: "installe", label: "Installés" },
              { value: "snmp", label: "SNMP actif" },
              { value: "a_installer", label: "À installer" },
            ]}
            value={reseau}
            onChange={(value) => {
              setReseau(value);
              setPage(1);
            }}
          />
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Code, N/S, IP, modèle…"
          />
        </div>
        <span className="badge badge--primary">
          {query.data?.count ?? 0} équipement(s)
        </span>
      </div>

      <QueryTable
        query={query}
        columns={columns}
        emptyTitle="Aucun équipement affecté"
        emptyText="Les équipements affectés à un département apparaîtront ici pour configurer leur réseau et leur supervision SNMP."
        onPageChange={setPage}
      />

      {mismatch && (
        <Modal
          open
          onClose={() => setMismatch(null)}
          title="Test SNMP — incohérence de numéro de série"
          subtitle={mismatch.equipement.code_inventaire}
          footer={
            <Button variant="ghost" onClick={() => setMismatch(null)}>
              Fermer
            </Button>
          }
        >
          <SnmpMismatchWarning
            equipementId={mismatch.equipement.id}
            codeInventaire={mismatch.equipement.code_inventaire}
            numeroSerieLu={mismatch.resultat.numero_serie_lu}
            numeroSerieAttendu={mismatch.resultat.numero_serie_attendu}
            adresseIp={mismatch.equipement.adresse_ip}
            message={mismatch.resultat.message}
            onCorrected={() => setMismatch(null)}
            onIpChanged={() => setMismatch(null)}
          />
        </Modal>
      )}

      {detailTarget && (
        <Modal
          open
          onClose={() => setDetailTarget(null)}
          title="Installation de l'équipement"
          subtitle={detailTarget.code_inventaire}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDetailTarget(null)}>
                Fermer
              </Button>
              {canInstall && detailTarget.snmp_actif && detailTarget.adresse_ip && (
                <Button
                  variant="secondary"
                  icon={<Radio size={15} />}
                  loading={isTesting(detailTarget)}
                  onClick={() => testMutation.mutate(detailTarget)}
                >
                  Tester SNMP
                </Button>
              )}
              {canInstall && (
                <Button
                  icon={<Pencil size={15} />}
                  onClick={() => {
                    setDetailTarget(null);
                    onEdit(detailTarget);
                  }}
                >
                  {isEquipementInstalle(detailTarget)
                    ? "Modifier l'installation"
                    : "Installer l'équipement"}
                </Button>
              )}
            </>
          }
        >
          <EquipementDetail equipement={detailTarget} />
        </Modal>
      )}
    </Card>
  );
}

function EquipementDetail({ equipement }: { equipement: Investissement }) {
  return (
      <DetailGrid>
        <DetailItem
          label="Code inventaire"
          value={<span className="mono">{equipement.code_inventaire}</span>}
        />
        <DetailItem
          label="Numéro de série"
          value={equipement.numero_serie ?? "—"}
        />
        <DetailItem
          label="Modèle"
          value={equipement.type_investissement.designation}
        />
        <DetailItem
          label="Catégorie"
          value={categorieLabel(equipement)}
        />
        <DetailItem
          label="Département"
          value={
            equipement.departement_actuel?.nom_departement ??
            "Magasin IT"
          }
        />
        <DetailItem
          label="Statut équipement"
          value={
            <Badge
              tone={STATUT_INVESTISSEMENT_TONES[equipement.statut]}
              dot
            >
              {STATUT_INVESTISSEMENT_LABELS[equipement.statut]}
            </Badge>
          }
        />
        <DetailItem
          label="Adresse IP"
          value={
            equipement.adresse_ip ? (
              <span className="mono">{equipement.adresse_ip}</span>
            ) : (
              "Non attribuée"
            )
          }
        />
        <DetailItem
          label="Supervision SNMP"
          value={
            <Badge
              tone={equipement.snmp_actif ? "success" : "neutral"}
              dot
            >
              {equipement.snmp_actif ? "Activée" : "Désactivée"}
            </Badge>
          }
        />
        {equipement.snmp_actif && (
          <>
            <DetailItem
              label="Version / port"
              value={`${equipement.snmp_version} · port ${equipement.snmp_port}`}
            />
            <DetailItem
              label="OID configuré"
              value={
                equipement.snmp_oid_compteur ||
                (isImprimante(equipement)
                  ? "Standard Printer MIB"
                  : "Standard MIB-II")
              }
            />
          </>
        )}
      </DetailGrid>
  );
}
