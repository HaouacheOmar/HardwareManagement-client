import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Bell, Check, CheckCheck, Package } from "lucide-react";
import { typesConsommableApi, typesInvestissementApi } from "@/api/catalog";
import { queryKeys } from "@/api/queryKeys";
import { useAuth } from "@/contexts/AuthContext";
import { isItDepartment } from "@/lib/constants";
import { cn } from "@/lib/format";
import { EmptyState, LoadingBlock } from "@/components/ui/EmptyState";

export interface StockAlertItem {
  id: string;
  label: string;
  category: string;
  detail: string;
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

export function StockAlertsBell() {
  const { user } = useAuth();
  const location = useLocation();
  const isIt = isItDepartment(user);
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
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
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

  const alerts: StockAlertItem[] = useMemo(
    () => [
      ...(typesInvQuery.data?.results
        .filter((type) => type.est_en_alerte)
        .map((type) => ({
          id: `inv-${type.id}`,
          label: type.designation,
          category: "Équipement",
          detail: `${type.quantite_stock_actuelle} en stock · seuil ${type.seuil_alerte}`,
        })) ?? []),
      ...(typesConsQuery.data?.results
        .filter((type) => type.est_en_alerte)
        .map((type) => ({
          id: `cons-${type.id}`,
          label: type.designation,
          category: "Consommable",
          detail: `${type.quantite_stock_actuelle} en stock · seuil ${type.seuil_alerte}`,
        })) ?? []),
    ],
    [typesInvQuery.data, typesConsQuery.data],
  );

  const queriesReady =
    isIt &&
    !typesInvQuery.isPending &&
    !typesConsQuery.isPending &&
    !typesInvQuery.isError &&
    !typesConsQuery.isError;

  useEffect(() => {
    if (!user || !queriesReady) return;
    const activeIds = new Set(alerts.map((alert) => alert.id));
    setReadIds((prev) => {
      const pruned = prev.filter((id) => activeIds.has(id));
      if (pruned.length === prev.length) return prev;
      saveReadIds(user.id, pruned);
      return pruned;
    });
  }, [user, queriesReady, alerts]);

  if (!user || !isIt) return null;

  const readSet = new Set(readIds);
  const unreadCount = alerts.filter((alert) => !readSet.has(alert.id)).length;
  const isLoading = typesInvQuery.isLoading || typesConsQuery.isLoading;

  const markAsRead = (id: string) => {
    if (readSet.has(id)) return;
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveReadIds(user.id, next);
      return next;
    });
  };

  const markAllAsRead = () => {
    const next = alerts.map((alert) => alert.id);
    setReadIds(next);
    saveReadIds(user.id, next);
  };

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
            ? `Alertes de stock (${unreadCount} non lue${unreadCount > 1 ? "s" : ""})`
            : "Alertes de stock"
        }
        title="Alertes de stock"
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
          aria-label="Notifications de seuil de stock"
        >
          <div className="notif-menu__header">
            <div>
              <p className="notif-menu__title">Alertes de stock</p>
              <p className="notif-menu__subtitle">
                {alerts.length === 0
                  ? "Toutes les références sont au-dessus du seuil"
                  : unreadCount > 0
                    ? `${unreadCount} non lue${unreadCount > 1 ? "s" : ""} sur ${alerts.length}`
                    : `${alerts.length} alerte${alerts.length > 1 ? "s" : ""} · toutes lues`}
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
            ) : alerts.length === 0 ? (
              <EmptyState
                icon={<Package size={22} />}
                title="Aucune alerte"
                text="Toutes les références sont au-dessus de leur seuil d'alerte."
              />
            ) : (
              <div className="notif-list">
                {alerts.map((alert) => {
                  const isRead = readSet.has(alert.id);
                  return (
                    <button
                      type="button"
                      key={alert.id}
                      className={cn(
                        "notif-item",
                        isRead ? "notif-item--read" : "notif-item--unread",
                      )}
                      onClick={() => markAsRead(alert.id)}
                    >
                      <span className="notif-item__icon">
                        <AlertTriangle size={16} />
                      </span>
                      <span className="notif-item__body">
                        <span className="notif-item__top">
                          <span className="notif-item__title">
                            {alert.label}
                          </span>
                          <span className="notif-item__tag">
                            {alert.category}
                          </span>
                        </span>
                        <span className="notif-item__meta">{alert.detail}</span>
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
