import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { en } from "./locales/en.js";
import { id } from "./locales/id.js";

const STORAGE_KEY = "lorekeeper_locale";
const DICTS = { en, id };
const FALLBACK = "en";

const I18nContext = createContext(null);

function detectInitial() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && DICTS[saved]) return saved;

  const browser = (navigator.language ?? "").toLowerCase();
  if (browser.startsWith("id")) return "id";

  return FALLBACK;
}

function lookup(dict, path) {
  const parts = path.split(".");
  let node = dict;

  for (const part of parts) {
    if (node == null || typeof node !== "object") return undefined;
    node = node[part];
  }

  return node;
}

function interpolate(text, vars) {
  if (!vars) return text;

  return text.replace(/\{(\w+)\}/g, (match, key) =>
    vars[key] !== undefined ? String(vars[key]) : match,
  );
}

export function I18nProvider({ children }) {
  const [locale, setLocaleState] = useState(detectInitial);

  useEffect(() => {
    document.documentElement.lang = locale;
    localStorage.setItem(STORAGE_KEY, locale);
  }, [locale]);

  useEffect(() => {
    function sync(event) {
      if (event.key === STORAGE_KEY && event.newValue && DICTS[event.newValue]) {
        setLocaleState(event.newValue);
      }
    }

    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const setLocale = useCallback((next) => {
    if (DICTS[next]) setLocaleState(next);
  }, []);

  const t = useCallback(
    (path, vars) => {
      const value =
        lookup(DICTS[locale], path) ??
        lookup(DICTS[FALLBACK], path) ??
        path;

      return typeof value === "string" ? interpolate(value, vars) : path;
    },
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t, locales: Object.keys(DICTS) }),
    [locale, setLocale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error("useI18n must be used inside I18nProvider");
  }

  return context;
}

export function useT() {
  return useI18n().t;
}
