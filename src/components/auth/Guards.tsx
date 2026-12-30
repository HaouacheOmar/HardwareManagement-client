import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { PermissionCode, Role } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { hasPermission, isItDepartment } from "@/lib/constants";
import { EmptyState } from "@/components/ui/EmptyState";
import { ShieldX } from "lucide-react";

function SplashScreen() {
  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        minHeight: "100vh",
        background: "var(--bg)",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            width: 54,
            height: 54,
            margin: "0 auto 14px",
            borderRadius: 16,
            background: "var(--primary)",
            color: "#fff",
            display: "grid",
            placeItems: "center",
            fontWeight: 700,
            fontSize: 22,
            boxShadow: "var(--shadow-md)",
          }}
        >
          P
        </div>
        <p style={{ color: "var(--text-muted)", fontSize: 14 }}>
          Chargement de votre espace…
        </p>
      </div>
    </div>
  );
}

export function RequireAuth() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <SplashScreen />;

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <Outlet />;
}

function AccessDenied({
  title = "Accès restreint",
  text,
}: {
  title?: string;
  text: string;
}) {
  return (
    <div className="card">
      <EmptyState icon={<ShieldX size={24} />} title={title} text={text} />
    </div>
  );
}

export function RequireRole({ roles }: { roles: Role[] }) {
  const { user } = useAuth();

  if (!user || !roles.includes(user.role)) {
    return (
      <AccessDenied text="Votre profil ne dispose pas des droits nécessaires pour consulter cette page." />
    );
  }

  return <Outlet />;
}

export function RequirePermission({
  permission,
}: {
  permission: PermissionCode;
}) {
  const { user } = useAuth();

  if (!hasPermission(user, permission)) {
    return (
      <AccessDenied text="Votre profil ne dispose pas du privilège nécessaire pour consulter cette page." />
    );
  }

  return <Outlet />;
}

/** Laisse passer uniquement les comptes du service informatique. */
export function RequireItDepartment() {
  const { user } = useAuth();

  if (!isItDepartment(user)) {
    return (
      <AccessDenied
        title="Réservé au service informatique"
        text="Cette section est accessible uniquement aux comptes rattachés au service informatique."
      />
    );
  }

  return <Outlet />;
}
