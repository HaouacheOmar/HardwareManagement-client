export type ThemeMode = "light" | "dark";

export interface PaletteDefinition {
  id: string;
  label: string;
  description: string;
  /** Couleur principale en thème clair (et variantes) */
  primary: string;
  primaryDark: string;
  accent: string;
  /** Dégradé de la sidebar en thème clair : from / mid / to */
  sidebar: [string, string, string];
  /** Variantes thème sombre */
  darkPrimary: string;
  darkAccent: string;
  darkSidebar: [string, string, string];
}

function clamp(value: number) {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((char) => char + char)
          .join("")
      : clean;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]: [number, number, number]) {
  return `#${[r, g, b]
    .map((channel) => clamp(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Mélange deux couleurs hex (amount = part de target, 0..1). */
export function mixColors(hex: string, targetHex: string, amount: number) {
  const a = hexToRgb(hex);
  const b = hexToRgb(targetHex);
  return rgbToHex([
    a[0] + (b[0] - a[0]) * amount,
    a[1] + (b[1] - a[1]) * amount,
    a[2] + (b[2] - a[2]) * amount,
  ]);
}

export function rgba(hex: string, alpha: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Choisit un texte clair ou sombre selon le fond. */
export function getContrastColor(backgroundHex: string) {
  const lum = luminance(backgroundHex);
  const contrastWithWhite = 1.05 / (lum + 0.05);
  const contrastWithDark = (lum + 0.05) / (luminance("#05101f") + 0.05);
  return contrastWithDark > contrastWithWhite ? "#05101f" : "#ffffff";
}

export const PALETTES: PaletteDefinition[] = [
  {
    id: "sofinance",
    label: "Bleu Sofinance",
    description: "La palette historique de la plateforme",
    primary: "#074589",
    primaryDark: "#05346a",
    accent: "#0f6fc5",
    sidebar: ["#074589", "#05366d", "#03264e"],
    darkPrimary: "#4b93f7",
    darkAccent: "#60a5fa",
    darkSidebar: ["#0a2a52", "#071d3a", "#041226"],
  },
  {
    id: "ocean",
    label: "Océan",
    description: "Cyan profond et bleu lagune",
    primary: "#0e7490",
    primaryDark: "#0a586e",
    accent: "#06b6d4",
    sidebar: ["#0b677d", "#085164", "#063d4d"],
    darkPrimary: "#38bdf8",
    darkAccent: "#22d3ee",
    darkSidebar: ["#0a2f40", "#072330", "#04161f"],
  },
  {
    id: "emerald",
    label: "Émeraude",
    description: "Vert élégant et équilibré",
    primary: "#0f766e",
    primaryDark: "#0b5c56",
    accent: "#10b981",
    sidebar: ["#0b615b", "#08504b", "#063c38"],
    darkPrimary: "#34d399",
    darkAccent: "#6ee7b7",
    darkSidebar: ["#073a35", "#052a27", "#031b19"],
  },
  {
    id: "violet",
    label: "Violet",
    description: "Améthyste intemporel",
    primary: "#6d28d9",
    primaryDark: "#551fb0",
    accent: "#8b5cf6",
    sidebar: ["#5b21b6", "#4a1b95", "#371470"],
    darkPrimary: "#a78bfa",
    darkAccent: "#c4b5fd",
    darkSidebar: ["#2c1a5c", "#201245", "#150b2e"],
  },
  {
    id: "indigo",
    label: "Indigo",
    description: "Bleu nuit et violet doux",
    primary: "#3730a3",
    primaryDark: "#2a2580",
    accent: "#6366f1",
    sidebar: ["#312e81", "#272463", "#1c1a46"],
    darkPrimary: "#818cf8",
    darkAccent: "#a5b4fc",
    darkSidebar: ["#1e2259", "#161840", "#0e0f28"],
  },
  {
    id: "rose",
    label: "Rose",
    description: "Framboise chaleureux",
    primary: "#be185d",
    primaryDark: "#961347",
    accent: "#ec4899",
    sidebar: ["#9d174d", "#83143f", "#630f2f"],
    darkPrimary: "#f472b6",
    darkAccent: "#f9a8d4",
    darkSidebar: ["#4a1535", "#351027", "#230a1a"],
  },
  {
    id: "rubis",
    label: "Rubis",
    description: "Rouge profond et affirmé",
    primary: "#b91c1c",
    primaryDark: "#921616",
    accent: "#ef4444",
    sidebar: ["#991b1b", "#7f1616", "#5f1010"],
    darkPrimary: "#f87171",
    darkAccent: "#fca5a5",
    darkSidebar: ["#451619", "#301012", "#1e0a0c"],
  },
  {
    id: "ambre",
    label: "Ambre",
    description: "Orange chaud et lumineux",
    primary: "#b45309",
    primaryDark: "#8f4207",
    accent: "#f59e0b",
    sidebar: ["#92400e", "#7a350c", "#5c2708"],
    darkPrimary: "#fbbf24",
    darkAccent: "#fcd34d",
    darkSidebar: ["#42260a", "#301c08", "#1f1205"],
  },
  {
    id: "olive",
    label: "Olive",
    description: "Vert nature et citronné",
    primary: "#4d7c0f",
    primaryDark: "#3f6212",
    accent: "#84cc16",
    sidebar: ["#3f6212", "#33500e", "#263b0a"],
    darkPrimary: "#a3e635",
    darkAccent: "#bef264",
    darkSidebar: ["#1f3008", "#172406", "#0e1504"],
  },
  {
    id: "graphite",
    label: "Graphite",
    description: "Ardoise sobre et professionnelle",
    primary: "#334155",
    primaryDark: "#1e293b",
    accent: "#64748b",
    sidebar: ["#1e293b", "#172131", "#0f172a"],
    darkPrimary: "#94a3b8",
    darkAccent: "#cbd5e1",
    darkSidebar: ["#1a2436", "#131c2b", "#0c1320"],
  },
];

export const DEFAULT_PALETTE_ID = "sofinance";

export function getPalette(id: string) {
  return PALETTES.find((palette) => palette.id === id) ?? PALETTES[0];
}

export function buildPaletteVars(
  palette: PaletteDefinition,
  theme: ThemeMode,
): Record<string, string> {
  const isDark = theme === "dark";
  const primary = isDark ? palette.darkPrimary : palette.primary;
  const accent = isDark ? palette.darkAccent : palette.accent;
  const sidebar = isDark ? palette.darkSidebar : palette.sidebar;

  const primaryDark = isDark
    ? mixColors(primary, "#000000", 0.2)
    : palette.primaryDark;
  const primaryDarker = isDark
    ? mixColors(primary, "#000000", 0.5)
    : mixColors(palette.primaryDark, "#000000", 0.3);

  return {
    "--primary": primary,
    "--primary-dark": primaryDark,
    "--primary-darker": primaryDarker,
    "--primary-soft": rgba(primary, isDark ? 0.18 : 0.12),
    "--primary-softer": rgba(primary, isDark ? 0.09 : 0.06),
    "--primary-contrast": getContrastColor(primary),
    "--accent": accent,
    "--accent-soft": rgba(accent, isDark ? 0.14 : 0.12),
    "--sidebar-from": sidebar[0],
    "--sidebar-mid": sidebar[1],
    "--sidebar-to": sidebar[2],
    "--sidebar-glow": isDark
      ? rgba(accent, 0.16)
      : "rgba(255, 255, 255, 0.12)",
  };
}

export interface FontDefinition {
  id: string;
  label: string;
  family: string;
  category: "sans" | "serif" | "mono";
}

const SANS_FALLBACK =
  '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
const SERIF_FALLBACK = 'Georgia, "Times New Roman", serif';
const MONO_FALLBACK = '"Cascadia Code", "Consolas", "Courier New", monospace';

function font(
  id: string,
  label: string,
  family: string,
  fallback: string,
  category: FontDefinition["category"],
): FontDefinition {
  return { id, label, family: `"${family}", ${fallback}`, category };
}

export const FONTS: FontDefinition[] = [
  font("dm-sans", "DM Sans", "DM Sans", SANS_FALLBACK, "sans"),
  font("inter", "Inter", "Inter", SANS_FALLBACK, "sans"),
  font("poppins", "Poppins", "Poppins", SANS_FALLBACK, "sans"),
  font("montserrat", "Montserrat", "Montserrat", SANS_FALLBACK, "sans"),
  font("open-sans", "Open Sans", "Open Sans", SANS_FALLBACK, "sans"),
  font("lato", "Lato", "Lato", SANS_FALLBACK, "sans"),
  font("roboto", "Roboto", "Roboto", SANS_FALLBACK, "sans"),
  font("nunito", "Nunito", "Nunito", SANS_FALLBACK, "sans"),
  font("raleway", "Raleway", "Raleway", SANS_FALLBACK, "sans"),
  font("work-sans", "Work Sans", "Work Sans", SANS_FALLBACK, "sans"),
  font(
    "plus-jakarta-sans",
    "Plus Jakarta Sans",
    "Plus Jakarta Sans",
    SANS_FALLBACK,
    "sans",
  ),
  font("source-sans-3", "Source Sans 3", "Source Sans 3", SANS_FALLBACK, "sans"),
  font("ibm-plex-sans", "IBM Plex Sans", "IBM Plex Sans", SANS_FALLBACK, "sans"),
  font("space-grotesk", "Space Grotesk", "Space Grotesk", SANS_FALLBACK, "sans"),
  font("manrope", "Manrope", "Manrope", SANS_FALLBACK, "sans"),
  font("outfit", "Outfit", "Outfit", SANS_FALLBACK, "sans"),
  font("quicksand", "Quicksand", "Quicksand", SANS_FALLBACK, "sans"),
  font("rubik", "Rubik", "Rubik", SANS_FALLBACK, "sans"),
  font("fira-sans", "Fira Sans", "Fira Sans", SANS_FALLBACK, "sans"),
  font("karla", "Karla", "Karla", SANS_FALLBACK, "sans"),
  font("merriweather", "Merriweather", "Merriweather", SERIF_FALLBACK, "serif"),
  font(
    "playfair-display",
    "Playfair Display",
    "Playfair Display",
    SERIF_FALLBACK,
    "serif",
  ),
  font("jetbrains-mono", "JetBrains Mono", "JetBrains Mono", MONO_FALLBACK, "mono"),
];

export const DEFAULT_FONT_ID = "dm-sans";

export function getFont(id: string) {
  return FONTS.find((item) => item.id === id) ?? FONTS[0];
}
