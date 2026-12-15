import i18n from "@/i18n";

export default {
  t: (key: string, opts?: Record<string, unknown>) => String(i18n.global.t(key, opts ?? {})),
};
