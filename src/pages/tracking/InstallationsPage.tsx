import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  Pencil,
  Plus,
  Printer,
  Radio,
  Wrench,
} from "lucide-react";
import { installationsApi } from "@/api/tracking";
import { consommablesApi, investissementsApi } from "@/api/catalog";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type {
  InstallationConsommable,
  InstallationEquipementPayload,
  InstallationPayload,
  Investissement,
  ResultatTestSNMP,
  TesterConnexionSNMPPayload,
  VersionSNMP,
} from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DateRangeFilter, type DateRangeValue } from "@/components/ui/DateRangeFilter";
import { Modal } from "@/components/ui/Modal";
import { Checkbox, Field, Input, Select, SelectOptions } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { Tabs } from "@/components/ui/Tabs";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { ErrorState } from "@/components/feedback/ErrorState";
import { SnmpMismatchWarning } from "@/components/snmp/SnmpMismatchWarning";
import {
  CATEGORIE_INVESTISSEMENT_LABELS,
  STATUT_INVESTISSEMENT_LABELS,
  STATUT_INVESTISSEMENT_TONES,
  canManageDepartmentAssets,
  canRetireConsommable,
} from "@/lib/constants";
import { formatDateTime, formatNumber } from "@/lib/format";

const EMPTY_FORM: InstallationPayload = {
  consommable_id: 0,
  investissement_id: 0,
  compteur_inv_debut: 0,
};

const EMPTY_EQUIPEMENT_FORM: InstallationEquipementPayload = {
  investissement_id: 0,
  adresse_ip: "",
  snmp_actif: false,
  snmp_port: 161,
  snmp_version: "v2c",
  snmp_community: "",
  snmp_oid_compteur: "",
};

function isEquipementInstalle(equipement: Investissement): boolean {
  return Boolean(equipement.adresse_ip || equipement.snmp_actif);
}

function buildEquipementForm(
  selected?: Investissement,
): InstallationEquipementPayload {
  if (!selected) return EMPTY_EQUIPEMENT_FORM;
  const dejaConfigure = isEquipementInstalle(selected);
  return {
    investissement_id: selected.id,
    adresse_ip: selected.adresse_ip ?? "",
    snmp_actif: dejaConfigure
      ? selected.snmp_actif
      : selected.type_investissement.categorie === "IMPRIMANTE",
    snmp_port: selected.snmp_port ?? 161,
    snmp_version: selected.snmp_version ?? "v2c",
    snmp_community: "",
    snmp_oid_compteur: selected.snmp_oid_compteur ?? "",
  };
}

export function InstallationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canInstall = canManageDepartmentAssets(user);
  const canRetire = canRetireConsommable(user);

  const [section, setSection] = useState<"equipements" | "consommables">(
    "equipements",
  );

  // Consommables state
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

  // Équipements state
  const [equipementFilter, setEquipementFilter] = useState("all");
  const [equipementSearch, setEquipementSearch] = useState("");
  const [equipementDetailTarget, setEquipementDetailTarget] =
    useState<Investissement | null>(null);
  const [equipementModalOpen, setEquipementModalOpen] = useState(false);
  const [editingEquipement, setEditingEquipement] =
    useState<Investissement | null>(null);
  const [equipementForm, setEquipementForm] =
    useState<InstallationEquipementPayload>(EMPTY_EQUIPEMENT_FORM);
  const [equipementErrors, setEquipementErrors] = useState<Record<string, string>>(
    {},
  );
  const [equipementGlobalError, setEquipementGlobalError] = useState<string | null>(
    null,
  );
  const [snmpTestResult, setSnmpTestResult] = useState<ResultatTestSNMP | null>(
    null,
  );
  const [testingRowId, setTestingRowId] = useState<number | null>(null);
  const [quickTestMismatch, setQuickTestMismatch] = useState<{
    equipement: Investissement;
    resultat: ResultatTestSNMP;
  } | null>(null);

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

  const equipementsQuery = useQuery({
    queryKey: queryKeys.investissements({
      picker: true,
      equipement: true,
      statut: "AFFECTE",
    }),
    queryFn: () =>
      investissementsApi.list({ statut: "AFFECTE", page_size: 100 }),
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
      setSection("consommables");
      await queryClient.invalidateQueries({ queryKey: ["tracking"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const equipementMutation = useMutation({
    mutationFn: (payload: InstallationEquipementPayload) =>
      installationsApi.installerEquipement(payload),
    onSuccess: async (updated) => {
      const etaitConfigure = selectedEquipement
        ? isEquipementInstalle(selectedEquipement)
        : false;
      toast.success(
        etaitConfigure ? "Installation modifiée" : "Équipement installé",
        `La configuration réseau de ${updated.code_inventaire} a été enregistrée.`,
      );
      setEquipementModalOpen(false);
      setEditingEquipement(null);
      setSnmpTestResult(null);
      setSection("equipements");
      if (equipementDetailTarget?.id === updated.id) {
        setEquipementDetailTarget(updated);
      }
      await queryClient.invalidateQueries({ queryKey: ["tracking"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: (error) => {
      setEquipementErrors(getFieldErrors(error));
      setEquipementGlobalError(getErrorMessage(error));
    },
  });

  const testSnmpMutation = useMutation({
    mutationFn: (payload: TesterConnexionSNMPPayload) =>
      installationsApi.testerSnmpEquipement(payload),
    onSuccess: (resultat) => {
      setSnmpTestResult(resultat);
    },
    onError: (error) => {
      setSnmpTestResult(null);
      setEquipementGlobalError(getErrorMessage(error));
    },
  });

  const quickTestMutation = useMutation({
    mutationFn: (equipement: Investissement) =>
      installationsApi.testerSnmpEquipement({
        investissement_id: equipement.id,
      }),
    onMutate: (equipement) => {
      setTestingRowId(equipement.id);
    },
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
      } else if (
        resultat.code_erreur === "numero_serie_incoherent" &&
        resultat.numero_serie_lu &&
        resultat.numero_serie_attendu
      ) {
        setQuickTestMismatch({ equipement, resultat });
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
    onSettled: () => {
      setTestingRowId(null);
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

  const allEquipements = equipementsQuery.data?.results ?? [];

  const selectedEquipement = useMemo(() => {
    if (editingEquipement && editingEquipement.id === equipementForm.investissement_id) {
      return editingEquipement;
    }
    return allEquipements.find(
      (investissement) => investissement.id === equipementForm.investissement_id,
    );
  }, [allEquipements, editingEquipement, equipementForm.investissement_id]);

  const filteredEquipements = useMemo(() => {
    const term = equipementSearch.trim().toLowerCase();
    return allEquipements.filter((item) => {
      if (equipementFilter === "installed" && !isEquipementInstalle(item)) {
        return false;
      }
      if (equipementFilter === "snmp" && !item.snmp_actif) {
        return false;
      }
      if (equipementFilter === "pending" && isEquipementInstalle(item)) {
        return false;
      }
      if (!term) return true;
      return (
        item.code_inventaire.toLowerCase().includes(term) ||
        (item.numero_serie ?? "").toLowerCase().includes(term) ||
        (item.adresse_ip ?? "").toLowerCase().includes(term) ||
        item.type_investissement.designation.toLowerCase().includes(term) ||
        item.type_investissement.marque.toLowerCase().includes(term) ||
        (item.departement_actuel?.nom_departement ?? "")
          .toLowerCase()
          .includes(term)
      );
    });
  }, [allEquipements, equipementFilter, equipementSearch]);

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

  const openEquipement = (target?: Investissement) => {
    setEditingEquipement(target ?? null);
    setEquipementForm(buildEquipementForm(target));
    setEquipementErrors({});
    setEquipementGlobalError(null);
    setSnmpTestResult(null);
    setEquipementModalOpen(true);
  };

  const updateEquipementField = <K extends keyof InstallationEquipementPayload>(
    key: K,
    value: InstallationEquipementPayload[K],
  ) => {
    setEquipementForm((current) => ({ ...current, [key]: value }));
    setSnmpTestResult(null);
    setEquipementGlobalError(null);
    setEquipementErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleEquipementChange = (investissementId: number) => {
    const selected = allEquipements.find(
      (investissement) => investissement.id === investissementId,
    );
    setEquipementForm(buildEquipementForm(selected));
    setEquipementErrors({});
    setEquipementGlobalError(null);
    setSnmpTestResult(null);
  };

  const handleTestSnmp = () => {
    setEquipementErrors({});
    setEquipementGlobalError(null);
    if (!equipementForm.investissement_id) {
      setEquipementErrors({
        investissement_id: "Sélectionnez d'abord un équipement.",
      });
      return;
    }
    if (!equipementForm.adresse_ip?.trim()) {
      setEquipementErrors({
        adresse_ip: "Renseignez l'adresse IP avant de tester la connexion SNMP.",
      });
      return;
    }

    const payload: TesterConnexionSNMPPayload = {
      investissement_id: equipementForm.investissement_id,
      adresse_ip: equipementForm.adresse_ip.trim(),
      snmp_port: equipementForm.snmp_port || 161,
      snmp_version: equipementForm.snmp_version,
      snmp_oid_compteur: equipementForm.snmp_oid_compteur?.trim() || "",
    };
    if (equipementForm.snmp_community?.trim()) {
      payload.snmp_community = equipementForm.snmp_community.trim();
    }
    testSnmpMutation.mutate(payload);
  };

  const handleEquipementSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEquipementErrors({});
    setEquipementGlobalError(null);
    if (!equipementForm.investissement_id) {
      setEquipementErrors({
        investissement_id: "Sélectionnez l'équipement à installer.",
      });
      return;
    }
    if (equipementForm.snmp_actif && !equipementForm.adresse_ip?.trim()) {
      setEquipementErrors({
        adresse_ip:
          "Renseignez l'adresse IP statique pour activer la supervision SNMP.",
      });
      return;
    }

    const payload: InstallationEquipementPayload = {
      ...equipementForm,
      adresse_ip: equipementForm.adresse_ip?.trim() || null,
      snmp_port: equipementForm.snmp_port || 161,
      snmp_oid_compteur: equipementForm.snmp_oid_compteur?.trim() || "",
    };
    if (!equipementForm.snmp_community?.trim()) {
      delete payload.snmp_community;
    } else {
      payload.snmp_community = equipementForm.snmp_community.trim();
    }
    equipementMutation.mutate(payload);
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

  const equipementOptions = allEquipements.map((investissement) => {
    const categorieLabel =
      CATEGORIE_INVESTISSEMENT_LABELS[
        investissement.type_investissement.categorie
      ] ?? investissement.type_investissement.categorie;
    const statusParts = [categorieLabel];
    if (investissement.adresse_ip) {
      statusParts.push(investissement.adresse_ip);
    }
    if (investissement.snmp_actif) {
      statusParts.push("SNMP");
    } else if (!investissement.adresse_ip) {
      statusParts.push("À installer");
    }
    return {
      value: investissement.id,
      label: `${investissement.code_inventaire} · ${investissement.type_investissement.designation} (${statusParts.join(" · ")})`,
    };
  });

  const equipementColumns: Column<Investissement>[] = [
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
            {CATEGORIE_INVESTISSEMENT_LABELS[row.type_investissement.categorie] ??
              row.type_investissement.categorie}{" "}
            · {row.type_investissement.marque}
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
              onClick={() => setEquipementDetailTarget(row)}
              title="Consulter l'installation"
              aria-label={`Consulter l'installation de ${row.code_inventaire}`}
            >
              <Eye size={16} />
            </button>
            {canInstall && row.snmp_actif && row.adresse_ip && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => quickTestMutation.mutate(row)}
                disabled={testingRowId === row.id}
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
                onClick={() => openEquipement(row)}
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

  const isEditingSelected = Boolean(
    selectedEquipement && isEquipementInstalle(selectedEquipement),
  );
  const selectedIsPrinter =
    selectedEquipement?.type_investissement.categorie === "IMPRIMANTE";

  return (
    <>
      <PageHeader
        eyebrow="Suivi d'exploitation"
        title="Installations"
        subtitle="Installation et modification réseau/SNMP des équipements, et pose/retrait des consommables."
        actions={
          canInstall ? (
            <>
              <Button
                variant="secondary"
                icon={<Printer size={17} />}
                onClick={() => openEquipement()}
              >
                Installer un équipement
              </Button>
              <Button icon={<Plus size={17} />} onClick={openCreate}>
                Installer un consommable
              </Button>
            </>
          ) : undefined
        }
      />

      <div style={{ marginBottom: 16 }}>
        <Tabs
          options={[
            { value: "equipements", label: "Équipements (Réseau & SNMP)" },
            { value: "consommables", label: "Consommables" },
          ]}
          value={section}
          onChange={(value) => setSection(value as "equipements" | "consommables")}
        />
      </div>

      {section === "equipements" ? (
        <Card>
          <div className="toolbar">
            <div className="toolbar__filters">
              <Tabs
                options={[
                  { value: "all", label: "Tous" },
                  { value: "installed", label: "Installés" },
                  { value: "snmp", label: "SNMP actif" },
                  { value: "pending", label: "À installer" },
                ]}
                value={equipementFilter}
                onChange={setEquipementFilter}
              />
              <SearchInput
                value={equipementSearch}
                onChange={setEquipementSearch}
                placeholder="Code, N/S, IP, modèle…"
              />
            </div>
            <span className="badge badge--primary">
              {filteredEquipements.length} équipement(s)
            </span>
          </div>

          {equipementsQuery.isError ? (
            <div style={{ padding: 20 }}>
              <ErrorState error={equipementsQuery.error} />
            </div>
          ) : (
            <DataTable
              columns={equipementColumns}
              rows={filteredEquipements}
              rowKey={(row) => row.id}
              isLoading={equipementsQuery.isLoading}
              emptyTitle="Aucun équipement affecté"
              emptyText="Les équipements affectés à un département apparaîtront ici pour configurer leur réseau et leur supervision SNMP."
            />
          )}
        </Card>
      ) : (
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
      )}

      <Modal
        open={equipementModalOpen}
        onClose={() => {
          setEquipementModalOpen(false);
          setEditingEquipement(null);
        }}
        title={
          isEditingSelected
            ? "Modifier l'installation de l'équipement"
            : "Installer un équipement"
        }
        subtitle={
          selectedEquipement
            ? `${selectedEquipement.code_inventaire} · Ajustez l'adresse IP réseau et la supervision SNMP.`
            : "Attribuez son adresse IP statique et configurez la supervision SNMP si nécessaire."
        }
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setEquipementModalOpen(false);
                setEditingEquipement(null);
              }}
              disabled={equipementMutation.isPending}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              form="equipement-installation-form"
              loading={equipementMutation.isPending}
            >
              {isEditingSelected
                ? "Enregistrer les modifications"
                : "Enregistrer l'installation"}
            </Button>
          </>
        }
      >
        <form id="equipement-installation-form" onSubmit={handleEquipementSubmit}>
          {equipementGlobalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{equipementGlobalError}</span>
            </div>
          )}
          <div className="stack">
            <Field
              label="Équipement"
              htmlFor="equipement"
              required
              error={equipementErrors.investissement_id}
              hint={
                editingEquipement
                  ? `${editingEquipement.type_investissement.designation} · ${editingEquipement.departement_actuel?.nom_departement ?? "Magasin IT"}`
                  : "Seuls les équipements affectés à votre périmètre sont proposés."
              }
            >
              <Select
                id="equipement"
                value={equipementForm.investissement_id || ""}
                onChange={(event) =>
                  handleEquipementChange(Number(event.target.value))
                }
                disabled={equipementsQuery.isLoading || editingEquipement !== null}
              >
                <option value="">Sélectionner un équipement…</option>
                <SelectOptions options={equipementOptions} />
              </Select>
            </Field>

            {equipementsQuery.isSuccess && allEquipements.length === 0 && (
              <div className="summary-box summary-box--danger">
                <span>
                  Aucun équipement affecté dans votre périmètre. Affectez d'abord
                  l'équipement depuis la rubrique Affectations.
                </span>
              </div>
            )}

            <Field
              label="Adresse IP"
              htmlFor="equipement_ip"
              required={equipementForm.snmp_actif}
              error={equipementErrors.adresse_ip}
              hint={
                isEditingSelected
                  ? "Modifiez l'adresse IP en cas de changement de réseau ou videz-la pour la retirer."
                  : "L'adresse IP doit être statique et unique dans le parc."
              }
            >
              <Input
                id="equipement_ip"
                value={equipementForm.adresse_ip ?? ""}
                placeholder="192.168.10.24"
                onChange={(event) =>
                  updateEquipementField("adresse_ip", event.target.value)
                }
              />
            </Field>

            <div className="snmp-panel">
              <div className="snmp-panel__head">
                <div>
                  <p className="snmp-panel__title">
                    <Radio size={15} /> Supervision SNMP
                  </p>
                  <span className="help-text">
                    {selectedIsPrinter
                      ? "Activez SNMP pour relever automatiquement le compteur et vérifier le numéro de série."
                      : "Activez SNMP pour les équipements compatibles (imprimantes, switches, onduleurs…)."}
                  </span>
                </div>
                <Checkbox
                  label="Activer la supervision SNMP"
                  checked={equipementForm.snmp_actif}
                  onChange={(event) =>
                    updateEquipementField("snmp_actif", event.target.checked)
                  }
                />
              </div>

              {equipementForm.snmp_actif && (
                <>
                  <div className="field-row">
                    <Field
                      label="Port SNMP"
                      htmlFor="equipement_snmp_port"
                      error={equipementErrors.snmp_port}
                    >
                      <Input
                        id="equipement_snmp_port"
                        type="number"
                        min={1}
                        max={65535}
                        value={equipementForm.snmp_port}
                        onChange={(event) =>
                          updateEquipementField("snmp_port", Number(event.target.value))
                        }
                      />
                    </Field>
                    <Field
                      label="Version SNMP"
                      htmlFor="equipement_snmp_version"
                      error={equipementErrors.snmp_version}
                    >
                      <Select
                        id="equipement_snmp_version"
                        value={equipementForm.snmp_version}
                        onChange={(event) =>
                          updateEquipementField(
                            "snmp_version",
                            event.target.value as VersionSNMP,
                          )
                        }
                      >
                        <option value="v2c">v2c (communauté)</option>
                        <option value="v1">
                          v1 (communauté, équipements anciens)
                        </option>
                        <option value="v3" disabled>
                          v3 (bientôt pris en charge)
                        </option>
                      </Select>
                    </Field>
                  </div>

                  <div className="field-row">
                    <Field
                      label="Communauté SNMP"
                      htmlFor="equipement_snmp_community"
                      hint={
                        isEditingSelected
                          ? "Laisser vide pour conserver la communauté actuelle."
                          : "Laisser vide pour utiliser la communauté par défaut (public)."
                      }
                    >
                      <Input
                        id="equipement_snmp_community"
                        type="password"
                        autoComplete="off"
                        value={equipementForm.snmp_community ?? ""}
                        onChange={(event) =>
                          updateEquipementField("snmp_community", event.target.value)
                        }
                      />
                    </Field>
                    <Field
                      label="OID du compteur (optionnel)"
                      htmlFor="equipement_snmp_oid"
                      hint={
                        selectedIsPrinter
                          ? "Vide = OID standard Printer MIB (1.3.6.1.2.1.43.10.2.1.4.1.1)."
                          : "Facultatif : sans OID, le test interroge MIB-II (sysDescr / sysName)."
                      }
                    >
                      <Input
                        id="equipement_snmp_oid"
                        value={equipementForm.snmp_oid_compteur ?? ""}
                        placeholder={
                          selectedIsPrinter
                            ? "1.3.6.1.2.1.43.10.2.1.4.1.1"
                            : "1.3.6.1.2.1.1.1.0"
                        }
                        onChange={(event) =>
                          updateEquipementField("snmp_oid_compteur", event.target.value)
                        }
                      />
                    </Field>
                  </div>

                  <div className="snmp-panel__actions">
                    <span className="help-text">
                      Vérifiez que l'équipement communique en SNMP avant d'enregistrer.
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={<Radio size={15} />}
                      loading={testSnmpMutation.isPending}
                      disabled={!equipementForm.investissement_id}
                      onClick={handleTestSnmp}
                    >
                      Tester la connexion SNMP
                    </Button>
                  </div>

                  {snmpTestResult && snmpTestResult.statut === "SUCCES" && (
                    <div className="summary-box summary-box--success">
                      <strong>Connexion SNMP établie</strong> ({snmpTestResult.duree_ms} ms)
                      {" — "}
                      {snmpTestResult.message}
                      {snmpTestResult.compteur !== null && (
                        <>
                          {" · "}Compteur lu :{" "}
                          <strong>{formatNumber(snmpTestResult.compteur)}</strong>
                        </>
                      )}
                      {snmpTestResult.numero_serie_lu && (
                        <>
                          {" · "}N/S lu :{" "}
                          <span className="mono">{snmpTestResult.numero_serie_lu}</span>
                        </>
                      )}
                      {(snmpTestResult.sys_name || snmpTestResult.sys_descr) && (
                        <>
                          {" · "}Réponse :{" "}
                          <span>
                            {snmpTestResult.sys_name || snmpTestResult.sys_descr}
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  {snmpTestResult &&
                    snmpTestResult.statut === "ECHEC" &&
                    snmpTestResult.code_erreur === "numero_serie_incoherent" &&
                    snmpTestResult.numero_serie_lu &&
                    snmpTestResult.numero_serie_attendu && (
                      <SnmpMismatchWarning
                        equipementId={equipementForm.investissement_id}
                        codeInventaire={
                          selectedEquipement?.code_inventaire ??
                          editingEquipement?.code_inventaire
                        }
                        numeroSerieLu={snmpTestResult.numero_serie_lu}
                        numeroSerieAttendu={snmpTestResult.numero_serie_attendu}
                        adresseIp={
                          equipementForm.adresse_ip ||
                          selectedEquipement?.adresse_ip
                        }
                        message={snmpTestResult.message}
                        onCorrected={() => setSnmpTestResult(null)}
                        onIpChanged={() => setSnmpTestResult(null)}
                      />
                    )}

                  {snmpTestResult &&
                    snmpTestResult.statut === "ECHEC" &&
                    snmpTestResult.code_erreur !== "numero_serie_incoherent" && (
                      <div className="summary-box summary-box--danger" role="alert">
                        <strong>Échec du test SNMP</strong> ({snmpTestResult.duree_ms} ms)
                        {" — "}
                        {snmpTestResult.message}
                      </div>
                    )}
                </>
              )}
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={quickTestMismatch !== null}
        onClose={() => setQuickTestMismatch(null)}
        title="Test SNMP — incohérence de numéro de série"
        subtitle={quickTestMismatch?.equipement.code_inventaire}
        footer={
          <Button variant="ghost" onClick={() => setQuickTestMismatch(null)}>
            Fermer
          </Button>
        }
      >
        {quickTestMismatch && (
          <SnmpMismatchWarning
            equipementId={quickTestMismatch.equipement.id}
            codeInventaire={quickTestMismatch.equipement.code_inventaire}
            numeroSerieLu={quickTestMismatch.resultat.numero_serie_lu}
            numeroSerieAttendu={quickTestMismatch.resultat.numero_serie_attendu}
            adresseIp={quickTestMismatch.equipement.adresse_ip}
            message={quickTestMismatch.resultat.message}
            onCorrected={() => setQuickTestMismatch(null)}
            onIpChanged={() => setQuickTestMismatch(null)}
          />
        )}
      </Modal>

      <Modal
        open={equipementDetailTarget !== null}
        onClose={() => setEquipementDetailTarget(null)}
        title="Installation de l'équipement"
        subtitle={equipementDetailTarget?.code_inventaire}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setEquipementDetailTarget(null)}
            >
              Fermer
            </Button>
            {canInstall &&
              equipementDetailTarget?.snmp_actif &&
              equipementDetailTarget?.adresse_ip && (
                <Button
                  variant="secondary"
                  icon={<Radio size={15} />}
                  loading={testingRowId === equipementDetailTarget.id}
                  onClick={() => quickTestMutation.mutate(equipementDetailTarget)}
                >
                  Tester SNMP
                </Button>
              )}
            {canInstall && equipementDetailTarget && (
              <Button
                icon={<Pencil size={15} />}
                onClick={() => {
                  const target = equipementDetailTarget;
                  setEquipementDetailTarget(null);
                  openEquipement(target);
                }}
              >
                {isEquipementInstalle(equipementDetailTarget)
                  ? "Modifier l'installation"
                  : "Installer l'équipement"}
              </Button>
            )}
          </>
        }
      >
        {equipementDetailTarget && (
          <DetailGrid>
            <DetailItem
              label="Code inventaire"
              value={<span className="mono">{equipementDetailTarget.code_inventaire}</span>}
            />
            <DetailItem
              label="Numéro de série"
              value={equipementDetailTarget.numero_serie ?? "—"}
            />
            <DetailItem
              label="Modèle"
              value={equipementDetailTarget.type_investissement.designation}
            />
            <DetailItem
              label="Catégorie"
              value={
                CATEGORIE_INVESTISSEMENT_LABELS[
                  equipementDetailTarget.type_investissement.categorie
                ] ?? equipementDetailTarget.type_investissement.categorie
              }
            />
            <DetailItem
              label="Département"
              value={
                equipementDetailTarget.departement_actuel?.nom_departement ??
                "Magasin IT"
              }
            />
            <DetailItem
              label="Statut équipement"
              value={
                <Badge
                  tone={STATUT_INVESTISSEMENT_TONES[equipementDetailTarget.statut]}
                  dot
                >
                  {STATUT_INVESTISSEMENT_LABELS[equipementDetailTarget.statut]}
                </Badge>
              }
            />
            <DetailItem
              label="Adresse IP"
              value={
                equipementDetailTarget.adresse_ip ? (
                  <span className="mono">{equipementDetailTarget.adresse_ip}</span>
                ) : (
                  "Non attribuée"
                )
              }
            />
            <DetailItem
              label="Supervision SNMP"
              value={
                <Badge
                  tone={equipementDetailTarget.snmp_actif ? "success" : "neutral"}
                  dot
                >
                  {equipementDetailTarget.snmp_actif ? "Activée" : "Désactivée"}
                </Badge>
              }
            />
            {equipementDetailTarget.snmp_actif && (
              <>
                <DetailItem
                  label="Version / port"
                  value={`${equipementDetailTarget.snmp_version} · port ${equipementDetailTarget.snmp_port}`}
                />
                <DetailItem
                  label="OID configuré"
                  value={
                    equipementDetailTarget.snmp_oid_compteur ||
                    (equipementDetailTarget.type_investissement.categorie ===
                    "IMPRIMANTE"
                      ? "Standard Printer MIB"
                      : "Standard MIB-II")
                  }
                />
              </>
            )}
          </DetailGrid>
        )}
      </Modal>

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
