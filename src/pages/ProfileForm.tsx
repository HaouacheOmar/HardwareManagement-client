import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { authApi } from "@/api/organization";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import { queryKeys } from "@/api/queryKeys";
import type { EmployeProfile } from "@/api/types";
import { useToast } from "@/contexts/ToastContext";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { FormError } from "@/components/ui/FormError";

/** Nom, prénom et téléphone : ce que chacun peut modifier sur son compte. */
export function ProfileForm({ user }: { user: EmployeProfile }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState({
    prenom: user.prenom,
    nom: user.nom,
    telephone: user.telephone ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.auth, profile);
      toast.success("Profil mis à jour", "Vos informations ont été enregistrées.");
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      setGlobalError(getErrorMessage(error));
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setGlobalError(null);
    const payload = {
      prenom: form.prenom.trim(),
      nom: form.nom.trim(),
      telephone: form.telephone.trim(),
    };
    if (!payload.prenom || !payload.nom) {
      setGlobalError("Le nom et le prénom sont obligatoires.");
      return;
    }
    mutation.mutate(payload);
  };

  const setField = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <form onSubmit={handleSubmit}>
      <FormError message={globalError} />
      <div className="stack">
        <div className="field-row">
          <Field label="Prénom" htmlFor="prenom" required error={errors.prenom}>
            <Input
              id="prenom"
              autoComplete="given-name"
              maxLength={100}
              value={form.prenom}
              onChange={(event) => setField("prenom", event.target.value)}
            />
          </Field>
          <Field label="Nom" htmlFor="nom" required error={errors.nom}>
            <Input
              id="nom"
              autoComplete="family-name"
              maxLength={100}
              value={form.nom}
              onChange={(event) => setField("nom", event.target.value)}
            />
          </Field>
        </div>
        <Field label="Téléphone" htmlFor="telephone" error={errors.telephone}>
          <Input
            id="telephone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            value={form.telephone}
            onChange={(event) => setField("telephone", event.target.value)}
          />
        </Field>
        <div className="inline inline--end">
          <Button type="submit" icon={<Save size={16} />} loading={mutation.isPending}>
            Enregistrer
          </Button>
        </div>
      </div>
    </form>
  );
}
