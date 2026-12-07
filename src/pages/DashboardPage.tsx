import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Gauge,
  MonitorSmartphone,
  Package,
  PackageCheck,
  PackagePlus,
  RotateCcw,
  Users,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { queryKeys } from "@/api/queryKeys";
import { investissementsApi, consommablesApi, typesInvestissementApi, typesConsommableApi } from "@/api/catalog";
import { affectationsApi, dotationsApi, approvisionnementsApi } from "@/api/inventory";
import { installationsApi, retoursApi } from "@/api/tracking";
import {
  canManageStock,
  isAdminIt,
  isItDepartment,
} from "@/lib/constants";
import { formatDateTime, formatNumber } from "@/lib/format";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, LoadingBlock } from "@/components/ui/EmptyState";
import type { ReactNode } from "react";

interface Activity {
  id: string;
  title: string;
  meta: string;
  date: string;
  icon: ReactNode;
}

export function DashboardPage() {
  const { user } = useAuth();
  const it = isItDepartment(user);
  const stockManager = canManageStock(user);
  const admin = isAdminIt(user);

  const investissementsQuery = useQuery({
    queryKey: queryKeys.investissements({ page_size: 1 }),
    queryFn: () => investissementsApi.list({ page_size: 1 }),
  });
  const consommablesQuery = useQuery({
    queryKey: queryKeys.consommables({ page_size: 1 }),
    queryFn: () => consommablesApi.list({ page_size: 1 }),
  });
  const typesInvQuery = useQuery({
    queryKey: queryKeys.typesInvestissement({ page_size: 100 }),
    queryFn: () => typesInvestissementApi.list({ page_size: 100 }),
    enabled: it,
  });
  const typesConsQuery = useQuery({
    queryKey: queryKeys.typesConsommable({ page_size: 100 }),
    queryFn: () => typesConsommableApi.list({ page_size: 100 }),
    enabled: it,
  });
  const installationsQuery = useQuery({
    queryKey: queryKeys.installations({ actives: 1, page_size: 1 }),
    queryFn: () => installationsApi.list({ actives: 1, page_size: 1 }),
  });
  const retoursQuery = useQuery({
    queryKey: queryKeys.retours({ page_size: 100 }),
    queryFn: () => retoursApi.list({ page_size: 100 }),
  });
  const affectationsRecentQuery = useQuery({
    queryKey: queryKeys.affectations({ page_size: 3 }),
    queryFn: () => affectationsApi.list({ page_size: 3 }),
  });
  const dotationsRecentQuery = useQuery({
    queryKey: queryKeys.dotations({ page_size: 3 }),
    queryFn: () => dotationsApi.list({ page_size: 3 }),
  });
  const retoursRecentQuery = useQuery({
    queryKey: queryKeys.retours({ page_size: 3 }),
    queryFn: () => retoursApi.list({ page_size: 3 }),
  });
  const approsQuery = useQuery({
    queryKey: queryKeys.approvisionnements({ page_size: 3 }),
    queryFn: () => approvisionnementsApi.list({ page_size: 3 }),
    enabled: it,
  });

  const pendingReturns =
    retoursQuery.data?.results.filter((retour) => !retour.est_traite).length ??
    0;

  const lowStock = [
    ...(typesInvQuery.data?.results
      .filter((type) => type.est_en_alerte)
      .map((type) => ({
        id: `inv-${type.id}`,
        label: type.designation,
        detail: `${type.quantite_stock_actuelle} en stock · seuil ${type.seuil_alerte}`,
      })) ?? []),
    ...(typesConsQuery.data?.results
      .filter((type) => type.est_en_alerte)
      .map((type) => ({
        id: `cons-${type.id}`,
        label: type.designation,
        detail: `${type.quantite_stock_actuelle} en stock · seuil ${type.seuil_alerte}`,
      })) ?? []),
  ].slice(0, 5);

  const activities: Activity[] = [
    ...(approsQuery.data?.results.map((item) => ({
      id: `app-${item.id}`,
      title: `${item.type_mouvement_display} · ${
        item.type_consommable?.designation ??
        item.type_investissement?.designation ??
        "Mouvement"
      }`,
      meta: `${item.quantite_ajoutee} unité(s) · ${item.employe_operateur.nom_complet}`,
      date: item.date_mouvement,
      icon: <PackagePlus size={17} />,
    })) ?? []),
    ...(affectationsRecentQuery.data?.results.map((item) => ({
      id: `aff-${item.id}`,
      title: `Affectation vers ${item.dept_destinataire.nom_departement}`,
      meta: `${item.lignes.length} équipement(s) · ${item.employe_transmetteur.nom_complet}`,
      date: item.date_affectation,
      icon: <ArrowRightLeft size={17} />,
    })) ?? []),
    ...(dotationsRecentQuery.data?.results.map((item) => ({
      id: `dot-${item.id}`,
      title: `Dotation vers ${item.dept_destinataire.nom_departement}`,
      meta: `${item.lignes.length} ligne(s) · ${item.employe_transmetteur.nom_complet}`,
      date: item.date_dotation,
      icon: <PackageCheck size={17} />,
    })) ?? []),
    ...(retoursRecentQuery.data?.results.map((item) => ({
      id: `ret-${item.id}`,
      title: `Retour · ${item.type_consommable.designation}`,
      meta: `${item.departement_retour.nom_departement} · ${
        item.est_traite ? "Diagnostiqué" : "En attente de diagnostic"
      }`,
      date: item.date_retour,
      icon: <RotateCcw size={17} />,
    })) ?? []),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 6);

  const activityLoading =
    affectationsRecentQuery.isLoading ||
    dotationsRecentQuery.isLoading ||
    retoursRecentQuery.isLoading ||
    (it && approsQuery.isLoading);

  const today = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const quickActions = stockManager
    ? [
        {
          to: "/mouvements/approvisionnements",
          label: "Approvisionner",
          icon: <PackagePlus size={17} />,
        },
        {
          to: "/mouvements/affectations",
          label: "Affecter un équipement",
          icon: <ArrowRightLeft size={17} />,
        },
        {
          to: "/mouvements/dotations",
          label: "Créer une dotation",
          icon: <PackageCheck size={17} />,
        },
        {
          to: "/suivi/installations",
          label: "Installer un consommable",
          icon: <Wrench size={17} />,
        },
      ]
    : admin
      ? [
          {
            to: "/organisation/employes",
            label: "Gérer les employés",
            icon: <Users size={17} />,
          },
          {
            to: "/organisation/departements",
            label: "Gérer les départements",
            icon: <ArrowRightLeft size={17} />,
          },
          {
            to: "/catalogue/types-equipements",
            label: "Catalogue équipements",
            icon: <MonitorSmartphone size={17} />,
          },
          {
            to: "/suivi/retours",
            label: "Contrôler les retours",
            icon: <RotateCcw size={17} />,
          },
        ]
      : [
          {
            to: "/suivi/installations",
            label: "Installer un consommable",
            icon: <Wrench size={17} />,
          },
          {
            to: "/suivi/releves",
            label: "Saisir un relevé",
            icon: <Gauge size={17} />,
          },
          {
            to: "/suivi/retours",
            label: "Déclarer un retour",
            icon: <RotateCcw size={17} />,
          },
        ];

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`Bonjour, ${user?.prenom ?? ""}`}
        subtitle={
          stockManager
            ? "Voici l'état du parc, des stocks et des dossiers en attente."
            : "Voici une synthèse des équipements et des mouvements de votre périmètre."
        }
        actions={
          stockManager ? (
            <Link to="/mouvements/approvisionnements">
              <span className="btn btn--primary">
                <PackagePlus size={17} />
                Nouvel approvisionnement
              </span>
            </Link>
          ) : undefined
        }
      />

      <div className="stats-grid">
        <StatCard
          label="Équipements"
          value={formatNumber(investissementsQuery.data?.count)}
          hint="Unités physiques enregistrées"
          icon={<MonitorSmartphone size={19} />}
        />
        <StatCard
          label="Consommables"
          value={formatNumber(consommablesQuery.data?.count)}
          hint="Pièces traçables unitairement"
          icon={<Package size={19} />}
        />
        <StatCard
          label="Installations actives"
          value={formatNumber(installationsQuery.data?.count)}
          hint="Consommables actuellement montés"
          icon={<Wrench size={19} />}
        />
        <StatCard
          label="Retours à traiter"
          value={formatNumber(pendingReturns)}
          hint="En attente de diagnostic IT"
          tone={pendingReturns > 0 ? "warning" : "primary"}
          icon={<RotateCcw size={19} />}
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-column">
          <Card>
            <CardHeader
              title="Activité récente"
              subtitle="Derniers mouvements visibles dans votre périmètre"
              actions={
                <Link
                  to="/mouvements/affectations"
                  className="badge badge--primary"
                >
                  Tout voir <ArrowRight size={13} />
                </Link>
              }
            />
            <CardBody>
              {activityLoading ? (
                <LoadingBlock rows={4} />
              ) : activities.length === 0 ? (
                <EmptyState
                  title="Aucun mouvement récent"
                  text="Les prochains approvisionnements, affectations, dotations et retours apparaîtront ici."
                />
              ) : (
                <div className="activity-list">
                  {activities.map((activity) => (
                    <div className="activity-item" key={activity.id}>
                      <span className="activity-item__icon">
                        {activity.icon}
                      </span>
                      <div className="activity-item__body">
                        <p className="activity-item__title">
                          {activity.title}
                        </p>
                        <p className="activity-item__meta">{activity.meta}</p>
                      </div>
                      <span className="activity-item__time">
                        {formatDateTime(activity.date)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {it && (
          <Card>
            <CardHeader
              title="Alertes de stock"
              subtitle="Références au niveau ou sous le seuil d'alerte"
              actions={
                lowStock.length > 0 ? (
                  <Badge tone="warning" dot>
                    {lowStock.length} alerte(s)
                  </Badge>
                ) : (
                  <Badge tone="success" dot>
                    Stock sain
                  </Badge>
                )
              }
            />
            <CardBody>
              {typesInvQuery.isLoading || typesConsQuery.isLoading ? (
                <LoadingBlock rows={3} />
              ) : lowStock.length === 0 ? (
                <EmptyState
                  icon={<Package size={24} />}
                  title="Aucune alerte"
                  text="Toutes les références sont au-dessus de leur seuil d'alerte."
                />
              ) : (
                <div className="alert-list">
                  {lowStock.map((alert) => (
                    <div
                      className="alert-item alert-item--warning"
                      key={alert.id}
                    >
                      <span className="alert-item__icon">
                        <AlertTriangle size={17} />
                      </span>
                      <div className="alert-item__body">
                        <p className="alert-item__title">{alert.label}</p>
                        <p className="alert-item__meta">{alert.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
          )}
        </div>

        <div className="dashboard-column">
          <Card>
            <CardHeader title="Actions rapides" />
            <CardBody>
              <div className="quick-actions">
                {quickActions.map((action) => (
                  <Link
                    to={action.to}
                    className="quick-action"
                    key={action.label}
                  >
                    <span className="quick-action__icon">{action.icon}</span>
                    <span className="quick-action__label">{action.label}</span>
                  </Link>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Mon périmètre" />
            <CardBody>
              <div className="detail-grid">
                <div className="detail-item">
                  <p className="detail-item__label">Département</p>
                  <p className="detail-item__value">
                    {user?.departement.nom_departement}
                  </p>
                </div>
                <div className="detail-item">
                  <p className="detail-item__label">Code</p>
                  <p className="detail-item__value">
                    {user?.departement.code_departement}
                  </p>
                </div>
                <div className="detail-item">
                  <p className="detail-item__label">Installations</p>
                  <p className="detail-item__value">
                    {formatNumber(
                      installationsQuery.data?.count ??
                        (user ? 0 : undefined),
                    )}
                  </p>
                </div>
                <div className="detail-item">
                  <p className="detail-item__label">Retours en attente</p>
                  <p className="detail-item__value">{pendingReturns}</p>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
