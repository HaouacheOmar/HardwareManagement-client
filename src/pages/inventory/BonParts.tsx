import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { Download, Eye } from "lucide-react";
import type { Affectation, Dotation } from "@/api/types";
import { getErrorMessage } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Column } from "@/components/ui/DataTable";
import { DateRangeFilter, type DateRangeValue } from "@/components/ui/DateRangeFilter";
import { DetailGrid, DetailItem } from "@/components/ui/DetailGrid";
import { Field, Input, Select, SelectOptions, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { isItDepartment, type BadgeTone } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import type { BonForm } from "./useBonForm";

/** Ce qu'un bon d'affectation et un bon de dotation ont en commun. */
type Bon = Affectation | Dotation;

function dateDuBon(bon: Bon): string {
  return "date_affectation" in bon ? bon.date_affectation : bon.date_dotation;
}

/** Page, période et département choisis au-dessus de la liste des bons. */
export function useBonFilters() {
  const [page, setPage] = useState(1);
  const [periode, setPeriode] = useState<DateRangeValue>({ from: "", to: "" });
  const [departementId, setDepartementId] = useState("");

  return {
    periode,
    departementId,
    setPage,
    // Changer un filtre ramène à la première page.
    setPeriode: (value: DateRangeValue) => {
      setPeriode(value);
      setPage(1);
    },
    setDepartementId: (value: string) => {
      setDepartementId(value);
      setPage(1);
    },
    params: {
      page,
      date_debut: periode.from || undefined,
      date_fin: periode.to || undefined,
      departement_id: departementId || undefined,
    },
  };
}

export function BonToolbar({
  filters,
  departementOptions,
  help,
  count,
}: {
  filters: ReturnType<typeof useBonFilters>;
  departementOptions: BonForm["departementOptions"];
  help: string;
  count: number;
}) {
  const { user } = useAuth();

  return (
    <div className="toolbar">
      <div className="toolbar__filters">
        <span className="help-text">{help}</span>
        {isItDepartment(user) && (
          <Select
            value={filters.departementId}
            onChange={(event) => filters.setDepartementId(event.target.value)}
            aria-label="Filtrer par département bénéficiaire"
            style={{ width: 235 }}
          >
            <option value="">Tous les départements</option>
            <SelectOptions options={departementOptions} />
          </Select>
        )}
        <DateRangeFilter value={filters.periode} onChange={filters.setPeriode} />
      </div>
      <span className="badge badge--primary">{count} bon(s)</span>
    </div>
  );
}

/** Télécharge le bon PDF et prévient l'utilisateur du résultat. */
export function useBonPdf(download: (id: number) => Promise<void>, nom: string) {
  const toast = useToast();
  return useMutation({
    mutationFn: download,
    onSuccess: () =>
      toast.success(
        "Bon téléchargé",
        `Le ${nom} a été enregistré sur votre poste.`,
      ),
    onError: (error) => toast.error("Génération impossible", getErrorMessage(error)),
  });
}

/** Colonnes communes ; `lignes` est la colonne propre à chaque type de bon. */
export function bonColumns<T extends Bon>({
  icon,
  tone,
  lignes,
  onView,
  onPdf,
}: {
  icon: ReactNode;
  tone: BadgeTone;
  lignes: Column<T>;
  onView: (bon: T) => void;
  onPdf: (id: number) => void;
}): Column<T>[] {
  return [
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <div>
          <p className="table__cell--strong">{formatDate(dateDuBon(row))}</p>
          <span className="table__sub">Bon #{row.id}</span>
        </div>
      ),
    },
    {
      key: "trajet",
      header: "Mouvement",
      render: (row) => (
        <div className="inline" style={{ flexWrap: "nowrap" }}>
          <Badge>{row.dept_source.code_departement}</Badge>
          {icon}
          <Badge tone={tone}>{row.dept_destinataire.code_departement}</Badge>
        </div>
      ),
    },
    lignes,
    {
      key: "transmetteur",
      header: "Transmetteur",
      render: (row) => (
        <div>
          <p>{row.employe_transmetteur}</p>
          <span className="table__sub">
            Opérateur : {row.employe_operateur.nom_complet}
          </span>
        </div>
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
            onClick={() => onView(row)}
            title="Consulter"
            aria-label="Consulter le bon"
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onPdf(row.id)}
            title="Générer le bon PDF"
            aria-label="Générer le bon PDF"
          >
            <Download size={16} />
          </button>
        </div>
      ),
    },
  ];
}

export function BonHeaderFields({
  form,
  errors,
}: {
  form: BonForm;
  errors: Record<string, string>;
}) {
  const { enTete, setChamp } = form;

  return (
    <div className="form-grid">
      <Field
        label="Département émetteur"
        htmlFor="dept-source"
        hint="Département émetteur unique : le service informatique."
        error={errors.dept_source_id}
      >
        <Input id="dept-source" value={form.emetteurLabel} readOnly />
      </Field>
      <Field
        label="Département destinataire"
        htmlFor="dept-dest"
        required
        error={errors.dept_destinataire_id}
      >
        <Select
          id="dept-dest"
          value={enTete.destinataireId || ""}
          onChange={(event) =>
            setChamp({ destinataireId: Number(event.target.value) })
          }
        >
          <option value="">Sélectionner…</option>
          <SelectOptions options={form.departementOptions} />
        </Select>
      </Field>
      <Field
        label="Employé transmetteur"
        htmlFor="transmetteur"
        required
        error={errors.employe_transmetteur}
        className="field--full"
      >
        <Input
          id="transmetteur"
          value={enTete.transmetteur}
          onChange={(event) => setChamp({ transmetteur: event.target.value })}
          placeholder="Nom et prénom du transmetteur"
          maxLength={255}
        />
      </Field>
      <Field label="Observation" htmlFor="observation" className="field--full">
        <Textarea
          id="observation"
          value={enTete.observation}
          onChange={(event) => setChamp({ observation: event.target.value })}
          placeholder="Contexte, référence de commande…"
        />
      </Field>
    </div>
  );
}

export function BonDetailModal({
  bon,
  title,
  isDownloading,
  onClose,
  onPdf,
  children,
}: {
  bon: Bon | null;
  title: string;
  isDownloading: boolean;
  onClose: () => void;
  onPdf: (id: number) => void;
  children: ReactNode;
}) {
  if (!bon) return null;

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      subtitle={`Bon #${bon.id}`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          <Button
            icon={<Download size={16} />}
            loading={isDownloading}
            onClick={() => onPdf(bon.id)}
          >
            Générer le bon PDF
          </Button>
        </>
      }
    >
      <div className="stack">
        <DetailGrid>
          <DetailItem label="Émetteur" value={bon.dept_source.nom_departement} />
          <DetailItem
            label="Destinataire"
            value={bon.dept_destinataire.nom_departement}
          />
          <DetailItem label="Transmetteur" value={bon.employe_transmetteur} />
          <DetailItem label="Opérateur" value={bon.employe_operateur.nom_complet} />
          <DetailItem label="Date" value={formatDateTime(dateDuBon(bon))} />
          <DetailItem label="Observation" value={bon.observation || "—"} />
        </DetailGrid>
        <div className="divider" />
        <div className="stack" style={{ gap: 8 }}>
          {children}
        </div>
      </div>
    </Modal>
  );
}
