import { Card, num } from "../ui.mjs";

function fmtPercent(value) {
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}%`;
}

function buildGroups(languages, theme, maxEntries = 6) {
  let list = (languages ?? [])
    .filter((l) => l && l.size > 0)
    .map((l) => ({
      name: l.name,
      color: l.color || theme.languageColor(l.name, theme.secondary),
      size: l.size,
    }));
  if (!list.length) {
    list = [{ name: "Other", color: theme.secondary, size: 1 }];
  }
  if (list.length <= maxEntries) return list;
  const top = list.slice(0, maxEntries - 1);
  const rest = list.slice(maxEntries - 1);
  const restSize = rest.reduce((sum, l) => sum + l.size, 0);
  return [
    ...top,
    { name: "Other", color: theme.languageColor("Other", theme.secondary), size: restSize },
  ];
}

export function languagesCard({ data, config, theme }) {
  const width = 630;
  const height = 340;
  const card = new Card({ width, height, theme });
  card.sample = data.sample;
  const t = theme;

  card.add(
    card.rect(32, 33, 11, 11, {
      rx: 3,
      fill: t.accent,
      cls: card.anim(0.02, "pop"),
    })
  );
  card.add(
    card.text(51, 44, "LANGUAGES", {
      size: 15,
      weight: 700,
      fill: t.secondary,
      ls: 2.2,
    })
  );

  const groups = buildGroups(data.languages, { ...t, languageColor: (name, fallback) => {
    if (config.languages?.[name]) return config.languages[name];
    const found = (data.languages ?? []).find((l) => l.name === name && l.color);
    return found?.color || fallback;
  } });
  const totalSize = groups.reduce((sum, g) => sum + g.size, 0) || 1;
  groups.forEach((g) => {
    g.percent = (g.size / totalSize) * 100;
  });

  // Largest-remainder allocation of 100 squares.
  const exact = groups.map((g) => g.percent);
  const counts = exact.map((v) => Math.floor(v));
  let spare = 100 - counts.reduce((sum, v) => sum + v, 0);
  const order = exact
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < order.length && spare > 0; k += 1) {
    counts[order[k].i] += 1;
    spare -= 1;
  }
  const cellColors = [];
  groups.forEach((g, i) => {
    for (let n = 0; n < counts[i]; n += 1) cellColors.push(g.color);
  });
  while (cellColors.length < 100) cellColors.push(t.squares[0]);

  const gx = 32;
  const gy = 72;
  const cell = 20;
  const gap = 4;
  const stride = cell + gap;
  for (let index = 0; index < 100; index += 1) {
    const col = index % 10;
    const row = Math.floor(index / 10);
    const filled = index < cellColors.length && cellColors[index];
    const start = 0.2 + index * 0.021;
    card.add(
      card.rect(gx + col * stride, gy + row * stride, cell, cell, {
        rx: 4,
        fill: filled || t.squares[0],
        cls: card.anim(start, "pop"),
      })
    );
  }

  const lx = 304;
  const rowGap = 32;
  groups.forEach((g, index) => {
    const y = 88 + index * rowGap;
    const start = 1.6 + index * 0.08;
    const row = [
      card.rect(lx, y - 11, 12, 12, { rx: 2.5, fill: g.color }),
      card.text(lx + 20, y, g.name, { size: 13, fill: t.text }),
      card.text(598, y, fmtPercent(g.percent), {
        size: 12,
        fill: t.secondary,
        anchor: "end",
      }),
    ];
    card.texts.push(fmtPercent(g.percent));
    card.add(`<g class="${card.anim(start, "fade")}">${row.join("")}</g>`);
  });

  card.sampleBadge();

  return {
    card,
    slug: "languages",
    title: "Languages card",
    desc: `Square chart of languages: ${groups
      .map((g) => `${g.name} ${fmtPercent(g.percent)}`)
      .join(", ")}.`,
  };
}
