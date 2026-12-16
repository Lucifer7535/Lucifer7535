import { Card, esc, fnv1aHex, num } from "../ui.mjs";

export function aboutCard({ config, theme }) {
  const width = 1280;
  const height = 380;
  const card = new Card({ width, height, theme });
  const t = theme;
  const commits = config.about ?? [];

  card.add(
    card.rect(40, 35, 11, 11, {
      rx: 3,
      fill: t.accent,
      cls: card.anim(0.02, "pop"),
    })
  );
  card.add(
    card.text(59, 46, "ABOUT", {
      size: 15,
      weight: 700,
      fill: t.secondary,
      ls: 2.2,
    })
  );

  const rowStart = 100;
  const rowGap = 45;
  const nodeX = 64;
  const textX = 160;
  const dateX = 1240;
  const firstY = rowStart;
  const lastY = rowStart + Math.max(0, commits.length - 1) * rowGap;
  const lineTop = firstY - 16;
  const lineBottom = lastY + 14;
  const lineLength = Math.max(1, lineBottom - lineTop);

  const allText = commits.map((c) => c.message);
  const maxLen = Math.max(
    1,
    ...commits.map(
      (c, i) => c.message.length + (i === 0 ? " (HEAD -> main)".length : 0)
    )
  );
  const msgSize = Math.min(13.5, Math.max(11.5, 965 / (maxLen * 0.6)));

  // Branch line draws downwards as the commits appear.
  card.add(
    `<line x1="${nodeX}" y1="${lineTop}" x2="${nodeX}" y2="${lineBottom}" stroke="${
      t.border
    }" stroke-width="3" stroke-linecap="round" stroke-dasharray="${lineLength}" stroke-dashoffset="0" class="branch"/>`
  );
  const drawEnd = ((0.15 + (commits.length - 1) * 0.32 + 0.65) / 13) * 100;
  const clearStart = (11.5 / 13) * 100;
  const clearEnd = (11.95 / 13) * 100;
  card.css(`.branch{animation:branchDraw 13s cubic-bezier(.3,.7,.3,1) infinite both}
@keyframes branchDraw{0%{stroke-dashoffset:${lineLength}}${drawEnd.toFixed(
    2
  )}%{stroke-dashoffset:0}${clearStart.toFixed(2)}%{stroke-dashoffset:0}${clearEnd.toFixed(
    2
  )}%,100%{stroke-dashoffset:${lineLength}}}`);

  commits.forEach((commit, index) => {
    const y = rowStart + index * rowGap;
    const start = 0.15 + index * 0.32;
    const hash = fnv1aHex(commit.message);
    card.texts.push(hash, commit.date);

    const headTag = index === 0 ? ` (HEAD -> main)` : "";
    card.texts.push(`${commit.message}${headTag}`);

    const row = [
      card.rect(nodeX - 6, y - 11, 11, 11, {
        rx: 2.6,
        fill: t.accent,
        cls: card.anim(start, "pop"),
      }),
      card.text(94, y, hash, { size: 12.5, fill: t.secondary, cls: card.anim(start, "fade") }),
      `<text x="${textX}" y="${y}" font-size="${num(msgSize)}" fill="${
        t.text
      }" class="${card.anim(start, "fade")}">${esc(commit.message)}${
        index === 0
          ? ` <tspan fill="${t.accent}" font-weight="700">(HEAD -&gt; main)</tspan>`
          : ""
      }</text>`,
      card.text(dateX, y, commit.date, {
        size: 12,
        fill: t.secondary,
        anchor: "end",
        cls: card.anim(start, "fade"),
      }),
    ];
    card.add(`<g>${row.join("")}</g>`);
  });

  // Register plain message text for font subsetting on the first commit.
  if (commits[0]) card.texts.push(commits[0].message, "(HEAD -> main)");

  return {
    card,
    slug: "about",
    title: "About card",
    desc: `Git log of ${config.name}: ${allText.join("; ")}.`,
  };
}
