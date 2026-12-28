import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getRouteMeta } from "@/config/navigation";
import { getInitials } from "@/lib/format";
import { Avatar } from "@/components/ui/Avatar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PetWidget } from "@/components/ui/PetWidget";
import { NotificationsBell } from "./NotificationsBell";

export function Topbar({
  collapsed,
  onMenuClick,
}: {
  collapsed: boolean;
  onMenuClick: () => void;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const meta = getRouteMeta(location.pathname);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  if (!user) return null;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      navigate("/login", { replace: true });
    }
  };

  const formattedDate = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <header className="app-topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="btn btn--ghost btn--icon topbar__menu"
          onClick={onMenuClick}
          aria-label={collapsed ? "Afficher la sidebar" : "Réduire la sidebar"}
          title={collapsed ? "Afficher la sidebar" : "Réduire la sidebar"}
        >
          <Menu size={20} className="topbar__menu-icon topbar__menu-icon--mobile" />
          {collapsed ? (
            <PanelLeftOpen
              size={19}
              className="topbar__menu-icon topbar__menu-icon--desktop"
            />
          ) : (
            <PanelLeftClose
              size={19}
              className="topbar__menu-icon topbar__menu-icon--desktop"
            />
          )}
        </button>
        <div className="topbar__heading">
          <p className="topbar__title">{meta.label}</p>
          <p className="topbar__breadcrumb">
            <span>{meta.section}</span>
            <span aria-hidden>·</span>
            <span>Parc IT</span>
          </p>
        </div>
      </div>

      <div className="topbar__right">
        <span className="topbar__date">
          <CalendarDays size={15} />
          {formattedDate}
        </span>

        <PetWidget />

        <ThemeToggle />

        <NotificationsBell />

        <div className="user-menu" ref={menuRef}>
          <button
            type="button"
            className="user-menu__trigger"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <Avatar
              initials={getInitials(user.prenom, user.nom)}
              title={user.nom_complet}
            />
            <span className="user-menu__meta">
              <span className="user-menu__name">{user.nom_complet}</span>
              <span className="user-menu__role">
                {user.departement.code_departement}
              </span>
            </span>
            <ChevronDown size={15} color="var(--text-muted)" />
          </button>

          {menuOpen && (
            <div className="user-menu__dropdown" role="menu">
              <div className="user-menu__header">
                <p className="user-menu__header-name">{user.nom_complet}</p>
                <p className="user-menu__header-email">{user.email}</p>
              </div>
              <NavLink
                to="/profil"
                className="user-menu__item"
                role="menuitem"
              >
                <UserRound size={16} />
                Mon profil
              </NavLink>
              <NavLink
                to="/parametres"
                className="user-menu__item"
                role="menuitem"
              >
                <Settings size={16} />
                Paramètres
              </NavLink>
              <button
                type="button"
                className="user-menu__item user-menu__item--danger"
                onClick={handleLogout}
                disabled={loggingOut}
                role="menuitem"
              >
                <LogOut size={16} />
                {loggingOut ? "Déconnexion…" : "Se déconnecter"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
