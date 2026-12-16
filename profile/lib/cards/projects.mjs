import { Card } from "../ui.mjs";

export function projectsHeadingCard({ config, theme }) {
  const width = 1280;
  const height = 84;
  const card = new Card({ width, height, theme });
  const t = theme;

  card.add(
    card.rect(40, 38, 12, 12, {
      rx: 3.5,
      fill: t.accent,
      cls: card.anim(0.05, "pop"),
    })
  );
  card.add(
    card.text(64, 52, "PROJECTS", {
      size: 22,
      weight: 700,
      fill: t.text,
      ls: 3,
      cls: card.anim(0.1, "fade"),
    })
  );
  card.add(
    card.text(1240, 50, "$ ls -1", {
      size: 13,
      fill: t.secondary,
      anchor: "end",
      cls: card.anim(0.2, "fade"),
    })
  );

  const names = (config.projects ?? []).map((p) => p.name);
  return {
    card,
    slug: "projects-heading",
    title: "Projects heading card",
    desc: `Projects heading. Repositories: ${names.join(", ")}.`,
  };
}

export function projectCard({ project, config, theme, index }) {
  const width = 630;
  const height = 214;
  const card = new Card({ width, height, theme });
  const t = theme;

  const langColor = config.languages?.[project.language] ?? t.accent;
  card.add(
    card.text(32, 54, project.name, {
      size: 24,
      weight: 700,
      fill: t.text,
      cls: card.anim(0.08 + index * 0.02, "fade"),
    })
  );

  const langText = project.language ?? "";
  const langWidth = langText.length * 7.5;
  const langY = 50;
  card.add(
    card.rect(598 - langWidth - 15, langY - 11, 9, 9, {
      rx: 2,
      fill: langColor,
      cls: card.anim(0.38, "pop"),
    })
  );
  card.add(
    card.text(598, langY, langText, {
      size: 12.5,
      fill: t.secondary,
      anchor: "end",
      cls: card.anim(0.38, "fade"),
    })
  );

  const lines = wrapTwoLines(project.description ?? "", 66);
  lines.forEach((line, i) => {
    card.add(
      card.text(32, 92 + i * 22, line, {
        size: 14,
        fill: t.secondary,
        cls: card.anim(0.24 + i * 0.07, "fade"),
      })
    );
  });

  let tagX = 32;
  const tagY = 148;
  (project.tags ?? []).forEach((tag, i) => {
    const textW = tag.length * 6.6;
    const chipW = textW + 24;
    const start = 0.55 + i * 0.09;
    card.texts.push(tag);
    card.add(
      `<g class="${card.anim(start, "fade")}">${card.rect(tagX, tagY, chipW, 26, {
        rx: 6,
        fill: t.squares[0],
        stroke: t.border,
        sw: 1.2,
      })}${card.text(tagX + chipW / 2, tagY + 17, tag, {
        size: 11,
        fill: t.text,
        anchor: "middle",
      })}</g>`
    );
    tagX += chipW + 10;
  });

  const decor = [1, 2, 3, 4];
  decor.forEach((shade, i) => {
    card.add(
      card.rect(598 - (decor.length - i) * 15, 158, 9, 9, {
        rx: 2,
        fill: t.squares[shade],
        cls: card.anim(0.85 + i * 0.05, "pop"),
      })
    );
  });

  return {
    card,
    slug: `project-${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title: `Project card: ${project.name}`,
    desc: `${project.name} — ${project.description} Main language: ${project.language}. Tags: ${(project.tags ?? []).join(", ")}.`,
    url: project.url,
    projectName: project.name,
  };
}

function wrapTwoLines(str, maxChars) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length > 2) {
    const rest = lines.slice(1).join(" ");
    lines.length = 1;
    let second = "";
    for (const word of rest.split(/\s+/)) {
      const candidate = second ? `${second} ${word}` : word;
      if (candidate.length <= maxChars - 1) {
        second = candidate;
      } else {
        break;
      }
    }
    lines.push(`${second.trimEnd()}…`);
  }
  return lines;
}
