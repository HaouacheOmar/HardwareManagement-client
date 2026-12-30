import { useState } from "react";
import { Plus, Printer } from "lucide-react";
import type { Investissement } from "@/api/types";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { canManageDepartmentAssets, canManageStockOrSuivi } from "@/lib/constants";
import { ConsommableFormModal } from "./installations/ConsommableFormModal";
import { ConsommablesSection } from "./installations/ConsommablesSection";
import { EquipementFormModal } from "./installations/EquipementFormModal";
import { EquipementsSection } from "./installations/EquipementsSection";

type Section = "equipements" | "consommables";

/** Fenêtre ouverte ; `target` est l'équipement à modifier, s'il est connu. */
type OpenModal =
  | { type: "equipement"; target: Investissement | null }
  | { type: "consommable" };

export function InstallationsPage() {
  const { user } = useAuth();
  const canInstallConsommable = canManageDepartmentAssets(user);
  const isIt = canManageStockOrSuivi(user);
  const [section, setSection] = useState<Section>("equipements");
  const [modal, setModal] = useState<OpenModal | null>(null);

  const closeModal = () => setModal(null);
  const handleSaved = (saved: Section) => {
    closeModal();
    setSection(saved);
  };

  return (
    <>
      <PageHeader
        eyebrow="Suivi d'exploitation"
        title="Installations"
        subtitle="Installation et modification réseau/SNMP des équipements, et pose/retrait des consommables."
        actions={
          canInstallConsommable ? (
            <>
              {isIt && (
                <Button
                  variant="secondary"
                  icon={<Printer size={17} />}
                  onClick={() => setModal({ type: "equipement", target: null })}
                >
                  Installer un équipement
                </Button>
              )}
              <Button
                icon={<Plus size={17} />}
                onClick={() => setModal({ type: "consommable" })}
              >
                Installer un consommable
              </Button>
            </>
          ) : undefined
        }
      />

      <div style={{ marginBottom: 16 }}>
        <Tabs
          options={[
            { value: "equipements", label: "Équipements (Réseau & SNMP)" },
            { value: "consommables", label: "Consommables" },
          ]}
          value={section}
          onChange={(value) => setSection(value as Section)}
        />
      </div>

      {/* On cache l'onglet inactif sans le détruire : ses filtres sont gardés. */}
      <div hidden={section !== "equipements"}>
        <EquipementsSection
          canInstall={isIt}
          onEdit={(target) => setModal({ type: "equipement", target })}
        />
      </div>
      <div hidden={section !== "consommables"}>
        <ConsommablesSection canRetire={isIt} />
      </div>

      {modal?.type === "equipement" && (
        <EquipementFormModal
          target={modal.target}
          onClose={closeModal}
          onSaved={() => handleSaved("equipements")}
        />
      )}
      {modal?.type === "consommable" && (
        <ConsommableFormModal
          onClose={closeModal}
          onSaved={() => handleSaved("consommables")}
        />
      )}
    </>
  );
}
