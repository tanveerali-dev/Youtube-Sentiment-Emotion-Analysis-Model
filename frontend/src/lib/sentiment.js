export const LABELS = ["Negative", "Neutral", "Positive"];

export const SENTIMENT = {
  Negative: { color: "var(--color-neg)", ink: "var(--color-neg-ink)", word: "negative", adjective: "Negative" },
  Neutral: { color: "var(--color-neu)", ink: "var(--color-neu-ink)", word: "neutral", adjective: "Neutral" },
  Positive: { color: "var(--color-pos)", ink: "var(--color-pos-ink)", word: "positive", adjective: "Positive" },
};

export const LANGUAGES = [
  { value: "english", label: "English" },
  { value: "roman_urdu", label: "Roman Urdu" },
];
export const languageName = (value) => (value === "mixed" ? "Mixed" : LANGUAGES.find((l) => l.value === value)?.label ?? value);

/** One readable line about the language the app detected for a comment. */
export function describeLanguage(result) {
  const s = result.language_scores ?? {};
  const pct = (n) => `${Math.round(n ?? 0)}%`;
  if (result.language === "mixed") return `a mix of English ${pct(s.english)} and Roman Urdu ${pct(s.roman_urdu)}`;
  const sure = s[result.language];
  return sure != null && sure < 100 ? `${languageName(result.language)} (${pct(sure)} sure)` : languageName(result.language);
}

export const fmtInt = (n) => new Intl.NumberFormat("en").format(n ?? 0);
export const fmtPct = (n, digits = 1) => `${Number(n ?? 0).toFixed(digits)}%`;
export const ratioPct = (ratio, digits = 1) => fmtPct((ratio ?? 0) * 100, digits);

/** Show internal cleaning tokens in a readable way ("qmark" is a question mark, "emoji_x_y" an emoji). */
export function prettyToken(token) {
  if (token === "qmark") return "?";
  if (token.startsWith("emoji_")) return `${token.slice(6).replace(/_/g, " ")} (emoji)`;
  return token;
}

export const SKIP_REASONS = {
  unsupported_script: "written in Urdu, Arabic or another script the models were not trained on",
  no_text: "emoji, numbers or words the models do not know",
};
