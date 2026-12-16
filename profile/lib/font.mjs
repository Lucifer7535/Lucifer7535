import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONT_DIR = path.join(__dirname, "..", "assets", "fonts");

let regularBuffer = null;
let boldBuffer = null;
const cache = new Map();

async function loadFonts() {
  if (!regularBuffer) {
    regularBuffer = await readFile(path.join(FONT_DIR, "JetBrainsMono-Regular.ttf"));
    boldBuffer = await readFile(path.join(FONT_DIR, "JetBrainsMono-Bold.ttf"));
  }
}

// Subset JetBrains Mono down to only the characters used by one card and embed
// the two weights as base64 WOFF2 data URIs inside the SVG <style>.
export async function fontCssFor(texts) {
  await loadFonts();
  const chars = [...new Set(texts.join("").split(""))]
    .filter((ch) => ch >= " " && ch !== "\u00a0")
    .sort()
    .join("");
  const key = chars;
  if (cache.has(key)) return cache.get(key);

  const regular = await subsetFont(regularBuffer, chars, { targetFormat: "woff2" });
  const bold = await subsetFont(boldBuffer, chars, { targetFormat: "woff2" });
  const css = `@font-face{font-family:'JBM';font-style:normal;font-weight:400;src:url(data:font/woff2;base64,${regular.toString(
    "base64"
  )}) format('woff2')}
@font-face{font-family:'JBM';font-style:normal;font-weight:700;src:url(data:font/woff2;base64,${bold.toString(
    "base64"
  )}) format('woff2')}`;
  cache.set(key, css);
  return css;
}
