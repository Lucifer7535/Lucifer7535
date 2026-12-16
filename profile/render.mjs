#!/usr/bin/env node
// Renders every card in light and dark themes into profile/cards/, writes
// README.md with <picture> theme switching, and generates preview/index.html.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildTheme } from "./lib/theme.mjs";
import { fontCssFor } from "./lib/font.mjs";
import { loadData } from "./lib/data.mjs";
import { headerCard } from "./lib/cards/header.mjs";
import { aboutCard } from "./lib/cards/about.mjs";
import { stackCard } from "./lib/cards/stack.mjs";
import { statsCard } from "./lib/cards/stats.mjs";
import { languagesCard } from "./lib/cards/languages.mjs";
import { streakCard } from "./lib/cards/streak.mjs";
import { projectsHeadingCard, projectCard } from "./lib/cards/projects.mjs";
import { linkCard } from "./lib/cards/links.mjs";
import { footerCard } from "./lib/cards/footer.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CARDS_DIR = path.join(__dirname, "cards");
const PREVIEW_HTML = path.join(ROOT, "preview", "index.html");
const README_PATH = path.join(ROOT, "README.md");

function escAttr(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function buildThemeCards({ config, data, theme, photoPath }) {
  const results = [];
  results.push(await headerCard({ config, theme, photoPath }));
  results.push(aboutCard({ config, theme }));
  results.push(stackCard({ config, theme }));
  results.push(statsCard({ data, theme }));
  results.push(languagesCard({ data, config, theme }));
  results.push(streakCard({ data, theme }));
  results.push(projectsHeadingCard({ config, theme }));
  (config.projects ?? []).forEach((project, index) => {
    results.push(projectCard({ project, config, theme, index }));
  });
  (config.links ?? []).forEach((link, index) => {
    results.push(linkCard({ link, theme, index }));
  });
  results.push(footerCard({ theme }));
  return results;
}

const slugify = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-");

function layoutEntries(config, cardsBySlug) {
  const projectCards = (config.projects ?? []).map((project) => {
    const slug = `project-${slugify(project.name)}`;
    return cardsBySlug.get(slug);
  });
  const linkCards = (config.links ?? []).map((link) => {
    const slug = `link-${slugify(link.label)}`;
    return cardsBySlug.get(slug);
  });

  const entries = [];
  const ordered = [
    ["header", "full"],
    ["about", "full"],
    ["stack", "full"],
    ["stats", "half"],
    ["languages", "half"],
    ["streak", "full"],
    ["projects-heading", "full"],
  ];
  for (const [slug, size] of ordered) entries.push({ ...cardsBySlug.get(slug), size });
  for (const project of projectCards) entries.push({ ...project, size: "half" });
  for (const link of linkCards) entries.push({ ...link, size: "link" });
  entries.push({ ...cardsBySlug.get("footer"), size: "full" });

  // Group into README rows: full cards standalone, halves in pairs, links together.
  const rows = [];
  let pendingHalf = [];
  let pendingLinks = [];
  const flushHalves = () => {
    if (!pendingHalf.length) return;
    for (let i = 0; i < pendingHalf.length; i += 2) {
      rows.push({ type: "row", items: pendingHalf.slice(i, i + 2) });
    }
    pendingHalf = [];
  };
  const flushLinks = () => {
    if (!pendingLinks.length) return;
    rows.push({ type: "row", items: pendingLinks });
    pendingLinks = [];
  };

  for (const entry of entries) {
    if (entry.size === "full") {
      flushHalves();
      flushLinks();
      rows.push({ type: "full", items: [entry] });
    } else if (entry.size === "half") {
      flushLinks();
      pendingHalf.push(entry);
    } else {
      flushHalves();
      pendingLinks.push(entry);
    }
  }
  flushHalves();
  flushLinks();
  return { entries, rows };
}

function widthFor(size) {
  if (size === "full") return "100%";
  if (size === "half") return "49%";
  return "23%";
}

function readmeMarkup(rows) {
  const lines = [];
  for (const row of rows) {
    const parts = row.items.map((entry) => {
      const width = widthFor(entry.size);
      const inner = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${entry.slug}-dark.svg"><img src="profile/cards/${entry.slug}-light.svg" alt="${escAttr(
        entry.desc
      )}" width="${width}"></picture>`;
      if (entry.url) {
        return `<a href="${escAttr(entry.url)}">${inner}</a>`;
      }
      return inner;
    });
    lines.push(parts.join(" "));
  }
  return `${lines.join("\n\n")}\n`;
}

function previewHtml(rows) {
  const renderRows = (theme) =>
    rows
      .map(
        (row) =>
          `<div class="row">${row.items
            .map((entry) => {
              const width = widthFor(entry.size);
              return `<img src="../profile/cards/${entry.slug}-${theme}.svg" alt="${escAttr(
                entry.desc
              )}" style="width:${width}">`;
            })
            .join("")}</div>`
      )
      .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Profile cards preview — light &amp; dark</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: #e9e6e3; color: #222; }
  header { padding: 24px 32px 8px; }
  header h1 { font-size: 18px; margin: 0 0 6px; }
  header p { margin: 0; font-size: 13px; opacity: .75; }
  main { padding: 16px 32px 64px; display: flex; flex-direction: column; gap: 32px; align-items: center; }
  section { width: 100%; max-width: 924px; padding: 32px; border-radius: 12px; }
  section.light { background: #ffffff; color: #1e0b0c; }
  section.dark { background: #0d1117; color: #fbf3ec; }
  section h2 { margin: 0 0 16px; font-size: 14px; letter-spacing: .08em; text-transform: uppercase; opacity: .7; font-weight: 600; }
  .readme { width: 860px; max-width: 100%; }
  .row { margin: 0 0 16px; line-height: 0; }
  .row img { vertical-align: middle; border-radius: 12px; }
  .row img + img { margin-left: 1%; }
</style>
</head>
<body>
<header>
  <h1>Profile cards preview</h1>
  <p>Rendered at GitHub's README content width (860px). Each card loops on its own.</p>
</header>
<main>
  <section class="light">
    <h2>Light</h2>
    <div class="readme">
${renderRows("light")}
    </div>
  </section>
  <section class="dark">
    <h2>Dark</h2>
    <div class="readme">
${renderRows("dark")}
    </div>
  </section>
</main>
</body>
</html>
`;
}

async function main() {
  const config = JSON.parse(await readFile(path.join(__dirname, "config.json"), "utf8"));
  const data = await loadData();
  const photoPath = path.join(__dirname, config.photo || "avatar.jpg");
  const themes = {
    light: buildTheme("light", config.colors, config.languages),
    dark: buildTheme("dark", config.colors, config.languages),
  };

  await mkdir(CARDS_DIR, { recursive: true });
  const manifestByTheme = {};
  const written = [];

  for (const [themeName, theme] of Object.entries(themes)) {
    const results = await buildThemeCards({ config, data, theme, photoPath });
    manifestByTheme[themeName] = results;
    for (const result of results) {
      const fontCss = await fontCssFor(result.card.texts);
      const svg = result.card.svg(fontCss, { title: result.title, desc: result.desc });
      const fileName = `${result.slug}-${themeName}.svg`;
      await writeFile(path.join(CARDS_DIR, fileName), svg, "utf8");
      written.push(fileName);
    }
  }

  const cardsBySlug = new Map();
  for (const result of manifestByTheme.light) {
    cardsBySlug.set(result.slug, result);
  }

  const { rows } = layoutEntries(config, cardsBySlug);
  const readme = readmeMarkup(rows);
  await writeFile(README_PATH, readme, "utf8");

  await mkdir(path.dirname(PREVIEW_HTML), { recursive: true });
  await writeFile(PREVIEW_HTML, previewHtml(rows), "utf8");

  console.log(
    `[render] Wrote ${written.length} SVGs to profile/cards/, README.md and preview/index.html${
      data.sample ? " (sample data — fetch GitHub data to replace)" : ""
    }.`
  );
}

main().catch((error) => {
  console.error(`[render] Failed: ${error.stack || error.message}`);
  process.exit(1);
});
