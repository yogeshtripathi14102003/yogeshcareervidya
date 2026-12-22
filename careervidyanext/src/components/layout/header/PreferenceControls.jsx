"use client";
// Language switch (EN / हिं) + text size buttons (A- A A+ A++).
// `variant="bar"` fits the dark top bar; `variant="panel"` the mobile drawer / dashboard.
import { Languages } from "lucide-react";
import { LANGUAGES, FONT_SIZES } from "@/lib/i18n/index.js";
import { usePreferences } from "@/context/PreferencesContext.jsx";

export default function PreferenceControls({ variant = "bar", className = "" }) {
  const { lang, setLang, fontSize, setFontSize, t } = usePreferences();
  const isBar = variant === "bar";

  return (
    <div className={`cv-prefs ${isBar ? "cv-prefs--bar" : "cv-prefs--panel"} ${className}`}>
      <div className="cv-prefs-group" role="group" aria-label={t("Language")}>
        <Languages size={14} aria-hidden="true" className="cv-prefs-icon" />
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            onClick={() => setLang(l.code)}
            aria-pressed={lang === l.code}
            title={l.code === "hi" ? t("Switch to Hindi") : t("Switch to English")}
            className={`cv-prefs-btn ${lang === l.code ? "is-active" : ""}`}
          >
            {isBar ? l.short : l.label}
          </button>
        ))}
      </div>

      <div className="cv-prefs-group" role="group" aria-label={t("Text size")}>
        {FONT_SIZES.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFontSize(f.key)}
            aria-pressed={fontSize === f.key}
            title={t(f.title)}
            aria-label={t(f.title)}
            className={`cv-prefs-btn cv-prefs-font cv-prefs-font--${f.key} ${fontSize === f.key ? "is-active" : ""}`}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
