import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_FONT_ID,
  DEFAULT_PALETTE_ID,
  FONTS,
  PALETTES,
  buildPaletteVars,
  getFont,
  getPalette,
  type ThemeMode,
} from "@/config/preferences";
import {
  DEFAULT_PET_ID,
  isPetId,
  type PetId,
} from "@/config/pets";

type Theme = ThemeMode;

const THEME_KEY = "sofinance.theme";
const PALETTE_KEY = "sofinance.palette";
const FONT_KEY = "sofinance.font";
const PET_KEY = "sofinance.pet";

interface ThemeContextValue {
  theme: Theme;
  palette: string;
  font: string;
  pet: PetId;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setPalette: (palette: string) => void;
  setFont: (font: string) => void;
  setPet: (pet: PetId) => void;
  resetPreferences: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Le navigateur refuse le stockage : le choix vaut jusqu'au rechargement.
  }
}

function getInitialTheme(): Theme {
  const stored = readStorage(THEME_KEY);
  if (stored === "light" || stored === "dark") return stored;

  if (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

function getInitialPalette(): string {
  const stored = readStorage(PALETTE_KEY);
  return PALETTES.some((palette) => palette.id === stored)
    ? (stored as string)
    : DEFAULT_PALETTE_ID;
}

function getInitialFont(): string {
  const stored = readStorage(FONT_KEY);
  return FONTS.some((font) => font.id === stored)
    ? (stored as string)
    : DEFAULT_FONT_ID;
}

function getInitialPet(): PetId {
  const stored = readStorage(PET_KEY);
  return isPetId(stored) ? stored : DEFAULT_PET_ID;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);
  const [paletteId, setPaletteId] = useState<string>(getInitialPalette);
  const [fontId, setFontId] = useState<string>(getInitialFont);
  const [pet, setPetState] = useState<PetId>(getInitialPet);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    writeStorage(THEME_KEY, theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "dark" ? "#081529" : "#074589");
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    const palette = getPalette(paletteId);
    const vars = buildPaletteVars(palette, theme);
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }
    root.dataset.palette = palette.id;
    writeStorage(PALETTE_KEY, palette.id);
  }, [paletteId, theme]);

  useEffect(() => {
    const root = document.documentElement;
    const font = getFont(fontId);
    root.style.setProperty("--font-sans", font.family);
    root.dataset.font = font.id;
    writeStorage(FONT_KEY, font.id);
  }, [fontId]);

  useEffect(() => {
    document.documentElement.dataset.pet = pet;
    writeStorage(PET_KEY, pet);
  }, [pet]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => (current === "dark" ? "light" : "dark"));
  }, []);

  const setPalette = useCallback((next: string) => {
    setPaletteId(PALETTES.some((palette) => palette.id === next) ? next : DEFAULT_PALETTE_ID);
  }, []);

  const setFont = useCallback((next: string) => {
    setFontId(FONTS.some((font) => font.id === next) ? next : DEFAULT_FONT_ID);
  }, []);

  const setPet = useCallback((next: PetId) => {
    setPetState(isPetId(next) ? next : DEFAULT_PET_ID);
  }, []);

  const resetPreferences = useCallback(() => {
    setThemeState("light");
    setPaletteId(DEFAULT_PALETTE_ID);
    setFontId(DEFAULT_FONT_ID);
    setPetState(DEFAULT_PET_ID);
  }, []);

  const value = useMemo(
    () => ({
      theme,
      palette: paletteId,
      font: fontId,
      pet,
      toggleTheme,
      setTheme,
      setPalette,
      setFont,
      setPet,
      resetPreferences,
    }),
    [
      theme,
      paletteId,
      fontId,
      pet,
      toggleTheme,
      setTheme,
      setPalette,
      setFont,
      setPet,
      resetPreferences,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme doit être utilisé dans un ThemeProvider");
  }
  return context;
}
