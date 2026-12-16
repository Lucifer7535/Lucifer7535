#!/usr/bin/env node
// Validates every generated SVG (well-formed XML, no scripting/external files,
// embedded subset font, reduced-motion fallback) and checks README references.

import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CARDS_DIR = path.join(__dirname, "cards");

function checkXml(text) {
  const stack = [];
  let rootSeen = false;
  let i = 0;
  const fail = (msg) => {
    throw new Error(`${msg} (at offset ${i})`);
  };
  const checkText = (chunk) => {
    const bad = chunk.match(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/);
    if (bad) fail("Unescaped ampersand in text");
  };
  while (i < text.length) {
    const lt = text.indexOf("<", i);
    if (lt === -1) {
      checkText(text.slice(i));
      break;
    }
    if (lt > i) checkText(text.slice(i, lt));
    if (text.startsWith("<!--", lt)) {
      const end = text.indexOf("-->", lt + 4);
      if (end === -1) fail("Unclosed comment");
      i = end + 3;
      continue;
    }
    if (text.startsWith("<![CDATA[", lt)) {
      const end = text.indexOf("]]>", lt + 9);
      if (end === -1) fail("Unclosed CDATA");
      i = end + 3;
      continue;
    }
    if (text.startsWith("<?", lt)) {
      const end = text.indexOf("?>", lt + 2);
      if (end === -1) fail("Unclosed processing instruction");
      i = end + 2;
      continue;
    }
    if (text.startsWith("<!", lt)) {
      const end = text.indexOf(">", lt + 2);
      if (end === -1) fail("Unclosed declaration");
      i = end + 1;
      continue;
    }
    if (text[lt + 1] === "/") {
      const gt = text.indexOf(">", lt + 2);
      if (gt === -1) fail("Unclosed closing tag");
      const name = text.slice(lt + 2, gt).trim();
      const open = stack.pop();
      if (open !== name) fail(`Mismatched closing tag </${name}> (expected </${open}>)`);
      i = gt + 1;
      continue;
    }
    let j = lt + 1;
    let quote = null;
    for (; j < text.length; j += 1) {
      const ch = text[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === ">") {
        break;
      } else if (ch === "<") {
        fail("Unexpected < inside a tag");
      }
    }
    if (j >= text.length) fail("Unclosed tag");
    let inner = text.slice(lt + 1, j);
    const selfClosing = inner.endsWith("/");
    if (selfClosing) inner = inner.slice(0, -1);
    const nameMatch = inner.match(/^([A-Za-z_][\w:.-]*)/);
    if (!nameMatch) fail("Invalid tag name");
    const name = nameMatch[1];
    // Basic attribute syntax check: name="value" or name='value'.
    let rest = inner.slice(name.length);
    while (rest.trim()) {
      const m = rest.match(/^\s+([A-Za-z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/);
      if (!m) fail(`Bad attribute syntax in <${name}>`);
      rest = rest.slice(m[0].length);
    }
    if (stack.length === 0) {
      if (rootSeen) fail("Multiple root elements");
      rootSeen = true;
    }
    if (!selfClosing) stack.push(name);
    i = j + 1;
  }
  if (stack.length) throw new Error(`Unclosed elements: ${stack.join(", ")}`);
  if (!rootSeen) throw new Error("No root element");
}

async function main() {
  const errors = [];
  const files = (await readdir(CARDS_DIR)).filter((f) => f.endsWith(".svg")).sort();
  if (!files.length) errors.push("No SVG files found in profile/cards/");

  const xmllint = spawnSync("xmllint", ["--version"], { encoding: "utf8" });
  const hasXmllint = xmllint.status === 0;

  for (const file of files) {
    const full = path.join(CARDS_DIR, file);
    const text = await readFile(full, "utf8");
    try {
      checkXml(text);
    } catch (error) {
      errors.push(`${file}: XML error: ${error.message}`);
    }
    if (hasXmllint) {
      const result = spawnSync("xmllint", ["--noout", full], { encoding: "utf8" });
      if (result.status !== 0) {
        errors.push(`${file}: xmllint: ${(result.stderr || "invalid").trim()}`);
      }
    }
    if (!text.startsWith("<svg ")) errors.push(`${file}: missing <svg> root`);
    if (/<script\b/i.test(text)) errors.push(`${file}: contains <script>`);
    if (/\son[a-z]+\s*=/i.test(text)) errors.push(`${file}: contains event handler`);
    if (/javascript:/i.test(text)) errors.push(`${file}: contains javascript:`);
    if (/\b(?:xlink:)?href\s*=\s*["'](?!#)/i.test(text)) errors.push(`${file}: contains external href`);
    if (/<image\b/i.test(text)) errors.push(`${file}: contains <image>`);
    if (/url\(\s*["']?(?!(?:data:|#))/i.test(text)) errors.push(`${file}: contains non-data url()`);
    if (/@import/i.test(text)) errors.push(`${file}: contains @import`);
    if (!/@font-face/.test(text) || !/data:font\/woff2;base64,/.test(text)) {
      errors.push(`${file}: missing embedded base64 JetBrains Mono`);
    }
    if (!/@keyframes/.test(text)) errors.push(`${file}: no CSS keyframes`);
    if (!/prefers-reduced-motion:\s*reduce/.test(text)) {
      errors.push(`${file}: missing prefers-reduced-motion fallback`);
    }
  }

  // Exactly one light/dark pair per card.
  const slugs = new Set(files.map((f) => f.replace(/-(light|dark)\.svg$/, "")));
  for (const slug of slugs) {
    for (const theme of ["light", "dark"]) {
      if (!files.includes(`${slug}-${theme}.svg`)) {
        errors.push(`Missing ${slug}-${theme}.svg`);
      }
    }
  }

  // README image references + no dimension/grid/row wording.
  const readme = await readFile(path.join(ROOT, "README.md"), "utf8");
  const refs = new Set();
  for (const m of readme.matchAll(/(?:src|srcset)="([^"]+)"/g)) refs.add(m[1]);
  if (!refs.size) errors.push("README.md has no image references");
  for (const ref of refs) {
    if (!existsSync(path.join(ROOT, ref))) errors.push(`README.md references missing file: ${ref}`);
  }
  if (!/<picture>/.test(readme) || !/prefers-color-scheme:\s*dark/.test(readme)) {
    errors.push("README.md missing <picture> dark-mode switch");
  }
  const banned = readme.match(/\b(?:dimensions?|grids?|rows?|1280|630)\b/gi);
  if (banned) errors.push(`README.md mentions forbidden wording: ${[...new Set(banned)].join(", ")}`);
  const altCount = (readme.match(/<img\b/g) || []).length;
  const altWithText = (readme.match(/<img\b[^>]*\balt="[^"]+"/g) || []).length;
  if (altCount !== altWithText) errors.push("README.md has images without alt text");

  if (errors.length) {
    console.error(`[validate] ${errors.length} problem(s):`);
    for (const err of errors) console.error(` - ${err}`);
    process.exit(1);
  }
  console.log(
    `[validate] OK — ${files.length} SVGs well-formed and self-contained${hasXmllint ? " (xmllint)" : ""}, README references and alt text valid.`
  );
}

main().catch((error) => {
  console.error(`[validate] Failed: ${error.stack || error.message}`);
  process.exit(1);
});
