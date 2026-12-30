import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { rolesApi } from "@/api/organization";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type {
  PermissionDefinition,
  RoleMetier,
  RoleMetierPayload,
} from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { SearchInput } from "@/components/ui/SearchInput";
import { ErrorState } from "@/components/feedback/ErrorState";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { canManageRoles } from "@/lib/constants";

interface RoleFormState {
  libelle: string;
  code: string;
  description: string;
  permissions: string[];
}

const EMPTY_FORM: RoleFormState = {
  libelle: "",
  code: "",
  description: "",
  permissions: [],
};

/** Rôles système figés, sauf les privilèges de l'opérateur IT (miroir du backend). */
function isEditable(role: RoleMetier): boolean {
  return !role.est_systeme || role.code === "OPERATEUR_IT";
}

export function RolesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const canWrite = canManageRoles(user);

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RoleMetier | null>(null);
  const [form, setForm] = useState<RoleFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RoleMetier | null>(null);

  const rolesQuery = useQuery({
    queryKey: queryKeys.roles({ page_size: 100 }),
    queryFn: () => rolesApi.list({ page_size: 100 }),
  });

  const catalogueQuery = useQuery({
    queryKey: queryKeys.permissionsCatalogue,
    queryFn: () => rolesApi.catalogue(),
    staleTime: 120_000,
  });

  const permissions: PermissionDefinition[] =
    catalogueQuery.data?.permissions ?? [];

  const permissionLabels = useMemo(
    () =>
      new Map(permissions.map((permission) => [permission.code, permission.libelle])),
    [permissions],
  );

  const permissionGroups = useMemo(() => {
    const groups = new Map<string, PermissionDefinition[]>();
    for (const permission of permissions) {
      // Réservé au rôle système ADMIN_IT : le backend refuse de l'attribuer.
      if (permission.code === "gerer_roles") continue;
      const current = groups.get(permission.categorie) ?? [];
      current.push(permission);
      groups.set(permission.categorie, current);
    }
    return Array.from(groups.entries());
  }, [permissions]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["organization"] });
    await queryClient.invalidateQueries({ queryKey: queryKeys.auth });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: RoleMetierPayload) =>
      editing
        ? rolesApi.update(editing.id, payload)
        : rolesApi.create(payload),
    onSuccess: async () => {
      toast.success(
        editing ? "Rôle mis à jour" : "Rôle créé",
        editing
          ? "Les privilèges du rôle ont été enregistrés."
          : "Le nouveau rôle est disponible pour les comptes employés.",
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

  const deleteMutation = useMutation({
    mutationFn: (role: RoleMetier) => rolesApi.remove(role.id),
    onSuccess: async () => {
      toast.success("Rôle supprimé", "Le rôle personnalisé a été retiré.");
      setDeleteTarget(null);
      await invalidate();
    },
    onError: (error) => {
      toast.error("Suppression impossible", getErrorMessage(error));
      setDeleteTarget(null);
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const openEdit = (role: RoleMetier) => {
    if (!isEditable(role)) return;
    setEditing(role);
    setForm({
      libelle: role.libelle,
      code: role.code,
      description: role.description ?? "",
      permissions: [...role.permissions],
    });
    setErrors({});
    setGlobalError(null);
    setModalOpen(true);
  };

  const togglePermission = (code: string) => {
    setForm((current) => ({
      ...current,
      permissions: current.permissions.includes(code)
        ? current.permissions.filter((item) => item !== code)
        : [...current.permissions, code],
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);

    if (!form.libelle.trim()) {
      setErrors({ libelle: "Le libellé du rôle est obligatoire." });
      return;
    }

    const code = form.code.trim().toUpperCase();
    if (!editing && code && !/^[A-Z0-9_]{2,50}$/.test(code)) {
      setErrors({
        code: "Utilisez uniquement des lettres majuscules, des chiffres et des tirets bas (2 à 50 caractères).",
      });
      return;
    }

    const payload: RoleMetierPayload = {
      libelle: form.libelle.trim(),
      description: form.description.trim(),
      permissions: form.permissions,
    };
    if (!editing && code) payload.code = code;

    saveMutation.mutate(payload);
  };

  const filteredRoles = useMemo(() => {
    const term = search.trim().toLowerCase();
    const roles = rolesQuery.data?.results ?? [];
    if (!term) return roles;
    return roles.filter((role) =>
      [role.libelle, role.code, role.description]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [rolesQuery.data, search]);

  const columns: Column<RoleMetier>[] = [
    {
      key: "role",
      header: "Rôle",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{row.libelle}</p>
          <span className="table__sub mono">{row.code}</span>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (row) =>
        row.est_systeme ? (
          <Badge tone="primary">
            <Lock size={12} /> Système
          </Badge>
        ) : (
          <Badge tone="info">Personnalisé</Badge>
        ),
    },
    {
      key: "description",
      header: "Description",
      render: (row) =>
        row.description ? (
          <span>{row.description}</span>
        ) : (
          <span className="text-muted">-</span>
        ),
    },
    {
      key: "permissions",
      header: "Privilèges",
      render: (row) =>
        row.permissions.length > 0 ? (
          <div className="permission-badges">
            {row.permissions.map((code) => (
              <Badge key={code} tone="neutral">
                {permissionLabels.get(code) ?? code}
              </Badge>
            ))}
          </div>
        ) : (
          <span className="text-muted">Aucun privilège</span>
        ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      className: "table__cell--actions",
      render: (row) =>
        !isEditable(row) ? (
          <span className="text-muted inline" style={{ fontSize: 12 }}>
            <Lock size={13} /> Protégé
          </span>
        ) : canWrite ? (
          <div className="table-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => openEdit(row)}
              title="Modifier le rôle"
              aria-label={`Modifier le rôle ${row.libelle}`}
            >
              <Pencil size={16} />
            </button>
            {!row.est_systeme && (
              <button
                type="button"
                className="icon-btn icon-btn--danger"
                onClick={() => setDeleteTarget(row)}
                title="Supprimer le rôle"
                aria-label={`Supprimer le rôle ${row.libelle}`}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ) : (
          <span className="text-muted">-</span>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Organisation"
        title="Rôles & privilèges"
        subtitle="Créez des rôles personnalisés et attribuez leurs privilèges. Parmi les rôles système, seuls les privilèges de l'opérateur IT sont modifiables."
        actions={
          canWrite ? (
            <Button icon={<Plus size={17} />} onClick={openCreate}>
              Nouveau rôle
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="toolbar">
          <div className="toolbar__filters">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Rechercher un rôle, un code, une description."
            />
          </div>
          <span className="badge badge--primary">
            {filteredRoles.length} rôle(s)
          </span>
        </div>

        {rolesQuery.isError ? (
          <div style={{ padding: 20 }}>
            <ErrorState error={rolesQuery.error} />
          </div>
        ) : catalogueQuery.isError ? (
          <div style={{ padding: 20 }}>
            <ErrorState error={catalogueQuery.error} />
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={filteredRoles}
            rowKey={(row) => row.id}
            isLoading={rolesQuery.isLoading || catalogueQuery.isLoading}
            emptyTitle="Aucun rôle"
            emptyText="Créez un rôle personnalisé pour attribuer des privilèges ciblés à vos collaborateurs."
          />
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Modifier le rôle" : "Nouveau rôle"}
        subtitle={
          editing?.est_systeme
            ? "Rôle système : seuls ses privilèges sont modifiables."
            : editing
            ? "Le code technique d'un rôle existant reste inchangé."
            : "Le code technique est généré automatiquement s'il est laissé vide."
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
              form="role-form"
              loading={saveMutation.isPending}
              icon={<ShieldCheck size={16} />}
            >
              {editing ? "Enregistrer" : "Créer le rôle"}
            </Button>
          </>
        }
      >
        <form id="role-form" onSubmit={handleSubmit}>
          {globalError && (
            <div className="error-state form-error-banner" role="alert">
              <span>{globalError}</span>
            </div>
          )}
          <div className="stack">
            <div className="form-grid">
              <Field
                label="Libellé"
                htmlFor="role-libelle"
                required
                error={errors.libelle}
              >
                <Input
                  id="role-libelle"
                  value={form.libelle}
                  disabled={editing?.est_systeme}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      libelle: event.target.value,
                    }))
                  }
                  placeholder="Ex. Technicien réseau"
                  autoFocus
                />
              </Field>
              <Field
                label="Code technique"
                htmlFor="role-code"
                error={errors.code}
                hint={
                  editing
                    ? undefined
                    : "Optionnel. Majuscules, chiffres et tirets bas."
                }
              >
                <Input
                  id="role-code"
                  value={form.code}
                  disabled={Boolean(editing)}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      code: event.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="TECHNICIEN_RESEAU"
                />
              </Field>
              <Field
                label="Description"
                htmlFor="role-description"
                error={errors.description}
                className="field--full"
              >
                <Textarea
                  id="role-description"
                  rows={2}
                  value={form.description}
                  disabled={editing?.est_systeme}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Précisez le périmètre de responsabilités de ce rôle."
                />
              </Field>
            </div>

            <div>
              <p className="permission-group__title">Privilèges assignables</p>
              {catalogueQuery.isLoading ? (
                <p className="help-text">Chargement des privilèges...</p>
              ) : (
                <div className="permission-groups">
                  {permissionGroups.map(([categorie, items]) => (
                    <div key={categorie}>
                      <p className="permission-group__title">{categorie}</p>
                      <div className="permission-grid">
                        {items.map((permission) => (
                          <label
                            key={permission.code}
                            className="permission-option"
                          >
                            <input
                              type="checkbox"
                              checked={form.permissions.includes(permission.code)}
                              onChange={() => togglePermission(permission.code)}
                            />
                            <span>
                              <span className="permission-option__label">
                                {permission.libelle}
                              </span>
                              <span className="permission-option__desc">
                                {permission.description}
                              </span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {errors.permissions && (
                <span className="field__error" role="alert">
                  {errors.permissions}
                </span>
              )}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Supprimer le rôle"
        message={
          deleteTarget
            ? `Le rôle « ${deleteTarget.libelle} » sera supprimé définitivement. Il ne doit plus être attribué à aucun employé.`
            : ""
        }
        confirmLabel="Supprimer"
        danger
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
