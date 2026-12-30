import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRightLeft,
  Bell,
  Check,
  CheckCheck,
  Package,
  PackageCheck,
} from "lucide-react";
import { typesConsommableApi, typesInvestissementApi } from "@/api/catalog";
import { affectationsApi, dotationsApi } from "@/api/inventory";
import { notificationsApi } from "@/api/tracking";
import { queryKeys } from "@/api/queryKeys";
import type { Affectation, Dotation, NotificationAlerte } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { isItDepartment, isSnmpMismatchHandler } from "@/lib/constants";
import { cn, formatDate } from "@/lib/format";
import { EmptyState, LoadingBlock } from "@/components/ui/EmptyState";
import { SnmpMismatchWarning } from "@/components/snmp/SnmpMismatchWarning";

type NotificationKind = "STOCK" | "AFFECTATION" | "DOTATION" | "SNMP";

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  label: string;
  category: string;
  detail: string;
  to?: string;
  snmp?: NotificationAlerte;
}

const STORAGE_PREFIX = "hm_read_stock_alerts_";

function loadReadIds(userId: number): string[] {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function saveReadIds(userId: number, ids: string[]) {
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(ids));
  } catch {
    // Ignore storage quota or private mode errors.
  }
}

function describeAffectation(affectation: Affectation): NotificationItem {
  const count = affectation.lignes.length;
  const codes = affectation.lignes
    .slice(0, 3)
    .map((ligne) => ligne.investissement.code_inventaire)
    .join(", ");
  const truncated = count > 3 ? "…" : "";
  return {
    id: `aff-${affectation.id}`,
    kind: "AFFECTATION",
    label:
      count > 1
        ? `${count} équipements affectés`
        : "Équipement affecté",
    category: "Affectation",
    detail: `Bon AFF-${affectation.id} · ${codes}${truncated} · ${formatDate(
      affectation.date_affectation,
    )}`,
    to: "/mouvements/affectations",
  };
}

function describeDotation(dotation: Dotation): NotificationItem {
  const total = dotation.lignes.reduce(
    (somme, ligne) => somme + ligne.quantite_dotee,
    0,
  );
  const lignes = dotation.lignes
    .slice(0, 2)
    .map(
      (ligne) =>
        `${ligne.type_consommable.designation} ×${ligne.quantite_dotee}`,
    )
    .join(", ");
  const truncated = dotation.lignes.length > 2 ? "…" : "";
  return {
    id: `dot-${dotation.id}`,
    kind: "DOTATION",
    label: total > 1 ? `${total} consommables dotés` : "Consommable doté",
    category: "Dotation",
    detail: `Bon DOT-${dotation.id} · ${lignes}${truncated} · ${formatDate(
      dotation.date_dotation,
    )}`,
    to: "/mouvements/dotations",
  };
}

function describeSnmpAlert(alerte: NotificationAlerte): NotificationItem {
  const code = alerte.code_inventaire || alerte.investissement.code_inventaire;
  return {
    id: `snmp-${alerte.id}`,
    kind: "SNMP",
    label: alerte.titre || "Numéro de série SNMP incohérent",
    category: "SNMP",
    detail: `${code}${alerte.designation ? ` · ${alerte.designation}` : ""}`,
    snmp: alerte,
  };
}

export function NotificationsBell() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isIt = isItDepartment(user);
  const canSeeSnmpAlerts = isSnmpMismatchHandler(user);
  const departementId = user?.departement?.id;
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>(() =>
    user ? loadReadIds(user.id) : [],
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const typesInvQuery = useQuery({
    queryKey: queryKeys.typesInvestissement({ page_size: 100 }),
    queryFn: () => typesInvestissementApi.list({ page_size: 100 }),
    enabled: isIt,
    staleTime: 120_000,
  });

  const typesConsQuery = useQuery({
    queryKey: queryKeys.typesConsommable({ page_size: 100 }),
    queryFn: () => typesConsommableApi.list({ page_size: 100 }),
    enabled: isIt,
    staleTime: 120_000,
  });

  const affectationsQuery = useQuery({
    queryKey: queryKeys.affectations({
      notifications: true,
      departement_id: departementId,
    }),
    queryFn: () =>
      affectationsApi.list({
        departement_id: departementId,
        page_size: 6,
      }),
    enabled: Boolean(departementId),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const dotationsQuery = useQuery({
    queryKey: queryKeys.dotations({
      notifications: true,
      departement_id: departementId,
    }),
    queryFn: () =>
      dotationsApi.list({
        departement_id: departementId,
        page_size: 6,
      }),
    enabled: Boolean(departementId),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const notificationsQuery = useQuery({
    queryKey: queryKeys.notifications({ page_size: 20 }),
    queryFn: () => notificationsApi.list({ page_size: 20 }),
    enabled: canSeeSnmpAlerts,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["tracking", "notifications"] }),
    onError: () =>
      queryClient.invalidateQueries({ queryKey: ["tracking", "notifications"] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["tracking", "notifications"] }),
    onError: () =>
      queryClient.invalidateQueries({ queryKey: ["tracking", "notifications"] }),
  });

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user) {
      setReadIds([]);
      return;
    }
    setReadIds(loadReadIds(user.id));
  }, [user]);

  useEffect(() => {
    if (!open) return undefined;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      // Les modales d'action SNMP sont rendues dans un portail : ne pas fermer
      // la cloche pendant que l'utilisateur interagit avec elles.
      if ((target as Element).closest?.(".modal-overlay")) return;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const snmpItems: NotificationItem[] = useMemo(
    () =>
      canSeeSnmpAlerts
        ? (notificationsQuery.data?.results ?? []).map(describeSnmpAlert)
        : [],
    [canSeeSnmpAlerts, notificationsQuery.data],
  );

  const stockItems: NotificationItem[] = useMemo(
    () =>
      isIt
        ? [
            ...(typesInvQuery.data?.results
              .filter((type) => type.est_en_alerte)
              .map((type) => ({
                id: `inv-${type.id}`,
                kind: "STOCK" as const,
                label: type.designation,
                category: "Équipement",
                detail: `${type.quantite_stock_actuelle} en stock · seuil ${type.seuil_alerte}`,
              })) ?? []),
            ...(typesConsQuery.data?.results
              .filter((type) => type.est_en_alerte)
              .map((type) => ({
                id: `cons-${type.id}`,
                kind: "STOCK" as const,
                label: type.designation,
                category: "Consommable",
                detail: `${type.quantite_stock_actuelle} en stock · seuil ${type.seuil_alerte}`,
              })) ?? []),
          ]
        : [],
    [isIt, typesInvQuery.data, typesConsQuery.data],
  );

  const movementItems: NotificationItem[] = useMemo(
    () => [
      ...(affectationsQuery.data?.results.map(describeAffectation) ?? []),
      ...(dotationsQuery.data?.results.map(describeDotation) ?? []),
    ],
    [affectationsQuery.data, dotationsQuery.data],
  );

  const items: NotificationItem[] = useMemo(
    () => [...snmpItems, ...stockItems, ...movementItems],
    [snmpItems, stockItems, movementItems],
  );

  const stockReady =
    !isIt ||
    (!typesInvQuery.isPending &&
      !typesConsQuery.isPending &&
      !typesInvQuery.isError &&
      !typesConsQuery.isError);
  const movementsReady =
    !departementId ||
    (!affectationsQuery.isPending &&
      !dotationsQuery.isPending &&
      !affectationsQuery.isError &&
      !dotationsQuery.isError);
  const snmpReady =
    !canSeeSnmpAlerts ||
    (!notificationsQuery.isPending && !notificationsQuery.isError);
  const queriesReady = stockReady && movementsReady && snmpReady;

  useEffect(() => {
    if (!user || !queriesReady) return;
    const activeIds = new Set(
      items.filter((item) => item.kind !== "SNMP").map((item) => item.id),
    );
    setReadIds((prev) => {
      const pruned = prev.filter((id) => activeIds.has(id));
      if (pruned.length === prev.length) return prev;
      saveReadIds(user.id, pruned);
      return pruned;
    });
  }, [user, queriesReady, items]);

  if (!user) return null;

  const readSet = new Set(readIds);
  const isItemRead = (item: NotificationItem) =>
    item.kind === "SNMP"
      ? Boolean(item.snmp?.est_lue)
      : readSet.has(item.id);
  const unreadCount = items.filter((item) => !isItemRead(item)).length;
  const isLoading =
    (isIt && (typesInvQuery.isLoading || typesConsQuery.isLoading)) ||
    (Boolean(departementId) &&
      (affectationsQuery.isLoading || dotationsQuery.isLoading)) ||
    (canSeeSnmpAlerts && notificationsQuery.isLoading);

  const markAsRead = (item: NotificationItem) => {
    if (item.kind === "SNMP") {
      if (item.snmp && !item.snmp.est_lue && !markReadMutation.isPending) {
        markReadMutation.mutate(item.snmp.id);
      }
      return;
    }
    if (readSet.has(item.id)) return;
    setReadIds((prev) => {
      if (prev.includes(item.id)) return prev;
      const next = [...prev, item.id];
      saveReadIds(user.id, next);
      return next;
    });
  };

  const markAllAsRead = () => {
    if (snmpItems.some((item) => !item.snmp?.est_lue)) {
      markAllReadMutation.mutate();
    }
    const next = items
      .filter((item) => item.kind !== "SNMP")
      .map((item) => item.id);
    setReadIds((prev) => {
      const merged = Array.from(new Set([...prev, ...next]));
      saveReadIds(user.id, merged);
      return merged;
    });
  };

  const handleItemClick = (item: NotificationItem) => {
    markAsRead(item);
    if (item.to) {
      setOpen(false);
      navigate(item.to);
    }
  };

  const emptyTitle = isIt ? "Aucune alerte" : "Aucune notification";
  const emptyText = canSeeSnmpAlerts
    ? "Aucune alerte de stock, de mouvement ou d'incohérence SNMP reçue."
    : isIt
      ? "Aucune alerte de stock ni affectation reçue pour votre département."
      : "Aucune affectation ou dotation reçue pour votre département.";

  return (
    <div className="notif-menu" ref={containerRef}>
      <button
        type="button"
        className={cn(
          "notif-menu__trigger",
          open && "notif-menu__trigger--open",
        )}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} non lue${unreadCount > 1 ? "s" : ""})`
            : "Notifications"
        }
        title="Notifications"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="notif-menu__badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="notif-menu__dropdown"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="notif-menu__header">
            <div>
              <p className="notif-menu__title">Notifications</p>
              <p className="notif-menu__subtitle">
                {items.length === 0
                  ? "Aucune notification pour le moment"
                  : unreadCount > 0
                    ? `${unreadCount} non lue${unreadCount > 1 ? "s" : ""} sur ${items.length}`
                    : `${items.length} notification${items.length > 1 ? "s" : ""} · tout est lu`}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-menu__mark-all"
                onClick={markAllAsRead}
              >
                <CheckCheck size={14} />
                Tout lire
              </button>
            )}
          </div>

          <div className="notif-menu__body">
            {isLoading ? (
              <div className="notif-menu__loading">
                <LoadingBlock rows={3} />
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                icon={<Package size={22} />}
                title={emptyTitle}
                text={emptyText}
              />
            ) : (
              <div className="notif-list">
                {items.map((item) => {
                  const isRead = isItemRead(item);
                  const ItemIcon =
                    item.kind === "SNMP"
                      ? AlertTriangle
                      : item.kind === "AFFECTATION"
                        ? ArrowRightLeft
                        : item.kind === "DOTATION"
                          ? PackageCheck
                          : AlertTriangle;

                  if (item.kind === "SNMP" && item.snmp) {
                    const alerte = item.snmp;
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "notif-item notif-item--snmp",
                          isRead ? "notif-item--read" : "notif-item--unread",
                        )}
                        onClick={() => markAsRead(item)}
                      >
                        <div className="notif-item__head">
                          <span className="notif-item__icon">
                            <ItemIcon size={16} />
                          </span>
                          <span className="notif-item__body">
                            <span className="notif-item__top">
                              <span className="notif-item__title">
                                {item.label}
                              </span>
                              <span className="notif-item__tag">
                                {item.category}
                              </span>
                            </span>
                            <span className="notif-item__meta">
                              {item.detail}
                            </span>
                          </span>
                          <span className="notif-item__status" aria-hidden="true">
                            {isRead ? (
                              <Check size={14} className="notif-item__check" />
                            ) : (
                              <span className="notif-item__dot" />
                            )}
                          </span>
                        </div>
                        <div onClick={(event) => event.stopPropagation()}>
                          <SnmpMismatchWarning
                            equipementId={alerte.investissement.id}
                            codeInventaire={
                              alerte.code_inventaire ||
                              alerte.investissement.code_inventaire
                            }
                            numeroSerieLu={alerte.numero_serie_lu}
                            numeroSerieAttendu={alerte.numero_serie_attendu}
                            adresseIp={alerte.adresse_ip}
                            message={alerte.message}
                            compact
                            onBeforeAction={() => markAsRead(item)}
                          />
                        </div>
                      </div>
                    );
                  }

                  return (
                    <button
                      type="button"
                      key={item.id}
                      className={cn(
                        "notif-item",
                        isRead ? "notif-item--read" : "notif-item--unread",
                      )}
                      onClick={() => handleItemClick(item)}
                    >
                      <span className="notif-item__icon">
                        <ItemIcon size={16} />
                      </span>
                      <span className="notif-item__body">
                        <span className="notif-item__top">
                          <span className="notif-item__title">
                            {item.label}
                          </span>
                          <span className="notif-item__tag">
                            {item.category}
                          </span>
                        </span>
                        <span className="notif-item__meta">{item.detail}</span>
                      </span>
                      <span className="notif-item__status" aria-hidden="true">
                        {isRead ? (
                          <Check size={14} className="notif-item__check" />
                        ) : (
                          <span className="notif-item__dot" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
