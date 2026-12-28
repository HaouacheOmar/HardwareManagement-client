import {
  Check,
  Moon,
  Palette,
  PawPrint,
  RotateCcw,
  Sun,
  Type,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { PETS, POKEMON_GENERATIONS, type PetId } from "@/config/pets";
import { PetFigure } from "@/components/ui/PetWidget";

const GEN_REGIONS: Record<number, string> = {
  1: "Kanto",
  2: "Johto",
  3: "Hoenn",
  4: "Sinnoh",
  5: "Unys",
  6: "Kalos",
  7: "Alola",
  8: "Galar",
  9: "Paldea",
};
import {
  FONTS,
  PALETTES,
  getFont,
  getPalette,
  type FontDefinition,
} from "@/config/preferences";
import { cn } from "@/lib/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

const FONT_GROUPS: { id: FontDefinition["category"]; label: string }[] = [
  { id: "sans", label: "Sans-serif" },
  { id: "serif", label: "Serif" },
  { id: "mono", label: "Monospace" },
];

export function SettingsPage() {
  const {
    theme,
    setTheme,
    palette: paletteId,
    setPalette,
    font: fontId,
    setFont,
    pet,
    setPet,
    resetPreferences,
  } = useTheme();

  const activeFont = getFont(fontId);
  const activePalette = getPalette(paletteId);
  const isDark = theme === "dark";

  return (
    <>
      <PageHeader
        eyebrow="Préférences"
        title="Paramètres"
        subtitle="Personnalisez l'apparence de votre espace : thème, palette de couleurs et police d'écriture."
        actions={
          <Button
            variant="secondary"
            icon={<RotateCcw size={16} />}
            onClick={resetPreferences}
          >
            Réinitialiser l'apparence
          </Button>
        }
      />

      <div className="settings-stack">
        <Card>
          <CardHeader
            title="Thème"
            subtitle="Choisissez entre le mode clair et le mode sombre bleu nuit."
            actions={
              isDark ? (
                <Moon size={18} color="var(--text-muted)" />
              ) : (
                <Sun size={18} color="var(--text-muted)" />
              )
            }
          />
          <CardBody>
            <div className="theme-options" role="group" aria-label="Thème">
              <button
                type="button"
                className={cn(
                  "theme-option",
                  !isDark && "theme-option--active",
                )}
                onClick={() => setTheme("light")}
                aria-pressed={!isDark}
              >
                <span className="theme-option__preview theme-option__preview--light" aria-hidden>
                  <span className="theme-option__mini-sidebar" />
                  <span className="theme-option__mini-body">
                    <span />
                    <span />
                    <span />
                  </span>
                </span>
                <span className="theme-option__label">
                  <Sun size={16} />
                  Clair
                  {!isDark && <Check size={16} className="theme-option__check" />}
                </span>
              </button>

              <button
                type="button"
                className={cn(
                  "theme-option",
                  isDark && "theme-option--active",
                )}
                onClick={() => setTheme("dark")}
                aria-pressed={isDark}
              >
                <span className="theme-option__preview theme-option__preview--dark" aria-hidden>
                  <span className="theme-option__mini-sidebar" />
                  <span className="theme-option__mini-body">
                    <span />
                    <span />
                    <span />
                  </span>
                </span>
                <span className="theme-option__label">
                  <Moon size={16} />
                  Sombre (bleu nuit)
                  {isDark && <Check size={16} className="theme-option__check" />}
                </span>
              </button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Compagnon"
            subtitle="Choisissez le petit compagnon affiché dans la barre supérieure, à côté du calendrier."
            actions={<PawPrint size={18} color="var(--text-muted)" />}
          />
          <CardBody>
            <div className="pet-grid" role="group" aria-label="Compagnons">
              {PETS.filter((item) => item.category === "classic").map((item) => {
                const selected = item.id === pet;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={cn(
                      "pet-card",
                      selected && "pet-card--active",
                    )}
                    onClick={() => setPet(item.id)}
                    aria-pressed={selected}
                  >
                    <span className="pet-card__preview" aria-hidden>
                      {item.id === "none" ? (
                        <span className="pet-card__none">—</span>
                      ) : (
                        <PetFigure pet={item.id} className="pet-figure--card" />
                      )}
                    </span>
                    <span className="pet-card__body">
                      <span className="pet-card__label">
                        {item.label}
                        {selected && <Check size={14} />}
                      </span>
                      <span className="pet-card__desc">{item.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {POKEMON_GENERATIONS.map((generation) => {
              const list = PETS.filter(
                (item) =>
                  item.category === "pokemon" &&
                  "generation" in item &&
                  item.generation === generation,
              );
              if (list.length === 0) return null;
              return (
                <div key={generation} className="pet-group">
                  <p className="pet-group__title">
                    Pokémon · Génération {generation}
                    {GEN_REGIONS[generation]
                      ? ` — ${GEN_REGIONS[generation]}`
                      : ""}
                  </p>
                  <div
                    className="pet-grid"
                    role="group"
                    aria-label={`Pokémon génération ${generation}`}
                  >
                    {list.map((item) => {
                      const selected = item.id === pet;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={cn(
                            "pet-card",
                            selected && "pet-card--active",
                          )}
                          onClick={() => setPet(item.id as PetId)}
                          aria-pressed={selected}
                        >
                          <span className="pet-card__preview" aria-hidden>
                            <PetFigure
                              pet={item.id as Exclude<PetId, "none">}
                              className="pet-figure--card"
                            />
                          </span>
                          <span className="pet-card__body">
                            <span className="pet-card__label">
                              {item.label}
                              {selected && <Check size={14} />}
                            </span>
                            <span className="pet-card__desc">
                              {item.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <p className="settings-hint">
              Astuce : dans la barre supérieure, survolez ou cliquez sur le
              compagnon pour déclencher son effet (éclair, flamme, gouttes
              d&apos;eau ou feuilles pour les Pokémon), double-cliquez pour le
              faire sauter et glissez-le pour le déplacer.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Palette de couleurs"
            subtitle="La palette s'applique aux boutons, accents, à la topbar et à la sidebar."
            actions={<Palette size={18} color="var(--text-muted)" />}
          />
          <CardBody>
            <div className="palette-grid" role="group" aria-label="Palette de couleurs">
              {PALETTES.map((item) => {
                const selected = item.id === paletteId;
                const sidebar = isDark ? item.darkSidebar : item.sidebar;
                const primary = isDark ? item.darkPrimary : item.primary;
                const accent = isDark ? item.darkAccent : item.accent;

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={cn(
                      "palette-card",
                      selected && "palette-card--active",
                    )}
                    onClick={() => setPalette(item.id)}
                    aria-pressed={selected}
                  >
                    <span
                      className="palette-card__preview"
                      aria-hidden
                      style={{
                        background: `linear-gradient(135deg, ${sidebar[0]} 0%, ${sidebar[1]} 55%, ${sidebar[2]} 100%)`,
                      }}
                    >
                      <span
                        className="palette-card__dot"
                        style={{ background: primary }}
                      />
                      <span
                        className="palette-card__dot palette-card__dot--small"
                        style={{ background: accent }}
                      />
                      <span className="palette-card__bars">
                        <span />
                        <span />
                      </span>
                    </span>
                    <span className="palette-card__body">
                      <span className="palette-card__label">
                        {item.label}
                        {selected && <Check size={14} />}
                      </span>
                      <span className="palette-card__desc">
                        {item.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="settings-hint">
              Palette active : <strong>{activePalette.label}</strong>
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Police d'écriture"
            subtitle="Choisissez une police open-source parmi la bibliothèque embarquée."
            actions={<Type size={18} color="var(--text-muted)" />}
          />
          <CardBody>
            <div
              className="settings-font-preview"
              style={{ fontFamily: activeFont.family }}
            >
              <span className="settings-font-preview__label">
                Aperçu · {activeFont.label}
              </span>
              <p className="settings-font-preview__sample">
                Portez ce vieux whisky au juge blond qui fume — 0123456789
              </p>
              <p className="settings-font-preview__sample settings-font-preview__sample--small">
                Gestion du parc informatique, des stocks et du suivi
                d&apos;exploitation.
              </p>
            </div>

            {FONT_GROUPS.map((group) => {
              const fonts = FONTS.filter(
                (item) => item.category === group.id,
              );
              if (fonts.length === 0) return null;

              return (
                <div key={group.id} className="font-group">
                  <p className="font-group__title">{group.label}</p>
                  <div
                    className="font-grid"
                    role="group"
                    aria-label={group.label}
                  >
                    {fonts.map((item) => {
                      const selected = item.id === fontId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={cn(
                            "font-card",
                            selected && "font-card--active",
                          )}
                          onClick={() => setFont(item.id)}
                          aria-pressed={selected}
                          style={{ fontFamily: item.family }}
                        >
                          <span className="font-card__sample" aria-hidden>
                            Aa
                          </span>
                          <span className="font-card__label">
                            {item.label}
                          </span>
                          {selected && (
                            <Check size={15} className="font-card__check" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
