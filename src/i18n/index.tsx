import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import en from "./locales/en";
import hi from "./locales/hi";
import kn from "./locales/kn";
import te from "./locales/te";
import ta from "./locales/ta";
import ml from "./locales/ml";
import mr from "./locales/mr";
import bn from "./locales/bn";

export type LangCode = "en" | "hi" | "kn" | "te" | "ta" | "ml" | "mr" | "bn";

export const LANGUAGES: { code: LangCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "te", label: "తెలుగు" },
  { code: "ta", label: "தமிழ்" },
  { code: "ml", label: "മലയാളം" },
  { code: "mr", label: "मराठी" },
  { code: "bn", label: "বাংলা" },
];

const BROWSER_MAP: Record<string, LangCode> = {
  "hi": "hi", "hi-IN": "hi",
  "kn": "kn", "kn-IN": "kn",
  "te": "te", "te-IN": "te",
  "ta": "ta", "ta-IN": "ta",
  "ml": "ml", "ml-IN": "ml",
  "mr": "mr", "mr-IN": "mr",
  "bn": "bn", "bn-IN": "bn", "bn-BD": "bn",
};

const LOCALES: Record<LangCode, Record<string, string>> = { en, hi, kn, te, ta, ml, mr, bn };
const LS_KEY = "ayurcase_lang";

function detectLang(): LangCode {
  const saved = localStorage.getItem(LS_KEY) as LangCode | null;
  if (saved && LOCALES[saved]) return saved;
  const browser = navigator.language;
  return BROWSER_MAP[browser] || BROWSER_MAP[browser.split("-")[0]] || "en";
}

// Nested key resolver: "nav.dashboard" → locales.nav.dashboard
function resolve(obj: Record<string, string>, key: string): string {
  return obj[key] ?? en[key] ?? key;
}

function interpolate(str: string, vars?: Record<string, string>): string {
  if (!vars) return str;
  return str.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}

interface LangContextValue {
  lang: LangCode;
  setLang: (l: LangCode) => void;
  t: (key: string, vars?: Record<string, string>) => string;
}

const LangContext = createContext<LangContextValue>({
  lang: "en",
  setLang: () => {},
  t: (k) => k,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(detectLang);

  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    localStorage.setItem(LS_KEY, l);
    // RTL-ready: set dir attribute
    document.documentElement.setAttribute("lang", l);
  }, []);

  const t = useCallback((key: string, vars?: Record<string, string>) => {
    const locale = LOCALES[lang] || LOCALES.en;
    const str = resolve(locale, key);
    return interpolate(str, vars);
  }, [lang]);

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useT() {
  return useContext(LangContext);
}

// Locale-aware date formatter
export function fmtDate(dateStr: string, lang: LangCode): string {
  const localeMap: Record<LangCode, string> = {
    en: "en-IN", hi: "hi-IN", kn: "kn-IN", te: "te-IN",
    ta: "ta-IN", ml: "ml-IN", mr: "mr-IN", bn: "bn-IN",
  };
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat(localeMap[lang], { day: "numeric", month: "short", year: "numeric" }).format(d);
  } catch {
    return dateStr;
  }
}
