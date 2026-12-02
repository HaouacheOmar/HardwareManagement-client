import type { ReactNode } from "react";
import type { BadgeTone } from "@/lib/constants";
import { cn } from "@/lib/format";

export function Badge({
  children,
  tone = "neutral",
  dot = false,
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("badge", tone !== "neutral" && `badge--${tone}`, className)}>
      {dot && <span className="badge__dot" aria-hidden />}
      {children}
    </span>
  );
}
