// Site language + font-size settings. Pure data/helpers (no React) so they can
// be used in hooks, components and the no-flash boot script alike.
import hi from "./hi.js";

export const LANGUAGES = Object.freeze([
  { code: "en", label: "English", short: "EN" },
  { code: "hi", label: "हिन्दी", short: "हिं" },
]);

// Root font-size steps. Tailwind sizes are rem-based, so changing the <html>
// font-size scales text across the whole site.
export const FONT_SIZES = Object.freeze([
  { key: "sm", label: "A-", percent: 90, title: "Smaller text" },
  { key: "md", label: "A", percent: 100, title: "Default text size" },
  { key: "lg", label: "A+", percent: 112.5, title: "Larger text" },
  { key: "xl", label: "A++", percent: 125, title: "Largest text" },
]);

export const DEFAULT_LANG = "en";
export const DEFAULT_FONT = "md";
export const STORAGE_KEYS = Object.freeze({ lang: "cv_lang", font: "cv_font" });

const DICTIONARIES = { en: null, hi };

/**
 * Translate an English UI string. The English text itself is the key, so
 * untranslated strings simply fall back to English:  t("Login") -> "लॉगिन".
 * `{name}` placeholders are filled from `vars`.
 */
export function translate(lang, text, vars) {
  if (text == null) return "";
  const dict = DICTIONARIES[lang];
  let out = (dict && dict[text]) || text;
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
  return out;
}

export const isLang = (v) => LANGUAGES.some((l) => l.code === v);
export const fontPercent = (key) => (FONT_SIZES.find((f) => f.key === key) || FONT_SIZES[1]).percent;

// Runs inline in <head> before first paint, so the saved size/lang apply with no flash.
export const PREFERENCES_BOOT_SCRIPT = `(function(){try{var f=localStorage.getItem("${STORAGE_KEYS.font}");var m=${JSON.stringify(
  Object.fromEntries(FONT_SIZES.map((f) => [f.key, f.percent]))
)};if(m[f])document.documentElement.style.fontSize=m[f]+"%";var l=localStorage.getItem("${STORAGE_KEYS.lang}");if(l==="hi"||l==="en")document.documentElement.lang=l;}catch(e){}})();`;
