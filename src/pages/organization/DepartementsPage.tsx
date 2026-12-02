import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { departementsApi } from "@/api/organization";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { Departement, DepartementPayload } from "@/api/types";
import { useToast } from "@/contexts/ToastContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Checkbox } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { ErrorState } from "@/components/feedback/ErrorState";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const EMPTY_FORM: DepartementPayload = {
  nom_departement: "",
  code_departement: "",
  est_service_it: false,
};

export function DepartementsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Departement | null>(null);
  const [form, setForm] = useState<DepartementPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search, 250);

  const query = useQuery({
    queryKey: queryKeys.departements({ page }),
    queryFn: () => departementsApi.list({ page }),
  });

  const mutation = useMutation({
    mutationFn: (payload: DepartementPayload) =>
      editing
        ? departementsApi.update(editing.id, payload)
        : departementsApi.create(payload),
    onSuccess: async () => {
      toast.success(
        editing ? "Département mis à jour" : "Département créé",
        "La liste des départements a été actualisée.",
      );
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      await queryClient.invalidateQueries({
        queryKey: ["organization", "departements"],
      });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const rows = useMemo(() => {
    const results = query.data?.results ?? [];
    const term = debouncedSearch.trim().toLowerCase();
    if (!term) return results;
    return results.filter(
      (departement) =>
        departement.nom_departement.toLowerCase().includes(term) ||
        departement.code_departement.toLowerCase().includes(term),
    );
  }, [query.data?.results, debouncedSearch]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const openEdit = (departement: Departement) => {
    setEditing(departement);
    setForm({
      nom_departement: departement.nom_departement,
      code_departement: departement.code_departement,
      est_service_it: departement.est_service_it,
    });
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    if (!form.nom_departement.trim() || !form.code_departement.trim()) {
      setGlobalError("Le nom et le code du département sont obligatoires.");
      return;
    }
    mutation.mutate({
      ...form,
      nom_departement: form.nom_departement.trim(),
      code_departement: form.code_departement.trim(),
    });
  };

  const columns: Column<Departement>[] = [
    {
      key: "nom",
      header: "Département",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{row.nom_departement}</p>
          <span className="table__sub">Identifiant #{row.id}</span>
        </div>
      ),
    },
    {
      key: "code",
      header: "Code",
      render: (row) => <span className="mono">{row.code_departement}</span>,
    },
    {
      key: "type",
      header: "Type",
      render: (row) =>
        row.est_service_it ? (
          <Badge tone="info">Service informatique</Badge>
        ) : (
          <Badge>Métier</Badge>
        ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      className: "table__cell--actions",
      render: (row) => (
        <div className="table-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => openEdit(row)}
            aria-label={`Modifier ${row.nom_departement}`}
            title="Modifier"
          >
            <Pencil size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Organisation"
        title="Départements"
        subtitle="Structurez les services qui détiennent les équipements et déclarent les retours."
        actions={
          <Button icon={<Plus size={17} />} onClick={openCreate}>
            Nouveau département
          </Button>
        }
      />

      <Card>
        <div className="toolbar">
          <div className="toolbar__filters">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Rechercher un département…"
            />
          </div>
          <span className="badge badge--primary">
            {query.data?.count ?? 0} département(s)
          </span>
        </div>

        {query.isError ? (
          <div style={{ padding: 20 }}>
            <ErrorState error={query.error} />
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            isLoading={query.isLoading}
            emptyTitle="Aucun département"
            emptyText="Créez votre premier département pour rattacher les employés et les équipements."
            footer={
              query.data && query.data.count > 0 ? (
                <Pagination
                  page={query.data.page}
                  numPages={query.data.num_pages}
                  count={query.data.count}
                  pageSize={query.data.page_size}
                  onChange={setPage}
                />
              ) : undefined
            }
          />
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Modifier le département" : "Nouveau département"}
        subtitle="Le code est normalisé en majuscules par le serveur."
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setModalOpen(false)}
              disabled={mutation.isPending}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              form="departement-form"
              loading={mutation.isPending}
            >
              {editing ? "Enregistrer" : "Créer le département"}
            </Button>
          </>
        }
      >
        <form id="departement-form" onSubmit={handleSubmit}>
          {globalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{globalError}</span>
            </div>
          )}
          <div className="stack">
            <Field
              label="Nom du département"
              htmlFor="nom_departement"
              required
              error={errors.nom_departement}
            >
              <Input
                id="nom_departement"
                value={form.nom_departement}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    nom_departement: event.target.value,
                  }))
                }
                placeholder="Direction des ressources humaines"
                autoFocus
              />
            </Field>
            <Field
              label="Code"
              htmlFor="code_departement"
              required
              hint="Code court et unique, par exemple DRH ou DSI."
              error={errors.code_departement}
            >
              <Input
                id="code_departement"
                value={form.code_departement}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    code_departement: event.target.value,
                  }))
                }
                placeholder="DRH"
              />
            </Field>
            <Checkbox
              label={
                <span>
                  <strong>Service informatique</strong>
                  <span className="table__sub">
                    Les comptes de ce département disposent des accès étendus.
                  </span>
                </span>
              }
              checked={form.est_service_it}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  est_service_it: event.target.checked,
                }))
              }
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
