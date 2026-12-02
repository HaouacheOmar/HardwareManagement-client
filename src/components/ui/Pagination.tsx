import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/format";

function buildPages(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);

  return pages;
}

export function Pagination({
  page,
  numPages,
  count,
  pageSize,
  onChange,
}: {
  page: number;
  numPages: number;
  count: number;
  pageSize: number;
  onChange: (page: number) => void;
}) {
  const first = count === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, count);

  return (
    <div className="pagination">
      <p className="pagination__summary">
        {count === 0
          ? "Aucun élément"
          : `${first}–${last} sur ${count} élément${count > 1 ? "s" : ""}`}
      </p>
      <div className="pagination__pages">
        <button
          type="button"
          className="pagination__page"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Page précédente"
        >
          <ChevronLeft size={16} />
        </button>
        {buildPages(page, Math.max(numPages, 1)).map((item, index) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${index}`}
              className="pagination__page"
              aria-hidden
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={cn(
                "pagination__page",
                item === page && "pagination__page--active",
              )}
              onClick={() => onChange(item)}
              aria-current={item === page ? "page" : undefined}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className="pagination__page"
          onClick={() => onChange(page + 1)}
          disabled={page >= Math.max(numPages, 1)}
          aria-label="Page suivante"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
