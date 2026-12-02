import type { ReactNode } from "react";
import { cn } from "@/lib/format";

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "primary",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: ReactNode;
  tone?: "primary" | "success" | "warning" | "danger";
}) {
  return (
    <div className="stat-card">
      <div className="stat-card__head">
        <span className="stat-card__label">{label}</span>
        <span
          className={cn(
            "stat-card__icon",
            tone !== "primary" && `stat-card__icon--${tone}`,
          )}
        >
          {icon}
        </span>
      </div>
      <p className="stat-card__value">{value}</p>
      {hint && <p className="stat-card__hint">{hint}</p>}
    </div>
  );
}
