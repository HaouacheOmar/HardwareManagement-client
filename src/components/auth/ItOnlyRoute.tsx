import { Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { isItDepartment } from "@/lib/constants";
import { EmptyState } from "@/components/ui/EmptyState";
import { ShieldX } from "lucide-react";

export function ItOnlyRoute() {
  const { user } = useAuth();

  if (!isItDepartment(user)) {
    return (
      <div className="card">
        <EmptyState
          icon={<ShieldX size={24} />}
          title="Réservé au service informatique"
          text="Les approvisionnements sont consultables uniquement par les comptes rattachés au service informatique."
        />
      </div>
    );
  }

  return <Outlet />;
}
