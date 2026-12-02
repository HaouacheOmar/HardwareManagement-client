import type { ReactNode } from "react";

export function DetailGrid({ children }: { children: ReactNode }) {
  return <div className="detail-grid">{children}</div>;
}

export function DetailItem({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="detail-item">
      <p className="detail-item__label">{label}</p>
      <p className="detail-item__value">{value ?? "—"}</p>
    </div>
  );
}
