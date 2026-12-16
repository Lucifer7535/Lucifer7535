import { Card } from "../ui.mjs";
import { iconMarkup } from "../icons.mjs";

export function linkCard({ link, theme, index }) {
  const width = 630;
  const height = 240;
  const card = new Card({ width, height, theme });
  const t = theme;

  const tile = 104;
  const tx = 48;
  const ty = 68;
  const iconSize = 58;

  const iconGroup = [
    card.rect(tx, ty, tile, tile, {
      rx: 18,
      fill: t.squares[0],
      stroke: t.border,
      sw: 1.5,
    }),
    iconMarkup(link.icon, tx + (tile - iconSize) / 2, ty + (tile - iconSize) / 2, iconSize, t.accent),
  ];
  card.add(`<g class="${card.anim(0.08 + index * 0.05, "pop")}">${iconGroup.join("")}</g>`);

  card.add(
    card.text(180, 126, link.label, {
      size: 42,
      weight: 700,
      fill: t.text,
      cls: card.anim(0.2 + index * 0.04, "fade"),
    })
  );

  let sub = link.url;
  if (sub.startsWith("mailto:")) sub = sub.slice(7);
  else if (sub.includes("github.com/")) sub = `@${sub.split("github.com/")[1].replace(/\/$/, "")}`;
  card.add(
    card.text(180, 160, sub, {
      size: 15,
      fill: t.secondary,
      cls: card.anim(0.34 + index * 0.04, "fade"),
    })
  );

  const decor = [1, 2, 3, 4];
  decor.forEach((shade, i) => {
    card.add(
      card.rect(598 - (decor.length - i) * 15, 186, 9, 9, {
        rx: 2,
        fill: t.squares[shade],
        cls: card.anim(0.55 + i * 0.05, "pop"),
      })
    );
  });

  return {
    card,
    slug: `link-${link.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title: `Link button: ${link.label}`,
    desc: `Button with the ${link.label} logo linking to ${link.url}.`,
    url: link.url,
    linkLabel: link.label,
    linkSub: sub,
  };
}
