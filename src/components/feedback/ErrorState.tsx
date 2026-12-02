import { AlertTriangle } from "lucide-react";
import { getErrorMessage } from "@/api/client";

export function ErrorState({ error }: { error: unknown }) {
  return (
    <div className="error-state" role="alert">
      <AlertTriangle className="error-state__icon" size={18} />
      <span>{getErrorMessage(error)}</span>
    </div>
  );
}
