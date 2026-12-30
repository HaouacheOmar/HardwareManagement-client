import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Building2,
  CalendarDays,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { authApi } from "@/api/organization";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { FormError } from "@/components/ui/FormError";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { getRoleLabelForUser, getRoleTone } from "@/lib/constants";
import { formatDate, getInitials } from "@/lib/format";
import { ProfileForm } from "./ProfileForm";

interface PasswordForm {
  ancien: string;
  nouveau: string;
  confirmation: string;
}

const EMPTY_FORM: PasswordForm = {
  ancien: "",
  nouveau: "",
  confirmation: "",
};

export function ProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState<PasswordForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      authApi.changePassword({
        ancien_mot_de_passe: form.ancien,
        nouveau_mot_de_passe: form.nouveau,
        confirmation: form.confirmation,
      }),
    onSuccess: () => {
      toast.success("Mot de passe mis à jour", "Votre nouveau mot de passe est actif.");
      setForm(EMPTY_FORM);
      setErrors({});
      setGlobalError(null);
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  if (!user) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGlobalError(null);
    setErrors({});

    if (!form.ancien || !form.nouveau || !form.confirmation) {
      setGlobalError("Tous les champs sont obligatoires.");
      return;
    }
    if (form.nouveau !== form.confirmation) {
      setErrors({ confirmation: "La confirmation ne correspond pas." });
      return;
    }

    mutation.mutate();
  };

  return (
    <>
      <PageHeader
        eyebrow="Compte"
        title="Mon profil"
        subtitle="Mettez à jour vos informations et votre mot de passe."
      />

      <div className="profile-grid">
        <Card>
          <CardBody>
            <div className="profile-card">
              <Avatar
                initials={getInitials(user.prenom, user.nom)}
                size="lg"
                title={user.nom_complet}
              />
              <p className="profile-card__name">{user.nom_complet}</p>
              <p className="profile-card__email">{user.email}</p>
              <div className="profile-card__badges">
                <Badge tone={getRoleTone(user.role)}>{getRoleLabelForUser(user)}</Badge>
                {user.departement.est_service_it && (
                  <Badge tone="info">Service informatique</Badge>
                )}
                <Badge tone={user.est_actif ? "success" : "danger"} dot>
                  {user.est_actif ? "Compte actif" : "Compte désactivé"}
                </Badge>
              </div>
            </div>

            <div className="divider" />

            <div className="stack" style={{ gap: 12 }}>
              <p className="inline text-secondary" style={{ fontSize: 13 }}>
                <Mail size={15} /> {user.email}
              </p>
              <p className="inline text-secondary" style={{ fontSize: 13 }}>
                <Phone size={15} /> {user.telephone || "Téléphone non renseigné"}
              </p>
              <p className="inline text-secondary" style={{ fontSize: 13 }}>
                <Building2 size={15} /> {user.departement.nom_departement} (
                {user.departement.code_departement})
              </p>
              <p className="inline text-secondary" style={{ fontSize: 13 }}>
                <CalendarDays size={15} /> Compte créé le{" "}
                {formatDate(user.date_creation)}
              </p>
            </div>
          </CardBody>
        </Card>

        <div className="stack">
          <Card>
            <CardHeader
              title="Mes informations"
              subtitle="Votre nom apparaît sur les bons et dans l'historique"
            />
            <CardBody>
              <ProfileForm user={user} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Détails du compte"
              subtitle="Gérés par l'administrateur IT"
            />
            <CardBody>
              <DetailGrid>
                <DetailItem label="Rôle" value={getRoleLabelForUser(user)} />
                <DetailItem label="Département" value={user.departement.nom_departement} />
                <DetailItem label="Code" value={user.departement.code_departement} />
                <DetailItem
                  label="Service IT"
                  value={user.departement.est_service_it ? "Oui" : "Non"}
                />
              </DetailGrid>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Sécurité"
              subtitle="Modifier le mot de passe de votre compte"
              actions={<KeyRound size={18} color="var(--text-muted)" />}
            />
            <CardBody>
              <form onSubmit={handleSubmit}>
                <FormError message={globalError} />
                <div className="stack">
                  <Field
                    label="Mot de passe actuel"
                    htmlFor="ancien"
                    required
                    error={errors.ancien_mot_de_passe ?? errors.ancien}
                  >
                    <Input
                      id="ancien"
                      type="password"
                      autoComplete="current-password"
                      value={form.ancien}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          ancien: event.target.value,
                        }))
                      }
                    />
                  </Field>
                  <div className="field-row">
                    <Field
                      label="Nouveau mot de passe"
                      htmlFor="nouveau"
                      required
                      error={errors.nouveau_mot_de_passe ?? errors.nouveau}
                    >
                      <Input
                        id="nouveau"
                        type="password"
                        autoComplete="new-password"
                        value={form.nouveau}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            nouveau: event.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field
                      label="Confirmation"
                      htmlFor="confirmation"
                      required
                      error={errors.confirmation}
                    >
                      <Input
                        id="confirmation"
                        type="password"
                        autoComplete="new-password"
                        value={form.confirmation}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            confirmation: event.target.value,
                          }))
                        }
                      />
                    </Field>
                  </div>
                  <div className="inline inline--end">
                    <Button
                      type="submit"
                      icon={<ShieldCheck size={16} />}
                      loading={mutation.isPending}
                    >
                      Mettre à jour le mot de passe
                    </Button>
                  </div>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
