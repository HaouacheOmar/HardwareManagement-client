import {
  ArrowRightLeft,
  Building2,
  Gauge,
  LayoutDashboard,
  Layers,
  MonitorSmartphone,
  Package,
  PackageCheck,
  PackagePlus,
  RotateCcw,
  ShieldCheck,
  Tags,
  UserRound,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { EmployeProfile } from "@/api/types";
import {
  canManageEmployes,
  canManageOrganisation,
  canManageRoles,
  isItDepartment,
} from "@/lib/constants";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  visible?: (user: EmployeProfile) => boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Général",
    items: [
      { to: "/", label: "Tableau de bord", icon: LayoutDashboard, end: true },
      { to: "/profil", label: "Mon profil", icon: UserRound },
    ],
  },
  {
    title: "Organisation",
    items: [
      {
        to: "/organisation/departements",
        label: "Départements",
        icon: Building2,
        visible: canManageOrganisation,
      },
      {
        to: "/organisation/employes",
        label: "Employés",
        icon: Users,
        visible: canManageEmployes,
      },
      {
        to: "/organisation/roles",
        label: "Rôles & privilèges",
        icon: ShieldCheck,
        visible: canManageRoles,
      },
    ],
  },
  {
    title: "Catalogue",
    items: [
      {
        to: "/catalogue/types-equipements",
        label: "Types d'équipements",
        icon: Layers,
        visible: isItDepartment,
      },
      {
        to: "/catalogue/types-consommables",
        label: "Types de consommables",
        icon: Tags,
        visible: isItDepartment,
      },
      {
        to: "/catalogue/equipements",
        label: "Équipements",
        icon: MonitorSmartphone,
        visible: isItDepartment,
      },
      {
        to: "/catalogue/consommables",
        label: "Consommables",
        icon: Package,
        visible: isItDepartment,
      },
    ],
  },
  {
    title: "Mouvements",
    items: [
      {
        to: "/mouvements/approvisionnements",
        label: "Approvisionnements",
        icon: PackagePlus,
        visible: isItDepartment,
      },
      {
        to: "/mouvements/affectations",
        label: "Affectations",
        icon: ArrowRightLeft,
      },
      {
        to: "/mouvements/dotations",
        label: "Dotations",
        icon: PackageCheck,
      },
    ],
  },
  {
    title: "Suivi d'exploitation",
    items: [
      { to: "/suivi/installations", label: "Installations", icon: Wrench },
      { to: "/suivi/releves", label: "Relevés compteurs", icon: Gauge },
      { to: "/suivi/retours", label: "Retours & diagnostic", icon: RotateCcw },
    ],
  },
];

export const EXTRA_ROUTES: Record<string, { label: string; section: string }> = {
  "/profil": { label: "Mon profil", section: "Général" },
  "/parametres": { label: "Paramètres", section: "Général" },
  "/403": { label: "Accès restreint", section: "Système" },
};

export function getRouteMeta(pathname: string): {
  label: string;
  section: string;
} {
  const exact = EXTRA_ROUTES[pathname];
  if (exact) return exact;

  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      const isMatch = item.end
        ? pathname === item.to
        : pathname === item.to || pathname.startsWith(`${item.to}/`);
      if (isMatch) {
        return { label: item.label, section: section.title };
      }
    }
  }

  return { label: "Parc IT", section: "Gestion du parc informatique" };
}
