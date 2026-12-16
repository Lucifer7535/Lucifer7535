import sharp from "sharp";

// Reads the portrait with sharp, crops to the face, scales to 40x40 and returns
// luminance levels. -1 means plain background (rendered as an empty square),
// 0..6 indexes the theme's seven accent shades.
export async function photoLevels(photoPath, crop) {
  const size = 40;
  const { data, info } = await sharp(photoPath)
    .extract({
      left: Math.round(crop.left),
      top: Math.round(crop.top),
      width: Math.round(crop.size),
      height: Math.round(crop.size),
    })
    .resize(size, size, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = info.channels;
  const lumaGrid = Array.from({ length: size }, () => new Array(size).fill(0));
  const candidate = Array.from({ length: size }, () => new Array(size).fill(false));

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * channels;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const sat = max ? (max - min) / max : 0;
      lumaGrid[y][x] = luma;
      // Candidate backdrop: bright neutral backdrop or pure black outside a
      // circular crop. Only candidates connected to the border become empty
      // squares, so bright highlights inside the face/hair stay intact.
      candidate[y][x] = (luma > 190 && sat < 0.16) || luma < 22;
    }
  }

  const background = Array.from({ length: size }, () => new Array(size).fill(false));
  const queue = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    if (background[y][x] || !candidate[y][x]) return;
    background[y][x] = true;
    queue.push([x, y]);
  };
  for (let k = 0; k < size; k += 1) {
    push(k, 0);
    push(k, size - 1);
    push(0, k);
    push(size - 1, k);
  }
  while (queue.length) {
    const [x, y] = queue.shift();
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // Drop tiny disconnected foreground islands (backdrop texture). Keep only
  // the main connected silhouette.
  const seen = Array.from({ length: size }, () => new Array(size).fill(false));
  const components = [];
  for (let sy = 0; sy < size; sy += 1) {
    for (let sx = 0; sx < size; sx += 1) {
      if (background[sy][sx] || seen[sy][sx]) continue;
      const cells = [];
      const stack = [[sx, sy]];
      seen[sy][sx] = true;
      while (stack.length) {
        const [x, y] = stack.pop();
        cells.push([x, y]);
        for (const [nx, ny] of [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ]) {
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          if (background[ny][nx] || seen[ny][nx]) continue;
          seen[ny][nx] = true;
          stack.push([nx, ny]);
        }
      }
      components.push(cells);
    }
  }
  components.sort((a, b) => b.length - a.length);
  for (let i = 1; i < components.length; i += 1) {
    for (const [x, y] of components[i]) background[y][x] = true;
  }

  const rows = [];
  for (let y = 0; y < size; y += 1) {
    const row = [];
    for (let x = 0; x < size; x += 1) {
      if (background[y][x]) {
        row.push(-1);
      } else {
        const darkness = 1 - lumaGrid[y][x] / 255;
        row.push(Math.max(0, Math.min(6, Math.round(darkness * 6))));
      }
    }
    rows.push(row);
  }
  return rows;
}

export function photoRamp(squares, dark) {
  const [s0, s1, s2, s3, s4] = squares;
  if (!dark) {
    // index 0 = lightest, 6 = deepest
    return [
      s1,
      mixHex(s1, s2, 0.5),
      s2,
      mixHex(s2, s3, 0.55),
      s3,
      mixHex(s3, s4, 0.55),
      s4,
    ];
  }
  // Dark mode flips the ramp so dark pixels glow bright and read as a face.
  return [
    s4,
    mixHex(s4, s3, 0.5),
    s3,
    mixHex(s3, s2, 0.5),
    s2,
    s1,
    mixHex(s1, s0, 0.6),
  ];
}

function mixHex(a, b, t) {
  const pa = hex(a);
  const pb = hex(b);
  const to = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${to(pa.r + (pb.r - pa.r) * t)}${to(pa.g + (pb.g - pa.g) * t)}${to(
    pa.b + (pb.b - pa.b) * t
  )}`.toUpperCase();
}

function hex(h) {
  const c = h.replace("#", "");
  return {
    r: parseInt(c.slice(0, 2), 16),
    g: parseInt(c.slice(2, 4), 16),
    b: parseInt(c.slice(4, 6), 16),
  };
}
