import { Card, fmtInt, num } from "../ui.mjs";

function isoToDate(iso) {
  return new Date(`${iso}T00:00:00Z`);
}

function fmtDate(iso) {
  if (!iso) return "—";
  const d = isoToDate(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function fmtRange(start, end) {
  if (!start || !end) return "—";
  if (start === end) return fmtDate(start);
  const a = isoToDate(start);
  const b = isoToDate(end);
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const left = a.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
    timeZone: "UTC",
  });
  return `${left} – ${fmtDate(end)}`;
}

function addDays(iso, days) {
  const d = isoToDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function streakCard({ data, theme }) {
  const width = 1280;
  const height = 340;
  const card = new Card({ width, height, theme });
  card.sample = data.sample;
  const t = theme;

  card.add(
    card.rect(40, 33, 11, 11, {
      rx: 3,
      fill: t.accent,
      cls: card.anim(0.02, "pop"),
    })
  );
  card.add(
    card.text(59, 44, "CONTRIBUTIONS · LAST 365 DAYS", {
      size: 13.5,
      weight: 700,
      fill: t.secondary,
      ls: 1.8,
    })
  );

  const weeks = data.contributions?.weeks ?? [];
  const gx = 40;
  const gy = 76;
  const cell = 13;
  const gap = 2.5;
  const stride = cell + gap;
  const cols = Math.max(1, weeks.length);
  const cellByDate = new Map();

  weeks.forEach((week, w) => {
    week.forEach((day) => {
      const row = isoToDate(day.date).getUTCDay();
      const col = w;
      const x = gx + col * stride;
      const y = gy + row * stride;
      cellByDate.set(day.date, { x, y, col, row });
      const level = Math.max(0, Math.min(4, Number(day.level) || 0));
      const start =
        0.12 + ((col * 0.6 + row) / Math.max(1, (cols - 1) * 0.6 + 6)) * 1.6;
      card.add(
        card.rect(x, y, cell, cell, {
          rx: 2.8,
          fill: t.squares[level],
          cls: card.anim(start, "pop"),
        })
      );
    });
  });

  // Light up the longest streak's squares one day at a time.
  const longest = data.streaks?.longest ?? { length: 0, start: null, end: null };
  if (longest.length > 0 && longest.start && longest.end) {
    for (let i = 0, date = longest.start; i < longest.length && i < 366; i += 1, date = addDays(date, 1)) {
      const pos = cellByDate.get(date);
      if (!pos) continue;
      card.add(
        card.rect(pos.x, pos.y, cell, cell, {
          rx: 2.8,
          fill: t.highlight,
          stroke: t.card,
          sw: 1.5,
          cls: card.anim(2.55 + i * 0.16, "pop"),
        })
      );
    }
  }

  // Legend under the graph.
  card.add(card.text(40, 214, "less", { size: 11, fill: t.secondary }));
  for (let i = 0; i < 5; i += 1) {
    card.add(
      card.rect(78 + i * 17, 203, 12, 12, { rx: 2.5, fill: t.squares[i] })
    );
  }
  card.add(card.text(78 + 5 * 17 + 2, 214, "more", { size: 11, fill: t.secondary }));
  card.add(
    card.text(40, 244, "longest streak highlighted", {
      size: 11,
      fill: t.secondary,
      opacity: 0.85,
    })
  );

  // Divider.
  card.add(card.rect(920, 78, 2, 236, { rx: 1, fill: t.border }));

  const total = data.contributions?.total ?? 0;
  const current = data.streaks?.current ?? { length: 0, start: null, end: null };
  const sx = 950;

  const statBlock = (y, label, value, sub, start) => {
    const parts = [
      card.text(sx, y, label, {
        size: 11,
        weight: 700,
        fill: t.secondary,
        ls: 1.5,
      }),
      card.text(sx, y + 36, value, {
        size: label === "TOTAL CONTRIBUTIONS" ? 34 : 27,
        weight: 700,
        fill: t.text,
      }),
      card.text(sx, y + 54, sub, { size: 11.5, fill: t.secondary }),
    ];
    card.texts.push(value, sub);
    card.add(`<g class="${card.anim(start, "fade")}">${parts.join("")}</g>`);
  };

  statBlock(90, "TOTAL CONTRIBUTIONS", fmtInt(total), "last 365 days", 1.25);
  statBlock(
    178,
    "CURRENT STREAK",
    `${fmtInt(current.length)} ${current.length === 1 ? "day" : "days"}`,
    fmtRange(current.start, current.end),
    1.6
  );
  statBlock(
    266,
    "LONGEST STREAK",
    `${fmtInt(longest.length)} ${longest.length === 1 ? "day" : "days"}`,
    fmtRange(longest.start, longest.end),
    3.5
  );

  card.sampleBadge();

  return {
    card,
    slug: "streak",
    title: "Streak card",
    desc: `Contribution graph with ${fmtInt(total)} contributions, current streak ${fmtInt(
      current.length
    )} ${current.length === 1 ? "day" : "days"}, longest streak ${fmtInt(
      longest.length
    )} ${longest.length === 1 ? "day" : "days"}.`,
  };
}
