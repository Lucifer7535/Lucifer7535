import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mulberry32 } from "./ui.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, "..", "data", "github.json");

function iso(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, days) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export function computeStreaks(days, todayISO) {
  const active = new Set(days.filter((d) => d.count > 0).map((d) => d.date));
  const sorted = [...active].sort();
  let longest = { length: 0, start: null, end: null };
  let runStart = null;
  let runLength = 0;
  let prev = null;
  for (const date of sorted) {
    if (prev && iso(addDays(new Date(`${prev}T00:00:00Z`), 1)) === date) {
      runLength += 1;
    } else {
      runStart = date;
      runLength = 1;
    }
    if (runLength > longest.length) longest = { length: runLength, start: runStart, end: date };
    prev = date;
  }

  let cursor = active.has(todayISO)
    ? todayISO
    : iso(addDays(new Date(`${todayISO}T00:00:00Z`), -1));
  let currentLength = 0;
  let currentStart = null;
  while (active.has(cursor)) {
    currentLength += 1;
    currentStart = cursor;
    cursor = iso(addDays(new Date(`${cursor}T00:00:00Z`), -1));
  }
  const endActive = active.has(todayISO)
    ? todayISO
    : iso(addDays(new Date(`${todayISO}T00:00:00Z`), -1));
  return {
    current: {
      length: currentLength,
      start: currentLength ? currentStart : null,
      end: currentLength ? endActive : null,
    },
    longest,
  };
}

export function sampleData() {
  const rand = mulberry32(7535);
  const today = new Date();
  const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  // 53 weeks ending on the week containing today.
  const lastSunday = addDays(todayUTC, -todayUTC.getUTCDay());
  const firstSunday = addDays(lastSunday, -52 * 7);
  const weeks = [];
  const allDays = [];
  for (let w = 0; w < 53; w += 1) {
    const week = [];
    for (let d = 0; d < 7; d += 1) {
      const date = addDays(firstSunday, w * 7 + d);
      if (date > todayUTC) break;
      let count = 0;
      const roll = rand();
      if (roll > 0.42) count = Math.floor(rand() * 8) + 1;
      if (roll > 0.9) count = Math.floor(rand() * 12) + 6;
      week.push({ date: iso(date), count, level: 0 });
    }
    weeks.push(week);
  }
  const flat = weeks.flat();
  // Plant a 12-day longest streak 7 weeks back and a 5-day current streak.
  const longestStart = addDays(todayUTC, -7 * 7 - 5);
  for (let i = 0; i < 12; i += 1) {
    const date = iso(addDays(longestStart, i));
    const cell = flat.find((d) => d.date === date);
    if (cell) cell.count = 3 + (i % 4);
  }
  for (let i = 0; i < 5; i += 1) {
    const date = iso(addDays(todayUTC, -i));
    const cell = flat.find((d) => d.date === date);
    if (cell) cell.count = 2 + (i % 3);
  }
  for (const day of flat) {
    day.level = day.count === 0 ? 0 : day.count <= 2 ? 1 : day.count <= 4 ? 2 : day.count <= 7 ? 3 : 4;
  }
  const total = flat.reduce((sum, d) => sum + d.count, 0);
  const rawLanguages = [
    { name: "TypeScript", color: "#3178C6", size: 4200 },
    { name: "Python", color: "#3572A5", size: 2400 },
    { name: "Java", color: "#B07219", size: 1800 },
    { name: "Kotlin", color: "#A97BFF", size: 800 },
    { name: "CSS", color: "#563D7C", size: 500 },
    { name: "Other", color: "#7A5E5A", size: 300 },
  ];
  const sizeSum = rawLanguages.reduce((sum, l) => sum + l.size, 0);
  return {
    source: "sample",
    fetchedAt: new Date().toISOString(),
    username: "Lucifer7535",
    name: "Pranay",
    followers: 21,
    stats: { commits: 420, pullRequests: 28, issues: 12, stars: 64, repos: 14, followers: 21 },
    contributions: { total, restricted: 0, weeks },
    streaks: computeStreaks(flat, iso(todayUTC)),
    languages: rawLanguages.map((l) => ({ ...l, percent: (l.size / sizeSum) * 100 })),
    repos: [],
  };
}

export async function loadData() {
  if (existsSync(DATA_PATH)) {
    try {
      const data = JSON.parse(await readFile(DATA_PATH, "utf8"));
      if (data?.stats && data?.contributions?.weeks?.length && data?.streaks) {
        return { ...data, sample: false };
      }
    } catch (error) {
      console.warn(`[render] Could not read ${DATA_PATH}: ${error.message}. Using sample data.`);
    }
  } else {
    console.warn("[render] No profile/data/github.json found. Using sample data.");
  }
  const data = sampleData();
  return { ...data, sample: true };
}
