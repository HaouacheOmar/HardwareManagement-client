import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Network, Pencil } from "lucide-react";
import { snmpCorrectionsApi } from "@/api/tracking";
import { getErrorMessage, getFieldErrors } from "@/api/client";
import type { Investissement } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { FormError } from "@/components/ui/FormError";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Input } from "@/components/ui/Field";
import { isSnmpMismatchHandler } from "@/lib/constants";
import { cn } from "@/lib/format";

interface SnmpMismatchWarningProps {
  equipementId: number;
  codeInventaire?: string;
  numeroSerieLu: string;
  numeroSerieAttendu: string;
  adresseIp?: string | null;
  message?: string;
  compact?: boolean;
  onBeforeAction?: () => void;
  onCorrected?: (updated: Investissement) => void;
  onIpChanged?: (updated: Investissement) => void;
}

export function SnmpMismatchWarning({
  equipementId,
  codeInventaire,
  numeroSerieLu,
  numeroSerieAttendu,
  adresseIp,
  message,
  compact = false,
  onBeforeAction,
  onCorrected,
  onIpChanged,
}: SnmpMismatchWarningProps) {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const canCorrect = isSnmpMismatchHandler(user);

  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [serieValue, setSerieValue] = useState(numeroSerieLu);
  const [correctionErrors, setCorrectionErrors] = useState<Record<string, string>>({});
  const [correctionGlobalError, setCorrectionGlobalError] = useState<string | null>(
    null,
  );

  const [ipOpen, setIpOpen] = useState(false);
  const [ipValue, setIpValue] = useState("");
  const [ipErrors, setIpErrors] = useState<Record<string, string>>({});
  const [ipGlobalError, setIpGlobalError] = useState<string | null>(null);

  const invalidateAfterAction = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["tracking"] }),
      queryClient.invalidateQueries({ queryKey: ["catalog"] }),
    ]);
  };

  const correctionMutation = useMutation({
    mutationFn: (numeroSerie: string) =>
      snmpCorrectionsApi.corrigerFiche(equipementId, {
        numero_serie: numeroSerie,
      }),
    onSuccess: async (updated) => {
      toast.success(
        "Fiche corrigée",
        `Le numéro de série de ${updated.code_inventaire} a été mis à jour.`,
      );
      setCorrectionOpen(false);
      setCorrectionErrors({});
      setCorrectionGlobalError(null);
      // Le formulaire ouvert est mis à jour tout de suite, avant de recharger les listes.
      onCorrected?.(updated);
      await invalidateAfterAction();
    },
    onError: (error) => {
      setCorrectionErrors(getFieldErrors(error));
      setCorrectionGlobalError(getErrorMessage(error));
    },
  });

  const ipMutation = useMutation({
    mutationFn: (adresseIpValue: string) =>
      snmpCorrectionsApi.changerAdresseIp(equipementId, {
        adresse_ip: adresseIpValue,
      }),
    onSuccess: async (updated) => {
      toast.success(
        "Adresse IP modifiée",
        `La supervision SNMP de ${updated.code_inventaire} utilise désormais ${updated.adresse_ip ?? "la nouvelle adresse"}.`,
      );
      setIpOpen(false);
      setIpErrors({});
      setIpGlobalError(null);
      // Le formulaire ouvert est mis à jour tout de suite, avant de recharger les listes.
      onIpChanged?.(updated);
      await invalidateAfterAction();
    },
    onError: (error) => {
      setIpErrors(getFieldErrors(error));
      setIpGlobalError(getErrorMessage(error));
    },
  });

  const openCorrection = () => {
    onBeforeAction?.();
    setSerieValue(numeroSerieLu);
    setCorrectionErrors({});
    setCorrectionGlobalError(null);
    setCorrectionOpen(true);
  };

  const openIpChange = () => {
    onBeforeAction?.();
    setIpValue("");
    setIpErrors({});
    setIpGlobalError(null);
    setIpOpen(true);
  };

  const handleCorrectionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Cette fenêtre peut être ouverte depuis un autre formulaire : on évite
    // que React l'envoie lui aussi.
    event.stopPropagation();
    setCorrectionErrors({});
    setCorrectionGlobalError(null);
    const value = serieValue.trim();
    if (!value) {
      setCorrectionErrors({
        numero_serie: "Le numéro de série à appliquer est obligatoire.",
      });
      return;
    }
    correctionMutation.mutate(value);
  };

  const handleIpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Cette fenêtre peut être ouverte depuis un autre formulaire : on évite
    // que React l'envoie lui aussi.
    event.stopPropagation();
    setIpErrors({});
    setIpGlobalError(null);
    const value = ipValue.trim();
    if (!value) {
      setIpErrors({ adresse_ip: "L'adresse IP est obligatoire." });
      return;
    }
    ipMutation.mutate(value);
  };

  const equipementLabel = codeInventaire ? ` ${codeInventaire}` : "";

  return (
    <div
      className={cn("snmp-mismatch", compact && "snmp-mismatch--compact")}
      role="alert"
    >
      <div className="snmp-mismatch__head">
        <span className="snmp-mismatch__icon" aria-hidden="true">
          <AlertTriangle size={18} />
        </span>
        <div>
          <p className="snmp-mismatch__title">
            Numéro de série SNMP incohérent
          </p>
          <p className="snmp-mismatch__subtitle">
            L'imprimante interrogée pour l'équipement{equipementLabel} ne
            correspond pas à sa fiche. La lecture est bloquée tant que la fiche
            ou l'adresse IP n'est pas corrigée.
          </p>
        </div>
      </div>

      <div className="snmp-mismatch__comparison">
        <div className="snmp-serial snmp-serial--read">
          <span className="snmp-serial__label">Série lue</span>
          <span className="snmp-serial__value mono">
            {numeroSerieLu || "Non lue"}
          </span>
          <span className="snmp-serial__hint">
            Numéro de série déclaré par l'imprimante via SNMP
          </span>
        </div>
        <div className="snmp-serial snmp-serial--expected">
          <span className="snmp-serial__label">Série de la fiche</span>
          <span className="snmp-serial__value mono">
            {numeroSerieAttendu || "Non renseignée"}
          </span>
          <span className="snmp-serial__hint">
            Numéro de série enregistré dans la fiche équipement
          </span>
        </div>
      </div>

      {message && <p className="snmp-mismatch__message">{message}</p>}

      {canCorrect ? (
        <div className="snmp-mismatch__actions">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={<Pencil size={15} />}
            onClick={openCorrection}
          >
            Corriger la fiche
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={<Network size={15} />}
            onClick={openIpChange}
          >
            Changer l'adresse IP
          </Button>
        </div>
      ) : (
        <p className="snmp-mismatch__restricted">
          Les actions de correction sont réservées à l'administrateur IT et à
          l'opérateur IT disposant du privilège de supervision SNMP.
        </p>
      )}

      <Modal
        open={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
        title="Corriger la fiche équipement"
        subtitle={
          codeInventaire
            ? `Équipement ${codeInventaire}`
            : "Remplacer le numéro de série de la fiche par la série lue"
        }
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setCorrectionOpen(false)}
              disabled={correctionMutation.isPending}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              form="snmp-correction-form"
              loading={correctionMutation.isPending}
              icon={<Pencil size={15} />}
            >
              Corriger la fiche
            </Button>
          </>
        }
      >
        <form id="snmp-correction-form" onSubmit={handleCorrectionSubmit}>
          <FormError message={correctionGlobalError} />
          <div className="stack">
            <div className="snmp-mismatch__comparison">
              <div className="snmp-serial snmp-serial--read">
                <span className="snmp-serial__label">Série lue</span>
                <span className="snmp-serial__value mono">
                  {numeroSerieLu || "Non lue"}
                </span>
              </div>
              <div className="snmp-serial snmp-serial--expected">
                <span className="snmp-serial__label">Série de la fiche</span>
                <span className="snmp-serial__value mono">
                  {numeroSerieAttendu || "Non renseignée"}
                </span>
              </div>
            </div>
            <Field
              label="Numéro de série à appliquer à la fiche"
              htmlFor="snmp-correction-serie"
              required
              error={correctionErrors.numero_serie}
              hint="Par défaut, la série lue par SNMP est appliquée. L'alerte sera clôturée après correction."
            >
              <Input
                id="snmp-correction-serie"
                value={serieValue}
                onChange={(event) => setSerieValue(event.target.value)}
                autoFocus
              />
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={ipOpen}
        onClose={() => setIpOpen(false)}
        title="Changer l'adresse IP SNMP"
        subtitle={
          codeInventaire
            ? `Équipement ${codeInventaire}`
            : "Attribuer la bonne adresse IP à l'équipement"
        }
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setIpOpen(false)}
              disabled={ipMutation.isPending}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              form="snmp-ip-form"
              loading={ipMutation.isPending}
              icon={<Network size={15} />}
            >
              Enregistrer l'adresse IP
            </Button>
          </>
        }
      >
        <form id="snmp-ip-form" onSubmit={handleIpSubmit}>
          <FormError message={ipGlobalError} />
          <div className="stack">
            <p className="help-text">
              Adresse IP actuelle sur la fiche :{" "}
              <span className="mono">{adresseIp || "non renseignée"}</span>. La
              lecture SNMP sera de nouveau autorisée après validation de la
              nouvelle adresse.
            </p>
            <Field
              label="Nouvelle adresse IP"
              htmlFor="snmp-nouvelle-ip"
              required
              error={ipErrors.adresse_ip}
              hint="L'adresse IP doit être unique dans le parc."
            >
              <Input
                id="snmp-nouvelle-ip"
                value={ipValue}
                onChange={(event) => setIpValue(event.target.value)}
                placeholder="192.168.10.24"
                autoFocus
              />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
