import { Timeline, DEFAULT_PERIOD } from "./anim.mjs";

export const num = (value) => {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
};

export function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }) {
  const to = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

export function mix(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  });
}

export function fmtInt(n) {
  return Number(n ?? 0).toLocaleString("en-US");
}

export function fmtCompact(n) {
  const value = Number(n ?? 0);
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 100_000) return `${Math.round(value / 1000)}k`;
  if (value >= 10_000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return fmtInt(value);
}

export function clipText(str, maxChars) {
  const s = String(str);
  if (s.length <= maxChars) return s;
  return `${s.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

export function wrapText(str, maxChars, maxLines = 2) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines) {
    const consumed = lines.join(" ").length;
    if (consumed < String(str).replace(/\s+/g, " ").length) {
      lines[maxLines - 1] = clipText(`${lines[maxLines - 1]}…`, maxChars);
    }
  }
  return lines;
}

export function fnv1aHex(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0").slice(0, 7);
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Card {
  constructor({ width, height, theme, period = DEFAULT_PERIOD }) {
    this.width = width;
    this.height = height;
    this.theme = theme;
    this.period = period;
    this.tl = new Timeline(period);
    this.parts = [];
    this.texts = [];
    this.defs = [];
    this.extraCss = [];
  }

  anim(start, kind = "pop") {
    return `anim ${this.tl.add(start, kind)}`;
  }

  add(markup) {
    this.parts.push(markup);
  }

  def(markup) {
    this.defs.push(markup);
  }

  css(text) {
    this.extraCss.push(text);
  }

  rect(x, y, w, h, opts = {}) {
    const {
      fill = "none",
      rx = 0,
      stroke = null,
      sw = 1,
      opacity = null,
      cls = "",
      extra = "",
    } = opts;
    const attrs = [
      `x="${num(x)}"`,
      `y="${num(y)}"`,
      `width="${num(w)}"`,
      `height="${num(h)}"`,
      rx ? `rx="${num(rx)}"` : "",
      `fill="${fill}"`,
      stroke ? `stroke="${stroke}" stroke-width="${num(sw)}"` : "",
      opacity != null ? `opacity="${num(opacity)}"` : "",
      cls ? `class="${cls}"` : "",
      extra,
    ].filter(Boolean);
    return `<rect ${attrs.join(" ")}/>`;
  }

  text(x, y, content, opts = {}) {
    const {
      size = 14,
      weight = 400,
      fill = this.theme.text,
      anchor = "start",
      opacity = null,
      cls = "",
      ls = null,
      extra = "",
    } = opts;
    const str = String(content);
    this.texts.push(str);
    const attrs = [
      `x="${num(x)}"`,
      `y="${num(y)}"`,
      `font-size="${num(size)}"`,
      `font-weight="${weight}"`,
      `fill="${fill}"`,
      anchor !== "start" ? `text-anchor="${anchor}"` : "",
      ls != null ? `letter-spacing="${num(ls)}"` : "",
      opacity != null ? `opacity="${num(opacity)}"` : "",
      cls ? `class="${cls}"` : "",
      extra,
    ].filter(Boolean);
    return `<text ${attrs.join(" ")}>${esc(str)}</text>`;
  }

  sampleBadge() {
    if (!this.sample) return;
    const t = this.theme;
    const x = this.width - 32;
    const y = 40;
    const label = "Sample data";
    this.texts.push(label);
    this.add(
      `<g>${this.rect(x - 92, y - 11, 9, 9, { fill: t.accent, rx: 2 })}${this.text(
        x,
        y,
        label,
        { size: 11, fill: t.secondary, anchor: "end" }
      )}</g>`
    );
  }

  svg(fontCss, { title, desc }) {
    const t = this.theme;
    const commonCss = [
      "text{font-family:'JBM',ui-monospace,'JetBrains Mono',monospace}",
      this.tl.css(),
      ...this.extraCss,
      "@media (prefers-reduced-motion: reduce){*{animation:none!important}}",
    ]
      .filter(Boolean)
      .join("\n");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title>
<desc id="desc">${esc(desc)}</desc>
<defs>
${fontCss}
${this.defs.join("\n")}
</defs>
<style>
${commonCss}
</style>
<rect x="0" y="0" width="${this.width}" height="${this.height}" rx="20" fill="${t.card}"/>
<rect x="1" y="1" width="${this.width - 2}" height="${this.height - 2}" rx="19" fill="none" stroke="${t.border}" stroke-width="2"/>
${this.parts.join("\n")}
</svg>
`;
  }
}
