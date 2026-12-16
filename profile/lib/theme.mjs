import { mix } from "./ui.mjs";

export function buildTheme(name, colors, languageColors = {}) {
  const base = colors[name];
  const squares = base.squares;
  const accent = name === "dark" ? squares[4] : squares[3];
  return {
    name,
    card: base.card,
    border: base.border,
    text: base.text,
    secondary: base.secondary,
    squares,
    accent,
    highlight: base.text,
    empty: squares[0],
    languageColor(language, fallback) {
      if (languageColors[language]) return languageColors[language];
      return fallback ?? accent;
    },
    mix: (a, b, t) => mix(a, b, t),
  };
}
