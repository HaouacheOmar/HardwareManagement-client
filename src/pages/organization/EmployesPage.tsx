import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  KeyRound,
  Pencil,
  Plus,
  ShieldCheck,
  UserCheck,
  UserX,
} from "lucide-react";
import { employesApi, rolesApi } from "@/api/organization";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { Employe, EmployePayload, Role } from "@/api/types";
import { useToast } from "@/contexts/ToastContext";
import { useDepartementsLookup } from "@/hooks/useReferenceData";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select, SelectOptions } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { ErrorState } from "@/components/feedback/ErrorState";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import {
  ROLE_OPTIONS,
  getRoleLabel,
  getRoleTone,
} from "@/lib/constants";
import { getInitials } from "@/lib/format";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const EMPTY_FORM: EmployePayload = {
  nom: "",
  prenom: "",
  email: "",
  telephone: "",
  role: "EMPLOYE",
  departement: 0,
  password: "",
};

export function EmployesPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employe | null>(null);
  const [form, setForm] = useState<EmployePayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [toggleTarget, setToggleTarget] = useState<Employe | null>(null);
  const [resetTarget, setResetTarget] = useState<Employe | null>(null);
  const [resetForm, setResetForm] = useState({ password: "", confirmation: "" });

  const debouncedSearch = useDebouncedValue(search, 300);
  const departementsQuery = useDepartementsLookup();

  const query = useQuery({
    queryKey: queryKeys.employes({ page, search: debouncedSearch || undefined }),
    queryFn: () =>
      employesApi.list({ page, search: debouncedSearch || undefined }),
  });

  const rolesQuery = useQuery({
    queryKey: queryKeys.roles({ page_size: 100 }),
    queryFn: () => rolesApi.list({ page_size: 100 }),
    staleTime: 60_000,
  });

  const roles = rolesQuery.data?.results ?? [];

  const rolesByCode = useMemo(
    () => new Map(roles.map((role) => [role.code, role])),
    [roles],
  );

  const resolveRoleLabel = (code: string, libelle?: string | null) =>
    libelle || rolesByCode.get(code)?.libelle || getRoleLabel(code);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["organization", "employes"] });
    await queryClient.invalidateQueries({ queryKey: ["organization", "employe"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: EmployePayload) =>
      editing
        ? employesApi.update(editing.id, payload)
        : employesApi.create(payload),
    onSuccess: async () => {
      toast.success(
        editing ? "Employé mis à jour" : "Employé créé",
        "Les informations du compte ont été enregistrées.",
      );
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      await invalidate();
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const toggleMutation = useMutation({
    mutationFn: () =>
      employesApi.toggleActive(
        toggleTarget!.id,
        !toggleTarget!.est_actif,
      ),
    onSuccess: async () => {
      toast.success(
        "Statut du compte modifié",
        toggleTarget?.est_actif
          ? "Le compte a été désactivé."
          : "Le compte a été réactivé.",
      );
      setToggleTarget(null);
      await invalidate();
    },
    onError: (error) => toast.error("Action impossible", getErrorMessage(error)),
  });

  const resetMutation = useMutation({
    mutationFn: () =>
      employesApi.resetPassword(resetTarget!.id, {
        nouveau_mot_de_passe: resetForm.password,
        confirmation: resetForm.confirmation,
      }),
    onSuccess: () => {
      toast.success("Mot de passe réinitialisé", "Communiquez le nouveau mot de passe à l'employé.");
      setResetTarget(null);
      setResetForm({ password: "", confirmation: "" });
    },
    onError: (error) => {
      toast.error("Réinitialisation impossible", getErrorMessage(error));
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      departement: departementsQuery.data?.results[0]?.id ?? 0,
    });
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const openEdit = (employe: Employe) => {
    setEditing(employe);
    setForm({
      nom: employe.nom,
      prenom: employe.prenom,
      email: employe.email,
      telephone: employe.telephone ?? "",
      role: employe.role,
      departement: employe.departement.id,
      password: "",
    });
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);

    if (!form.nom.trim() || !form.prenom.trim() || !form.email.trim()) {
      setGlobalError("Le nom, le prénom et l'email sont obligatoires.");
      return;
    }
    if (!form.departement) {
      setErrors({ departement: "Sélectionnez un département." });
      return;
    }
    if (!editing && !form.password) {
      setErrors({ password: "Le mot de passe est obligatoire à la création." });
      return;
    }

    const payload: EmployePayload = {
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      email: form.email.trim(),
      telephone: form.telephone?.trim() || null,
      role: form.role,
      departement: form.departement,
    };
    if (form.password) payload.password = form.password;

    saveMutation.mutate(payload);
  };

  const roleOptions = useMemo(() => {
    if (roles.length > 0) {
      return roles.map((role) => ({
        value: role.code,
        label: role.libelle,
      }));
    }
    return ROLE_OPTIONS;
  }, [roles]);

  const roleSelectOptions = useMemo(() => {
    const options = [...roleOptions];
    if (form.role && !options.some((option) => option.value === form.role)) {
      options.push({
        value: form.role,
        label: resolveRoleLabel(
          form.role,
          editing?.role_libelle ?? rolesByCode.get(form.role)?.libelle,
        ),
      });
    }
    return options;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleOptions, form.role, editing, rolesByCode]);

  const departementOptions =
    departementsQuery.data?.results.map((departement) => ({
      value: departement.id,
      label: `${departement.nom_departement} (${departement.code_departement})`,
    })) ?? [];

  const columns: Column<Employe>[] = [
    {
      key: "employe",
      header: "Employé",
      render: (row) => (
        <div className="inline" style={{ flexWrap: "nowrap" }}>
          <Avatar initials={getInitials(row.prenom, row.nom)} />
          <div style={{ minWidth: 0 }}>
            <p className="table__cell--strong">{row.nom_complet}</p>
            <span className="table__sub">{row.email}</span>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Rôle",
      render: (row) => (
        <Badge tone={getRoleTone(row.role)}>
          {resolveRoleLabel(row.role, row.role_libelle)}
        </Badge>
      ),
    },
    {
      key: "departement",
      header: "Département",
      render: (row) => (
        <div>
          <p>{row.departement.nom_departement}</p>
          <span className="table__sub">{row.departement.code_departement}</span>
        </div>
      ),
    },
    {
      key: "statut",
      header: "Statut",
      render: (row) => (
        <Badge tone={row.est_actif ? "success" : "danger"} dot>
          {row.est_actif ? "Actif" : "Désactivé"}
        </Badge>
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
            title="Modifier"
            aria-label={`Modifier ${row.nom_complet}`}
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              setResetTarget(row);
              setResetForm({ password: "", confirmation: "" });
            }}
            title="Réinitialiser le mot de passe"
            aria-label={`Réinitialiser le mot de passe de ${row.nom_complet}`}
          >
            <KeyRound size={16} />
          </button>
          <button
            type="button"
            className={row.est_actif ? "icon-btn icon-btn--danger" : "icon-btn"}
            onClick={() => setToggleTarget(row)}
            title={row.est_actif ? "Désactiver le compte" : "Réactiver le compte"}
            aria-label={
              row.est_actif
                ? `Désactiver ${row.nom_complet}`
                : `Réactiver ${row.nom_complet}`
            }
          >
            {row.est_actif ? <UserX size={16} /> : <UserCheck size={16} />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Organisation"
        title="Employés"
        subtitle="Gérez les comptes, les rôles et les rattachements départementaux."
        actions={
          <Button icon={<Plus size={17} />} onClick={openCreate}>
            Nouvel employé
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
              placeholder="Rechercher un nom, un email."
            />
          </div>
          <span className="badge badge--primary">{query.data?.count ?? 0} compte(s)</span>
        </div>

        {query.isError ? (
          <div style={{ padding: 20 }}>
            <ErrorState error={query.error} />
          </div>
        ) : rolesQuery.isError ? (
          <div style={{ padding: 20 }}>
            <ErrorState error={rolesQuery.error} />
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={query.data?.results ?? []}
            rowKey={(row) => row.id}
            isLoading={query.isLoading || rolesQuery.isLoading}
            emptyTitle="Aucun employé"
            emptyText="Créez le premier compte employé pour démarrer la gestion du parc."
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
        title={editing ? "Modifier l'employé" : "Nouvel employé"}
        subtitle={
          editing
            ? "Laissez le mot de passe vide pour le conserver."
            : "Un mot de passe initial est requis pour activer le compte."
        }
        size="lg"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setModalOpen(false)}
              disabled={saveMutation.isPending}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              form="employe-form"
              loading={saveMutation.isPending}
            >
              {editing ? "Enregistrer" : "Créer le compte"}
            </Button>
          </>
        }
      >
        <form id="employe-form" onSubmit={handleSubmit}>
          {globalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{globalError}</span>
            </div>
          )}
          <div className="form-grid">
            <Field label="Prénom" htmlFor="prenom" required error={errors.prenom}>
              <Input
                id="prenom"
                value={form.prenom}
                onChange={(event) =>
                  setForm((current) => ({ ...current, prenom: event.target.value }))
                }
                autoFocus
              />
            </Field>
            <Field label="Nom" htmlFor="nom" required error={errors.nom}>
              <Input
                id="nom"
                value={form.nom}
                onChange={(event) =>
                  setForm((current) => ({ ...current, nom: event.target.value }))
                }
              />
            </Field>
            <Field
              label="Email professionnel"
              htmlFor="email"
              required
              error={errors.email}
              className="field--full"
            >
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="prenom.nom@entreprise.fr"
              />
            </Field>
            <Field label="Téléphone" htmlFor="telephone" error={errors.telephone}>
              <Input
                id="telephone"
                value={form.telephone ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    telephone: event.target.value,
                  }))
                }
                placeholder="01 23 45 67 89"
              />
            </Field>
            <Field label="Rôle" htmlFor="role" required error={errors.role}>
              <Select
                id="role"
                value={form.role}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    role: event.target.value as Role,
                  }))
                }
              >
                <SelectOptions options={roleSelectOptions} />
              </Select>
            </Field>
            <Field
              label="Département"
              htmlFor="departement"
              required
              error={errors.departement}
            >
              <Select
                id="departement"
                value={form.departement || ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    departement: Number(event.target.value),
                  }))
                }
              >
                <option value="">Sélectionner.</option>
                <SelectOptions options={departementOptions} />
              </Select>
            </Field>
            <Field
              label={editing ? "Nouveau mot de passe (optionnel)" : "Mot de passe initial"}
              htmlFor="password"
              required={!editing}
              error={errors.password}
              hint={editing ? "Renseignez ce champ uniquement pour changer le mot de passe." : undefined}
            >
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={form.password ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
              />
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={resetTarget !== null}
        onClose={() => setResetTarget(null)}
        title="Réinitialiser le mot de passe"
        subtitle={resetTarget ? `Compte de ${resetTarget.nom_complet}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetTarget(null)}>
              Annuler
            </Button>
            <Button
              loading={resetMutation.isPending}
              icon={<ShieldCheck size={16} />}
              onClick={() => {
                if (resetForm.password !== resetForm.confirmation) {
                  toast.error(
                    "Confirmation invalide",
                    "Les deux mots de passe doivent être identiques.",
                  );
                  return;
                }
                if (!resetForm.password) {
                  toast.error("Mot de passe requis", "Saisissez un nouveau mot de passe.");
                  return;
                }
                resetMutation.mutate();
              }}
            >
              Réinitialiser
            </Button>
          </>
        }
      >
        <div className="stack">
          <Field label="Nouveau mot de passe" htmlFor="reset-password" required>
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              value={resetForm.password}
              onChange={(event) =>
                setResetForm((current) => ({
                  ...current,
                  password: event.target.value,
                }))
              }
            />
          </Field>
          <Field label="Confirmation" htmlFor="reset-confirmation" required>
            <Input
              id="reset-confirmation"
              type="password"
              autoComplete="new-password"
              value={resetForm.confirmation}
              onChange={(event) =>
                setResetForm((current) => ({
                  ...current,
                  confirmation: event.target.value,
                }))
              }
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={toggleTarget !== null}
        title={toggleTarget?.est_actif ? "Désactiver le compte" : "Réactiver le compte"}
        message={
          toggleTarget?.est_actif
            ? `${toggleTarget.nom_complet} ne pourra plus se connecter tant que le compte reste désactivé.`
            : `${toggleTarget?.nom_complet ?? "Cet employé"} pourra de nouveau accéder à la plateforme.`
        }
        confirmLabel={toggleTarget?.est_actif ? "Désactiver" : "Réactiver"}
        danger={toggleTarget?.est_actif}
        loading={toggleMutation.isPending}
        onConfirm={() => toggleMutation.mutate()}
        onClose={() => setToggleTarget(null)}
      />
    </>
  );
}
