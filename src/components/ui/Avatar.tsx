import { cn } from "@/lib/format";

export function Avatar({
  initials,
  size = "md",
  dark = false,
  title,
}: {
  initials: string;
  size?: "md" | "lg";
  dark?: boolean;
  title?: string;
}) {
  return (
    <span
      className={cn(
        "avatar",
        size === "lg" && "avatar--lg",
        dark && "avatar--dark",
      )}
      title={title}
      aria-hidden={title ? undefined : true}
    >
      {initials}
    </span>
  );
}
