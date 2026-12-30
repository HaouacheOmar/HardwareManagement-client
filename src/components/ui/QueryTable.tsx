import type { UseQueryResult } from "@tanstack/react-query";
import type { Paginated } from "@/api/types";
import { ErrorState } from "@/components/feedback/ErrorState";
import { DataTable, type Column } from "./DataTable";
import { Pagination } from "./Pagination";

/**
 * Tableau branché sur une requête paginée.
 * Il affiche à votre place l'erreur, le chargement, le cas vide et les pages.
 */
export function QueryTable<T extends { id: number }>({
  query,
  columns,
  isLoading = query.isLoading,
  emptyTitle,
  emptyText,
  onPageChange,
}: {
  query: UseQueryResult<Paginated<T>>;
  columns: Column<T>[];
  isLoading?: boolean;
  emptyTitle: string;
  emptyText: string;
  onPageChange: (page: number) => void;
}) {
  const { data } = query;

  if (query.isError) {
    return (
      <div style={{ padding: 20 }}>
        <ErrorState error={query.error} />
      </div>
    );
  }

  return (
    <DataTable
      columns={columns}
      rows={data?.results ?? []}
      rowKey={(row) => row.id}
      isLoading={isLoading}
      emptyTitle={emptyTitle}
      emptyText={emptyText}
      footer={
        data && data.count > 0 ? (
          <Pagination
            page={data.page}
            numPages={data.num_pages}
            count={data.count}
            pageSize={data.page_size}
            onChange={onPageChange}
          />
        ) : undefined
      }
    />
  );
}
