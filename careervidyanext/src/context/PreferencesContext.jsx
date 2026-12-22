"use client";
// Site-wide visitor preferences: language (English/Hindi) and text size.
// Saved in localStorage; the boot script in app/layout.js applies them before
// first paint so the page never "jumps".
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_FONT, DEFAULT_LANG, FONT_SIZES, STORAGE_KEYS, fontPercent, isLang, translate,
} from "@/lib/i18n/index.js";

const PreferencesContext = createContext(null);

const read = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* private mode */ }
};

export function PreferencesProvider({ children }) {
  const [lang, setLangState] = useState(DEFAULT_LANG);
  const [fontSize, setFontState] = useState(DEFAULT_FONT);

  // Load saved choices after hydration (server always renders the defaults).
  useEffect(() => {
    const l = read(STORAGE_KEYS.lang);
    const f = read(STORAGE_KEYS.font);
    if (isLang(l)) setLangState(l);
    if (FONT_SIZES.some((s) => s.key === f)) setFontState(f);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontPercent(fontSize)}%`;
  }, [fontSize]);

  const setLang = useCallback((l) => {
    if (!isLang(l)) return;
    write(STORAGE_KEYS.lang, l);
    setLangState(l);
  }, []);

  const setFontSize = useCallback((key) => {
    if (!FONT_SIZES.some((s) => s.key === key)) return;
    write(STORAGE_KEYS.font, key);
    setFontState(key);
  }, []);

  const stepFont = useCallback(
    (dir) => {
      const i = FONT_SIZES.findIndex((s) => s.key === fontSize);
      const next = FONT_SIZES[Math.min(FONT_SIZES.length - 1, Math.max(0, i + dir))];
      setFontSize(next.key);
    },
    [fontSize, setFontSize]
  );

  const t = useCallback((text, vars) => translate(lang, text, vars), [lang]);

  const value = useMemo(
    () => ({ lang, setLang, fontSize, setFontSize, stepFont, t }),
    [lang, setLang, fontSize, setFontSize, stepFont, t]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

const FALLBACK = {
  lang: DEFAULT_LANG,
  setLang: () => {},
  fontSize: DEFAULT_FONT,
  setFontSize: () => {},
  stepFont: () => {},
  t: (text, vars) => translate(DEFAULT_LANG, text, vars),
};

/** { lang, setLang, fontSize, setFontSize, stepFont, t } — safe outside the provider too. */
export const usePreferences = () => useContext(PreferencesContext) || FALLBACK;

/** Shortcut when a component only needs the translate function. */
export const useT = () => usePreferences().t;
