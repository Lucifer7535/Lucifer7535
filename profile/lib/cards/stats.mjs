import { Card, fmtCompact, fmtInt, num } from "../ui.mjs";

export function statsCard({ data, theme }) {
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
    card.text(51, 44, "STATS", {
      size: 15,
      weight: 700,
      fill: t.secondary,
      ls: 2.2,
    })
  );

  const values = [
    { label: "COMMITS", value: data.stats.commits },
    { label: "PRS", value: data.stats.pullRequests },
    { label: "ISSUES", value: data.stats.issues },
    { label: "STARS", value: data.stats.stars },
    { label: "REPOS", value: data.stats.repos },
  ];

  const baseline = 286;
  const block = 20;
  const blockGap = 4;
  const bStride = block + blockGap;
  const maxBlocks = 8;
  const maxValue = Math.max(1, ...values.map((v) => v.value));
  const left = 32;
  const areaW = width - left * 2;
  const slot = areaW / values.length;

  values.forEach((metric, index) => {
    const centerX = left + slot * (index + 0.5);
    const v = Math.max(0, Number(metric.value) || 0);
    const scaled = v > 0 ? Math.log10(v + 1) / Math.log10(maxValue + 1) : 0;
    const blocks = v > 0 ? Math.max(1, Math.round(scaled * maxBlocks)) : 0;
    const towerStart = 0.15 + index * 0.13;

    for (let k = 0; k < blocks; k += 1) {
      const y = baseline - block - k * bStride;
      const start = towerStart + k * 0.075;
      card.add(
        card.rect(centerX - block / 2, y, block, block, {
          rx: 3.5,
          fill: t.accent,
          cls: card.anim(start, "drop"),
        })
      );
    }

    const topY = baseline - blocks * bStride;
    const labelY = topY - 12;
    const display = v >= 100000 ? fmtCompact(v) : fmtInt(v);
    card.add(
      card.text(centerX, labelY, display, {
        size: 20,
        weight: 700,
        fill: t.text,
        anchor: "middle",
        cls: card.anim(towerStart + blocks * 0.075, "fade"),
      })
    );
    card.add(
      card.text(centerX, 316, metric.label, {
        size: 11,
        fill: t.secondary,
        anchor: "middle",
        ls: 1.2,
        cls: card.anim(towerStart, "fade"),
      })
    );
  });

  card.sampleBadge();

  return {
    card,
    slug: "stats",
    title: "Stats card",
    desc: `Towers of square blocks: ${values
      .map((v) => `${v.label.toLowerCase()} ${fmtInt(v.value)}`)
      .join(", ")}.`,
  };
}
