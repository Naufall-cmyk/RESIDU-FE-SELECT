import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { GlobalSettings } from "../types/domain";
import { TRANSLATIONS, type Translations } from "../i18n/translations";

const STORAGE_KEY = "residu_fe_select_2_settings";

const DEFAULT_SETTINGS: GlobalSettings = {
  theme: "dark", // Dark is explicitly the initial default per specification
  locale: "en",
  motion: "system",
  sidebarMode: "hover",
  compactTables: false,
  showIllustrativeBanners: true,
  unitDisplayPreset: "metric-si",
};

interface SettingsContextValue {
  settings: GlobalSettings;
  t: Translations;
  updateSetting: <K extends keyof GlobalSettings>(
    key: K,
    value: GlobalSettings[K],
  ) => void;
  toggleTheme: () => void;
  toggleLocale: () => void;
  resetSettings: () => void;
  prefersReducedMotion: boolean;
  effectiveReducedMotion: boolean;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function loadInitialSettings(): GlobalSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GlobalSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      theme: parsed.theme === "light" ? "light" : "dark",
      locale: parsed.locale === "id" ? "id" : "en",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<GlobalSettings>(loadInitialSettings);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const mql = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mql) return;
    const handler = (event: MediaQueryListEvent) =>
      setPrefersReducedMotion(event.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  const effectiveReducedMotion =
    settings.motion === "reduced" ||
    (settings.motion === "system" && prefersReducedMotion);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", settings.theme);
    root.setAttribute("lang", settings.locale);
    root.setAttribute(
      "data-motion",
      effectiveReducedMotion ? "reduced" : "full",
    );
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues in restricted browser contexts
    }
  }, [settings, effectiveReducedMotion]);

  const updateSetting = useCallback(
    <K extends keyof GlobalSettings>(key: K, value: GlobalSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));
  }, []);

  const toggleLocale = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      locale: prev.locale === "en" ? "id" : "en",
    }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const t = TRANSLATIONS[settings.locale];

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      t,
      updateSetting,
      toggleTheme,
      toggleLocale,
      resetSettings,
      prefersReducedMotion,
      effectiveReducedMotion,
    }),
    [
      settings,
      t,
      updateSetting,
      toggleTheme,
      toggleLocale,
      resetSettings,
      prefersReducedMotion,
      effectiveReducedMotion,
    ],
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }
  return ctx;
}
