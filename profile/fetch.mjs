#!/usr/bin/env node
// Fetches public profile data from the GitHub GraphQL API and writes
// profile/data/github.json. Exits 0 with a message if GITHUB_TOKEN is absent.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const OUT_DIR = path.join(__dirname, "data");
const OUT_PATH = path.join(OUT_DIR, "github.json");

function parseEnvFile(text) {
  const out = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[match[1]] = value;
  }
  return out;
}

async function loadToken() {
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim()) {
    return process.env.GITHUB_TOKEN.trim();
  }
  for (const name of [".env", ",env"]) {
    const file = path.join(ROOT, name);
    if (!existsSync(file)) continue;
    const env = parseEnvFile(await readFile(file, "utf8"));
    if (env.GITHUB_TOKEN) return env.GITHUB_TOKEN.trim();
  }
  return null;
}

const QUERY = `
  query ProfileData($login: String!) {
    user(login: $login) {
      login
      name
      followers {
        totalCount
      }
      repositories(
        first: 100
        ownerAffiliations: [OWNER]
        privacy: PUBLIC
        isFork: false
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          url
          stargazerCount
          forkCount
          languages(first: 25, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

const LEVELS = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function toISODate(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}

function computeStreaks(days, todayISO) {
  const active = new Set(days.filter((d) => d.count > 0).map((d) => d.date));
  const sorted = [...active].sort();

  // Longest streak across the fetched calendar.
  let longest = { length: 0, start: null, end: null };
  let runStart = null;
  let runLength = 0;
  let prev = null;
  for (const date of sorted) {
    if (prev && addDays(prev, 1) === date) {
      runLength += 1;
    } else {
      runStart = date;
      runLength = 1;
    }
    if (runLength > longest.length) {
      longest = { length: runLength, start: runStart, end: date };
    }
    prev = date;
  }

  // Current streak: consecutive active days ending today (or yesterday if today is empty).
  let cursor = active.has(todayISO) ? todayISO : addDays(todayISO, -1);
  let currentLength = 0;
  let currentStart = null;
  while (active.has(cursor)) {
    currentLength += 1;
    currentStart = cursor;
    cursor = addDays(cursor, -1);
  }
  const current = {
    length: currentLength,
    start: currentLength > 0 ? currentStart : null,
    end: currentLength > 0 ? (active.has(todayISO) ? todayISO : addDays(todayISO, -1)) : null,
  };

  return { current, longest };
}

async function main() {
  const token = await loadToken();
  if (!token) {
    console.log(
      "[fetch] GITHUB_TOKEN is not set. Skipping GitHub fetch; render will use profile/data/github.json if present, otherwise sample data."
    );
    return;
  }

  const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
  const login = config.username;

  let response;
  try {
    response = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": `${login}-profile-cards`,
      },
      body: JSON.stringify({ query: QUERY, variables: { login } }),
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    console.error(`[fetch] Network error: ${error.message}`);
    process.exit(1);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    console.error(`[fetch] GitHub API returned HTTP ${response.status}: ${text.slice(0, 300)}`);
    process.exit(1);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    console.error(`[fetch] GraphQL errors: ${payload.errors.map((e) => e.message).join("; ")}`);
    process.exit(1);
  }
  const user = payload.data?.user;
  if (!user) {
    console.error(`[fetch] No GitHub user found for login "${login}".`);
    process.exit(1);
  }

  const weeks = user.contributionsCollection.contributionCalendar.weeks.map((week) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: LEVELS[day.contributionLevel] ?? 0,
    }))
  );
  const allDays = weeks.flat();
  const todayISO = toISODate(new Date());
  const streaks = computeStreaks(allDays, todayISO);

  const repoNodes = user.repositories.nodes ?? [];
  const stars = repoNodes.reduce((sum, repo) => sum + (repo.stargazerCount ?? 0), 0);

  const languageTotals = new Map();
  for (const repo of repoNodes) {
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      if (!name || !edge.size) continue;
      const entry = languageTotals.get(name) ?? { name, color: edge.node.color || null, size: 0 };
      entry.size += edge.size;
      if (!entry.color && edge.node.color) entry.color = edge.node.color;
      languageTotals.set(name, entry);
    }
  }
  const languageTotalSize = [...languageTotals.values()].reduce((sum, l) => sum + l.size, 0);
  const languages = [...languageTotals.values()]
    .map((l) => ({
      name: l.name,
      color: l.color,
      size: l.size,
      percent: languageTotalSize ? (l.size / languageTotalSize) * 100 : 0,
    }))
    .sort((a, b) => b.size - a.size);

  const data = {
    source: "github-graphql",
    fetchedAt: new Date().toISOString(),
    username: user.login,
    name: user.name,
    followers: user.followers.totalCount,
    stats: {
      commits: user.contributionsCollection.totalCommitContributions,
      pullRequests: user.contributionsCollection.totalPullRequestContributions,
      issues: user.contributionsCollection.totalIssueContributions,
      stars,
      repos: user.repositories.totalCount,
      followers: user.followers.totalCount,
    },
    contributions: {
      total: user.contributionsCollection.contributionCalendar.totalContributions,
      restricted: user.contributionsCollection.restrictedContributionsCount,
      weeks,
    },
    streaks,
    languages,
    repos: repoNodes.slice(0, 12).map((repo) => ({
      name: repo.name,
      url: repo.url,
      stars: repo.stargazerCount,
      languages: (repo.languages?.edges ?? [])
        .filter((e) => e.size > 0)
        .map((e) => ({ name: e.node.name, size: e.size })),
    })),
  };

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_PATH, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  console.log(
    `[fetch] Saved ${OUT_PATH} — ${data.contributions.total} contributions, ${data.stats.repos} repos, ${languages.length} languages.`
  );
}

main().catch((error) => {
  console.error(`[fetch] Failed: ${error.message}`);
  process.exit(1);
});
