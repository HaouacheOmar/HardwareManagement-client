import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { RequireAuth, RequirePermission, RequireRole } from "@/components/auth/Guards";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { SettingsPage } from "@/pages/SettingsPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { DepartementsPage } from "@/pages/organization/DepartementsPage";
import { EmployesPage } from "@/pages/organization/EmployesPage";
import { RolesPage } from "@/pages/organization/RolesPage";
import { TypesInvestissementPage } from "@/pages/catalog/TypesInvestissementPage";
import { TypesConsommablePage } from "@/pages/catalog/TypesConsommablePage";
import { InvestissementsPage } from "@/pages/catalog/InvestissementsPage";
import { ConsommablesPage } from "@/pages/catalog/ConsommablesPage";
import { ApprovisionnementsPage } from "@/pages/inventory/ApprovisionnementsPage";
import { AffectationsPage } from "@/pages/inventory/AffectationsPage";
import { DotationsPage } from "@/pages/inventory/DotationsPage";
import { InstallationsPage } from "@/pages/tracking/InstallationsPage";
import { RelevesPage } from "@/pages/tracking/RelevesPage";
import { RetoursPage } from "@/pages/tracking/RetoursPage";
import { ItOnlyRoute } from "@/components/auth/ItOnlyRoute";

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

          <Route element={<ItOnlyRoute />}>
            <Route path="catalogue/types-equipements">
              <Route index element={<TypesInvestissementPage />} />
            </Route>
            <Route path="catalogue/types-consommables">
              <Route index element={<TypesConsommablePage />} />
            </Route>
            <Route path="catalogue/equipements">
              <Route index element={<InvestissementsPage />} />
            </Route>
            <Route path="catalogue/consommables">
              <Route index element={<ConsommablesPage />} />
            </Route>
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
