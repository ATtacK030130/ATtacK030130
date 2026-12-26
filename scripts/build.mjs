// Redraws the tiles in assets/ from public GitHub data.
// Usage: node scripts/build.mjs
import { writeFile } from 'node:fs/promises';
import { board, crossnode, dashboard, downloads, narrow, releases, stars } from './tiles.mjs';

const USER = 'ATtacK030130';
const PROJECTS = ['CrossNode', 'antigrative-dashboard'];
const root = new URL('../', import.meta.url);

const headers = { 'User-Agent': 'profile-readme' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function api(path) {
  const res = await fetch(`https://api.github.com/repos/${USER}/${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

async function allReleases(name) {
  const list = [];
  for (let page = 1; ; page += 1) {
    const batch = await api(`${name}/releases?per_page=100&page=${page}`);
    list.push(...batch);
    if (batch.length < 100) return list;
  }
}

const repos = await Promise.all(PROJECTS.map(async (name) => {
  const [info, raw] = await Promise.all([api(name), allReleases(name)]);
  const list = raw
    .filter((r) => !r.draft)
    .map((r) => ({ repo: name, tag: r.tag_name, date: r.published_at }))
    .sort((a, b) => b.date.localeCompare(a.date));
  return {
    name,
    stars: info.stargazers_count,
    releases: list,
    releaseCount: list.length,
    latest: list[0],
    downloads: raw.flatMap((r) => r.assets).reduce((sum, a) => sum + a.download_count, 0),
  };
}));
const latest = repos.map((r) => r.latest).sort((a, b) => b.date.localeCompare(a.date))[0];
const today = new Date().toISOString().slice(0, 10);

for (const theme of ['light', 'dark']) {
  const data = { theme, repos, today, latest };
  const tiles = {
    board: board(data),
    crossnode: crossnode({ theme, repo: repos[0] }),
    dashboard: dashboard({ theme, repo: repos[1] }),
    'crossnode-narrow': narrow({ theme, repo: repos[0] }),
    'dashboard-narrow': narrow({ theme, repo: repos[1] }),
    releases: releases(data),
    stars: stars(data),
    downloads: downloads(data),
  };
  for (const [name, svg] of Object.entries(tiles)) await writeFile(new URL(`assets/${name}-${theme}.svg`, root), svg);
}

for (const r of repos) console.log(`${r.name}: ${r.stars} stars, ${r.releaseCount} releases, ${r.downloads} downloads, latest ${r.latest.tag}`);
