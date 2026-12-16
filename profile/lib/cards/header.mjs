import { Card, num, mulberry32 } from "../ui.mjs";
import { layoutPixelName, GLYPH_W, GLYPH_H } from "../pixel.mjs";
import { photoLevels, photoRamp } from "../photo.mjs";

const PHOTO_COLS = 40;
const PHOTO_ROWS = 40;

export async function headerCard({ config, theme, photoPath }) {
  const width = 1280;
  const height = 420;
  const card = new Card({ width, height, theme });
  const t = theme;

  // --- Portrait mosaic -----------------------------------------------------
  const levels = await photoLevels(photoPath, config.photoCrop);
  const ramp = photoRamp(t.squares, t.name === "dark");
  const photoX = 28;
  const photoY = 18;
  const cell = 8.4;
  const gap = 1.2;
  const stride = cell + gap;
  const gridSize = PHOTO_COLS * stride - gap;

  card.add(
    card.rect(photoX - 7, photoY - 7, gridSize + 14, gridSize + 14, {
      rx: 16,
      fill: "none",
      stroke: t.border,
      sw: 2,
    })
  );

  for (let row = 0; row < PHOTO_ROWS; row += 1) {
    for (let col = 0; col < PHOTO_COLS; col += 1) {
      const level = levels[row]?.[col] ?? -1;
      const fill = level < 0 ? t.squares[0] : ramp[level];
      const start = ((col + row) / (PHOTO_COLS + PHOTO_ROWS - 2)) * 1.4;
      const x = photoX + col * stride;
      const y = photoY + row * stride;
      card.add(
        card.rect(x, y, cell, cell, {
          rx: 1.8,
          fill,
          cls: card.anim(start, "pop"),
        })
      );
    }
  }

  // --- Name grid -----------------------------------------------------------
  const gridCols = 47;
  const gridRows = 7;
  const nameX = 492;
  const nameY = 96;
  const nCell = 13.2;
  const nGap = 2.4;
  const nStride = nCell + nGap;
  const nameGridW = gridCols * nStride - nGap;
  const nameGridH = gridRows * nStride - nGap;

  const seeded = mulberry32(0x7535);
  const levelWeights = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3];
  for (let row = 0; row < gridRows; row += 1) {
    for (let col = 0; col < gridCols; col += 1) {
      const level = levelWeights[Math.floor(seeded() * levelWeights.length)];
      const start = 0.1 + ((col + row * 1.5) / (gridCols + (gridRows - 1) * 1.5)) * 1.05;
      card.add(
        card.rect(nameX + col * nStride, nameY + row * nStride, nCell, nCell, {
          rx: 2.4,
          fill: t.squares[level],
          extra: 'fill-opacity="0.34"',
          cls: card.anim(start, "pop"),
        })
      );
    }
  }

  const nameLayout = layoutPixelName(config.name);
  const startCol = Math.floor((gridCols - nameLayout.cols) / 2);
  const startRow = Math.floor((gridRows - GLYPH_H) / 2);
  const nameCells = nameLayout.cells;
  nameCells.forEach((cellPos) => {
    const col = startCol + cellPos.col;
    const row = startRow + cellPos.row;
    if (col < 0 || col >= gridCols || row < 0 || row >= gridRows) return;
    const start = 1.25 + (cellPos.col / nameLayout.cols) * 1.25 + cellPos.row * 0.012;
    card.add(
      card.rect(nameX + col * nStride, nameY + row * nStride, nCell, nCell, {
        rx: 2.4,
        fill: t.accent,
        cls: card.anim(start, "pop"),
      })
    );
  });

  // Soft light sweep clipped to the name grid.
  card.def(
    `<clipPath id="nameClip"><rect x="${num(nameX)}" y="${num(nameY)}" width="${num(
      nameGridW
    )}" height="${num(nameGridH)}" rx="6"/></clipPath>`
  );
  card.def(
    `<linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity=".85"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>`
  );
  card.add(
    `<g clip-path="url(#nameClip)"><rect class="sweep" x="${num(nameX - 190)}" y="${num(
      nameY - 6
    )}" width="190" height="${num(nameGridH + 12)}" fill="url(#sweepGrad)" opacity="0"/></g>`
  );
  card.css(`.sweep{animation:sweep 13s linear infinite both}
@keyframes sweep{0%,21%{transform:translateX(0px);opacity:0}24%{opacity:.7}32%{opacity:.7}37%,100%{transform:translateX(930px);opacity:0}}`);

  // --- Role, location, motif ----------------------------------------------
  card.add(
    card.text(nameX, 266, config.role, {
      size: 22,
      weight: 700,
      fill: t.text,
      cls: card.anim(1.3, "fade"),
    })
  );
  card.add(
    card.rect(nameX, 285, 9, 9, {
      rx: 2,
      fill: t.accent,
      cls: card.anim(1.45, "pop"),
    })
  );
  card.add(
    card.text(nameX + 18, 296, config.location, {
      size: 15,
      fill: t.secondary,
      cls: card.anim(1.45, "fade"),
    })
  );
  const motif = [1, 2, 3, 4, 4, 3, 2, 1];
  motif.forEach((shade, index) => {
    card.add(
      card.rect(nameX + index * 18, 340, 11, 11, {
        rx: 2.4,
        fill: t.squares[shade],
        cls: card.anim(1.6 + index * 0.045, "pop"),
      })
    );
  });

  return {
    card,
    slug: "header",
    title: "Header card",
    desc: `Photo of ${config.name} as a square mosaic beside the name ${nameLayout.text} in pixel letters, role: ${config.role} Location: ${config.location}.`,
  };
}
