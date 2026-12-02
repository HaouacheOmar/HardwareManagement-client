import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="card">
      <EmptyState
        icon={<Compass size={26} />}
        title="Page introuvable"
        text="La page demandée n'existe pas ou a été déplacée."
        action={
          <Link to="/">
            <Button variant="secondary">Retour au tableau de bord</Button>
          </Link>
        }
      />
    </div>
  );
}
