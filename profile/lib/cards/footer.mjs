import { Card } from "../ui.mjs";

export function footerCard({ theme }) {
  const width = 1280;
  const height = 180;
  const card = new Card({ width, height, theme });
  const t = theme;

  card.add(
    card.text(40, 48, "$ git push origin main", {
      size: 17,
      weight: 700,
      fill: t.text,
      cls: card.anim(0.05, "fade"),
    })
  );

  const count = 64;
  const size = 14;
  const gap = 4;
  const stride = size + gap;
  const barX = 40;
  const barY = 70;
  for (let i = 0; i < count; i += 1) {
    const x = barX + i * stride;
    card.add(
      card.rect(x, barY, size, size, {
        rx: 3,
        fill: t.squares[0],
      })
    );
    const start = 0.45 + (i / (count - 1)) * 2.1;
    card.add(
      card.rect(x, barY, size, size, {
        rx: 3,
        fill: t.accent,
        cls: card.anim(start, "pop"),
      })
    );
  }

  card.add(
    card.rect(40, 124, 10, 10, {
      rx: 2.5,
      fill: t.accent,
      cls: card.anim(2.95, "pop"),
    })
  );
  card.add(
    card.text(60, 135, "Everything up-to-date", {
      size: 16,
      fill: t.secondary,
      cls: card.anim(2.95, "fade"),
    })
  );

  return {
    card,
    slug: "footer",
    title: "Footer card",
    desc: "git push origin main, a bar of squares filling up, then Everything up-to-date.",
  };
}
