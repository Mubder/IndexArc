export interface ArabicForms {
  zero: string;
  one: string;
  two: string;
  few: string;
  many: string;
  other: string;
}

const rules = new Intl.PluralRules("ar");

/** Six-form Arabic plural. `count` is not interpolated; the form string is the whole phrase. */
export function arabicPlural(count: number, forms: ArabicForms): string {
  const category = rules.select(count);
  return forms[category as keyof ArabicForms] || forms.other;
}

export function formatVaultDate(date: Date, language: "ar" | "en"): string {
  return new Intl.DateTimeFormat(language === "ar" ? "ar" : "en", { dateStyle: "medium" }).format(date);
}

export function formatVaultNumber(value: number, language: "ar" | "en"): string {
  return new Intl.NumberFormat(language === "ar" ? "ar" : "en", {
    numberingSystem: language === "ar" ? "arab" : "latn",
  }).format(value);
}
