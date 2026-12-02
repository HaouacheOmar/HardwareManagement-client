import { type ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/format";

export function EmptyState({
  title = "Aucun résultat",
  text,
  icon,
  action,
}: {
  title?: string;
  text?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon">{icon ?? <Inbox size={24} />}</span>
      <p className="empty-state__title">{title}</p>
      {text && <p className="empty-state__text">{text}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export function SkeletonRow({ cols }: { cols: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, index) => (
        <td key={index}>
          <span
            className="skeleton"
            style={{ width: index === 0 ? "55%" : `${35 + ((index * 17) % 40)}%` }}
          />
        </td>
      ))}
    </tr>
  );
}

export function LoadingBlock({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("stack", className)}>
      {Array.from({ length: rows }).map((_, index) => (
        <span
          key={index}
          className="skeleton"
          style={{ height: 44, width: `${100 - (index % 3) * 8}%` }}
        />
      ))}
    </div>
  );
}
