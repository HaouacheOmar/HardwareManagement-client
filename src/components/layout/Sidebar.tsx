import type { CSSProperties } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { NAV_SECTIONS } from "@/config/navigation";
import { getRoleLabelForUser } from "@/lib/constants";
import { cn } from "@/lib/format";

export function Sidebar({
  open,
  collapsed,
  onClose,
}: {
  open: boolean;
  collapsed: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <aside
      className={cn(
        "app-sidebar",
        open && "app-sidebar--open",
        collapsed && "app-sidebar--collapsed",
      )}
    >
      <div className="sidebar-brand">
        <span className="sidebar-brand__mark">
          <img
            src="/logo-sofinance.svg"
            alt="Logo Sofinance"
            className="sidebar-brand__logo"
          />
        </span>
        <div className="sidebar-brand__text">
          <p className="sidebar-brand__name">
            <span className="sr-only">SOFINANCE SPA</span>
            <span className="sidebar-brand__word" aria-hidden="true">
              {"SOFINANCE SPA".split("").map((char, index) => (
                <span
                  key={`${char}-${index}`}
                  className={cn(
                    "sidebar-brand__letter",
                    char === " " && "sidebar-brand__letter--space",
                  )}
                  style={{ "--letter-index": index } as CSSProperties}
                >
                  {char === " " ? "\u00A0" : char}
                </span>
              ))}
            </span>
          </p>
          <p className="sidebar-brand__tagline">Gestion centralisée</p>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Navigation principale">
        {NAV_SECTIONS.map((section) => {
          const items = section.items.filter(
            (item) => !item.visible || item.visible(user),
          );
          if (items.length === 0) return null;

          return (
            <div key={section.title}>
              <p className="sidebar-section">{section.title}</p>
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn("sidebar-link", isActive && "sidebar-link--active")
                    }
                  >
                    <Icon className="sidebar-link__icon" size={18} />
                    <span className="sidebar-link__label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <p className="sidebar-footer__title">{user.departement.nom_departement}</p>
        <p className="sidebar-footer__text">
          {getRoleLabelForUser(user)} · {user.departement.code_departement}
        </p>
      </div>
    </aside>
  );
}
