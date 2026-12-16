import * as simpleIcons from "simple-icons";

const LINE_ICONS = {
  oracle: `
    <rect x="2.5" y="7" width="19" height="10" rx="5"/>
    <path d="M8 12h8"/>`,
  yolo: `
    <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/>
    <rect x="8" y="8" width="8" height="8" rx="1"/>
    <circle cx="12" cy="12" r="1.4" fill="CURRENT" stroke="none"/>`,
  aws: `
    <path d="M7 16h10a3 3 0 0 0 .5-5.96A5 5 0 0 0 8 9.5 3.5 3.5 0 0 0 7 16z"/>
    <path d="M8 19h8"/>`,
  azure: `
    <path d="M5 19l7-14 7 14"/>
    <path d="M8.4 13.2h7.2"/>`,
  mail: `
    <rect x="3" y="5" width="18" height="14" rx="2"/>
    <path d="m3.5 7 8.5 6 8.5-6"/>`,
  generic: `
    <rect x="4" y="4" width="16" height="16" rx="2"/>
    <path d="M8 12h8M12 8v8"/>`,
};

function renderLineIcon(name, size, color) {
  const key = LINE_ICONS[name] ? name : "generic";
  const inner = LINE_ICONS[key].replaceAll("CURRENT", color);
  const strokeWidth = 1.65;
  return `<g transform="scale(${size / 24})" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
}

// Returns inner SVG markup at (x, y) with the requested square size.
// Simple Icons are filled paths; missing brands fall back to a simple line icon.
export function iconMarkup(iconRef, x, y, size, color) {
  if (typeof iconRef === "string" && iconRef.startsWith("line:")) {
    const name = iconRef.slice(5);
    return `<g transform="translate(${x} ${y})">${renderLineIcon(name, size, color)}</g>`;
  }
  const icon = simpleIcons[iconRef];
  if (icon?.path) {
    return `<g transform="translate(${x} ${y}) scale(${size / 24})"><path d="${icon.path}" fill="${color}"/></g>`;
  }
  return `<g transform="translate(${x} ${y})">${renderLineIcon("generic", size, color)}</g>`;
}
