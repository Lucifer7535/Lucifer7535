import { Card, num } from "../ui.mjs";
import { iconMarkup } from "../icons.mjs";

export function stackCard({ config, theme }) {
  const items = config.stack ?? [];
  const perRow = 8;
  const tile = 136;
  const gap = 14;
  const rows = Math.max(1, Math.ceil(items.length / perRow));
  const width = 1280;
  const top = 76;
  const rowStride = tile + gap;
  const height = top + rows * rowStride - gap + 30;
  const card = new Card({ width, height, theme });
  const t = theme;

  const gridW = perRow * tile + (perRow - 1) * gap;
  const left = Math.round((width - gridW) / 2);

  card.add(
    card.rect(left, 35, 11, 11, {
      rx: 3,
      fill: t.accent,
      cls: card.anim(0.02, "pop"),
    })
  );
  card.add(
    card.text(left + 19, 46, "STACK", {
      size: 15,
      weight: 700,
      fill: t.secondary,
      ls: 2.2,
    })
  );

  items.forEach((item, index) => {
    const row = Math.floor(index / perRow);
    const col = index % perRow;
    const tx = left + col * rowStride;
    const ty = top + row * rowStride;
    const start = 0.08 + index * 0.085;
    const iconSize = 44;
    const iconX = tx + (tile - iconSize) / 2;
    const iconY = ty + 23;

    const group = [
      card.rect(tx, ty, tile, tile, {
        rx: 14,
        fill: t.squares[0],
        stroke: t.border,
        sw: 1.5,
      }),
      iconMarkup(item.icon, iconX, iconY, iconSize, t.accent),
      card.text(tx + tile / 2, ty + 108, item.name, {
        size: 13,
        weight: 700,
        fill: t.text,
        anchor: "middle",
      }),
    ];
    card.texts.push(item.name);
    card.add(`<g class="${card.anim(start, "flip")}">${group.join("")}</g>`);
  });

  return {
    card,
    slug: "stack",
    title: "Stack card",
    desc: `Square tiles with logos for ${items.map((i) => i.name).join(", ")}.`,
  };
}
