import i18n from "@/i18n";
import zhCN from "../i18n/locales/zh-CN";
import en from "../i18n/locales/en";

type Dict = Record<string, unknown>;

const lookup = (dict: Dict, key: string): string | undefined => {
  const parts = key.split(".");
  let cur: unknown = dict;
  for (const part of parts) {
    if (cur && typeof cur === "object" && part in (cur as Dict)) {
      cur = (cur as Dict)[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === "string" ? cur : undefined;
};

const interpolate = (template: string, opts?: Record<string, unknown>): string => {
  if (!opts) return template;
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, name) =>
    opts[name] !== undefined && opts[name] !== null ? String(opts[name]) : "",
  );
};

export const translateFolia = (key: string, opts?: Record<string, unknown>): string => {
  const locale = String(i18n.global.locale.value || "zh-CN");
  const primary = locale.toLowerCase().startsWith("en") ? (en as Dict) : (zhCN as Dict);
  const fallback = primary === (en as Dict) ? (zhCN as Dict) : (en as Dict);
  const found = lookup(primary, key) ?? lookup(fallback, key);
  if (found !== undefined) return interpolate(found, opts);
  const splayerText = String(i18n.global.t(key, opts ?? {}));
  return splayerText !== key
    ? splayerText
    : typeof opts?.defaultValue === "string"
      ? opts.defaultValue
      : key;
};

export const useTranslation = () => ({
  t: translateFolia,
  i18n: {
    language: i18n.global.locale.value,
  },
});

export const Trans = ({ children }: { children?: unknown }) => children ?? null;
