"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { SITE } from "@/i18n/dict/site";
import { SHELL } from "@/i18n/dict/shell";

type Mode = "dark" | "light" | "system";

function apply(mode: Mode) {
  const light = mode === "light" || (mode === "system" && window.matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
}

function saved(): Mode {
  try {
    const t = localStorage.getItem("theme");
    return t === "light" || t === "system" ? t : "dark";
  } catch {
    return "dark";
  }
}

function store(mode: Mode) {
  try {
    localStorage.setItem("theme", mode);
  } catch {}
  apply(mode);
  window.dispatchEvent(new Event("themechange"));
}

/** Кнопка рядом с именем: переключает светлую и тёмную тему */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { t } = useI18n(SITE);
  return (
    <button
      type="button"
      className={`theme-btn ${className}`}
      aria-label={t("Сменить тему: светлая или тёмная")}
      title={t("Светлая или тёмная тема")}
      onClick={() => store(document.documentElement.dataset.theme === "light" ? "dark" : "light")}
    >
      <i />
    </button>
  );
}

const OPTIONS: { key: Mode; label: string; hint: string }[] = [
  { key: "dark", label: "Тёмная", hint: "Чёрный фон, как у знаков ASDIC™ и Methodesk" },
  { key: "light", label: "Светлая", hint: "Светлый фон: удобно читать долго и показывать на проекторе" },
  { key: "system", label: "Как в системе", hint: "Меняется вместе с темой вашего компьютера" },
];

/** Выбор темы в настройках: три варианта */
export function ThemeChoice() {
  const { t } = useI18n(SHELL);
  const [mode, setMode] = useState<Mode | null>(null);
  useEffect(() => {
    const sync = () => setMode(saved());
    sync();
    window.addEventListener("themechange", sync);
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onSystem = () => {
      if (saved() === "system") apply("system");
    };
    mq.addEventListener("change", onSystem);
    return () => {
      window.removeEventListener("themechange", sync);
      mq.removeEventListener("change", onSystem);
    };
  }, []);
  return (
    <div className="grid gap-2.5" role="radiogroup" aria-label={t("Тема оформления")}>
      {OPTIONS.map((o) => (
        <label key={o.key} className={`opt ${mode === o.key ? "on" : ""}`}>
          <input type="radio" name="theme" value={o.key} checked={mode === o.key} onChange={() => store(o.key)} className="sr-only" />
          <span className="block text-head">{t(o.label)}</span>
          <span className="cap block">{t(o.hint)}</span>
        </label>
      ))}
    </div>
  );
}
