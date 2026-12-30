import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import {
  RequireAuth,
  RequireItDepartment,
  RequirePermission,
  RequireRole,
} from "@/components/auth/Guards";
import { LoginPage } from "@/pages/LoginPage";

// Chaque page est téléchargée à sa première ouverture : le démarrage reste léger
// même si l'application grandit.
const DashboardPage = lazy(() =>
  import("@/pages/DashboardPage").then((page) => ({ default: page.DashboardPage })),
);
const ProfilePage = lazy(() =>
  import("@/pages/ProfilePage").then((page) => ({ default: page.ProfilePage })),
);
const SettingsPage = lazy(() =>
  import("@/pages/SettingsPage").then((page) => ({ default: page.SettingsPage })),
);
const NotFoundPage = lazy(() =>
  import("@/pages/NotFoundPage").then((page) => ({ default: page.NotFoundPage })),
);
const DepartementsPage = lazy(() =>
  import("@/pages/organization/DepartementsPage").then((page) => ({ default: page.DepartementsPage })),
);
const EmployesPage = lazy(() =>
  import("@/pages/organization/EmployesPage").then((page) => ({ default: page.EmployesPage })),
);
const RolesPage = lazy(() =>
  import("@/pages/organization/RolesPage").then((page) => ({ default: page.RolesPage })),
);
const TypesInvestissementPage = lazy(() =>
  import("@/pages/catalog/TypesInvestissementPage").then((page) => ({ default: page.TypesInvestissementPage })),
);
const TypesConsommablePage = lazy(() =>
  import("@/pages/catalog/TypesConsommablePage").then((page) => ({ default: page.TypesConsommablePage })),
);
const InvestissementsPage = lazy(() =>
  import("@/pages/catalog/InvestissementsPage").then((page) => ({ default: page.InvestissementsPage })),
);
const ConsommablesPage = lazy(() =>
  import("@/pages/catalog/ConsommablesPage").then((page) => ({ default: page.ConsommablesPage })),
);
const ApprovisionnementsPage = lazy(() =>
  import("@/pages/inventory/ApprovisionnementsPage").then((page) => ({ default: page.ApprovisionnementsPage })),
);
const AffectationsPage = lazy(() =>
  import("@/pages/inventory/AffectationsPage").then((page) => ({ default: page.AffectationsPage })),
);
const DotationsPage = lazy(() =>
  import("@/pages/inventory/DotationsPage").then((page) => ({ default: page.DotationsPage })),
);
const InstallationsPage = lazy(() =>
  import("@/pages/tracking/InstallationsPage").then((page) => ({ default: page.InstallationsPage })),
);
const RelevesPage = lazy(() =>
  import("@/pages/tracking/RelevesPage").then((page) => ({ default: page.RelevesPage })),
);
const RetoursPage = lazy(() =>
  import("@/pages/tracking/RetoursPage").then((page) => ({ default: page.RetoursPage })),
);

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="profil" element={<ProfilePage />} />
          <Route path="parametres" element={<SettingsPage />} />

          <Route element={<RequirePermission permission="gerer_organisation" />}>
            <Route
              path="organisation/departements"
              element={<DepartementsPage />}
            />
          </Route>
          <Route element={<RequirePermission permission="gerer_employes" />}>
            <Route path="organisation/employes" element={<EmployesPage />} />
          </Route>
          <Route element={<RequireRole roles={["ADMIN_IT"]} />}>
            <Route path="organisation/roles" element={<RolesPage />} />
          </Route>

          <Route element={<RequireItDepartment />}>
            <Route
              path="catalogue/types-equipements"
              element={<TypesInvestissementPage />}
            />
            <Route
              path="catalogue/types-consommables"
              element={<TypesConsommablePage />}
            />
            <Route
              path="catalogue/equipements"
              element={<InvestissementsPage />}
            />
            <Route
              path="catalogue/consommables"
              element={<ConsommablesPage />}
            />
            <Route
              path="mouvements/approvisionnements"
              element={<ApprovisionnementsPage />}
            />
          </Route>
          <Route
            path="mouvements/affectations"
            element={<AffectationsPage />}
          />
          <Route path="mouvements/dotations" element={<DotationsPage />} />

          <Route path="suivi/installations" element={<InstallationsPage />} />
          <Route path="suivi/releves" element={<RelevesPage />} />
          <Route path="suivi/retours" element={<RetoursPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
