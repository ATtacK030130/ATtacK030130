// Every tile is a standalone SVG with a 5px transparent margin, so tiles placed
// side by side in the README line up as a grid.
import { readFileSync } from 'node:fs';
import { textDots } from './dots.mjs';

const art = (name) => readFileSync(new URL(`../art/${name}`, import.meta.url));
const dataUri = (name, type) => `data:${type};base64,${art(name).toString('base64')}`;
const PENGUIN = JSON.parse(art('penguin.json'));
const FONT = `@font-face{font-family:Figtree;font-weight:300 900;src:url(${dataUri('figtree.woff2', 'font/woff2')})}text{font-family:Figtree,-apple-system,"Segoe UI",sans-serif}`;

const THEMES = {
  light: {
    bg: '#f8f7f4', line: '#e0ddd4', ink: '#1f1e1c', mute: '#6a675f', unlit: '#e2dfd6',
    big: '#22406f', small: '#4b4841', accent: '#c8322f',
    project: { CrossNode: '#2c5aa0', 'antigrative-dashboard': '#b9770e' },
    stage: '#f1e3da',
    penguin: { n: '#14264a', m: '#22406f', N: '#3f659f', k: '#0c0f18', w: '#d6e0f0', r: '#8e2128', e: '#bd3036', R: '#d8504f', b: '#d08a22', o: '#eca233', B: '#f5bd5c', s: '#b08a4e', a: '#d6b06c', S: '#e6c88e' },
  },
  dark: {
    bg: '#141413', line: '#2c2b28', ink: '#f1efe8', mute: '#a29e94', unlit: '#272623',
    big: '#f0cb86', small: '#cdc8bc', accent: '#e0524d',
    project: { CrossNode: '#5b8fdc', 'antigrative-dashboard': '#c98a1e' },
    stage: '#2a1f19',
    penguin: { n: '#25406f', m: '#34599a', N: '#5280c8', k: '#020306', w: '#f6f3ea', r: '#8e2128', e: '#bb3137', R: '#dd504f', b: '#c98a2a', o: '#eba93c', B: '#f9ca6b', s: '#a98550', a: '#d8b87c', S: '#f3dfae' },
  },
};
// Same order as the member strip; ZCode is plain black or white, so it uses the theme ink.
const AGENTS = ['#d97757', '#10a37f', '#4d6bfe', '#8f74f2', '#ff5c93', '#8b8f99', 'ink', '#5ba9cf'];

const n = (v) => String(Math.round(v * 100) / 100);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const compact = (v) => (v < 1000 ? String(v) : v < 99950 ? `${(v / 1000).toFixed(1)}K` : v < 999500 ? `${Math.round(v / 1000)}K` : `${(v / 1e6).toFixed(1)}M`);
const day = (date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const dotPath = (dots) => dots.map(([x, y]) => `M${n(x)} ${n(y)}h.01`).join('');

function tile(width, height, c, label, body, style = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(label)}">
<style>${FONT}${style}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<clipPath id="tile"><rect x="5" y="5" width="${width - 10}" height="${height - 10}" rx="16"/></clipPath>
<g clip-path="url(#tile)"><rect width="${width}" height="${height}" fill="${c.bg}"/>${body}</g>
<rect x="5.500" y="5.500" width="${width - 11}" height="${height - 11}" rx="15.500" fill="none" stroke="${c.line}"/>
</svg>
`;
}

/* ------------------------------------------------------------------ board */

const PITCH = 7;
const HOLD = 4.5; // seconds each message stays up
const COLS = 114;
const ROWS = 41;
const TEXT_X = 45;

export function board({ theme, repos, latest }) {
  const c = THEMES[theme];
  const [width, height] = [820, ROWS * PITCH + 13];
  const px = (col) => 5 + 6 + col * PITCH + PITCH / 2;
  const py = (row) => 5 + 3 + row * PITCH + PITCH / 2;

  const line = (text, row, colour, scale = 1, col = TEXT_X) => {
    const { dots, width: w } = textDots(text, scale);
    if (col + w > COLS) throw new Error(`"${text}" is ${col + w - COLS} dots too wide for the board`);
    return dots.map(([x, y]) => [col + x, row + y, colour]);
  };
  // A long version number drops to the small size instead of running off the board.
  const big = (text) => (TEXT_X + textDots(text, 2).width > COLS ? line(text, 8, c.big) : line(text, 4, c.big, 2));
  const withIcon = (text, icon) => [...big(text), ...line(icon, 4, c.accent, 2, TEXT_X + textDots(text, 2).width + 4)];
  const flock = AGENTS.flatMap((colour, i) => {
    const [ox, oy] = [TEXT_X + 17 + (i % 4) * 8, 4 + (i >> 2) * 8];
    return ['.####.', '######', '######', '######', '######', '.####.'].flatMap((row, y) =>
      [...row].flatMap((cell, x) => (cell === '#' ? [[ox + x, oy + y, colour === 'ink' ? c.ink : colour]] : [])));
  });
  const total = (key) => repos.reduce((sum, r) => sum + r[key], 0);
  const messages = [
    [...big('ATtacK'), ...line('TOOLS FOR', 22, c.small), ...line('AI AGENTS', 31, c.small)],
    [...withIcon(compact(total('stars')), '★'), ...line('STARS ON', 22, c.small), ...line('2 PROJECTS', 31, c.small)],
    [...big('8'), ...flock, ...line('AGENTS IN', 22, c.small), ...line('ONE WINDOW', 31, c.small)],
    [...withIcon(compact(total('downloads')), '↓'), ...line('DOWNLOADS', 22, c.small), ...line(`${total('releaseCount')} RELEASES`, 31, c.small)],
    [...big(latest.tag), ...line(latest.repo === 'CrossNode' ? 'CROSSNODE' : 'DASHBOARD', 22, c.small), ...line(`OUT ${day(latest.date).toUpperCase()}`, 31, c.small)],
  ];

  // One group per column, so a message flips in from left to right. The first message
  // starts part-way through, so the board already reads "ATtacK" before anything moves.
  const flips = messages.map((dots, i) => {
    const columns = new Map();
    for (const [x, y, colour] of dots) {
      const byColour = columns.get(x) ?? columns.set(x, new Map()).get(x);
      byColour.set(colour, [...(byColour.get(colour) ?? []), [px(x), py(y)]]);
    }
    return [...columns].map(([x, byColour]) =>
      `<g class="f${i ? '' : ' first'}" style="transform-origin:${n(px(x))}px 0;animation-delay:${n(i * HOLD + (x - TEXT_X) * 0.009 - 1.2)}s">${[...byColour].map(([colour, d]) => `<path stroke="${colour}" d="${dotPath(d)}"/>`).join('')}</g>`).join('');
  }).join('\n');

  const portrait = {};
  const eyes = [];
  PENGUIN.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell === '.') return;
    (portrait[cell] ??= []).push([px(x), py(y + 1)]);
    if (cell === 'k' || cell === 'w') eyes.push([px(x), py(y + 1)]);
  }));

  const cycle = HOLD * messages.length;
  const show = 100 / messages.length;
  const style = `.d{fill:none;stroke-width:5.600;stroke-linecap:round}
.f{transform:scaleX(0);animation:flip ${cycle}s linear infinite backwards}.first{transform:none}
@keyframes flip{0%{transform:scaleX(0)}.9%{transform:scaleX(1)}${n(show - 0.9)}%{transform:scaleX(1)}${n(show)}%,100%{transform:scaleX(0)}}
.lid{opacity:0;animation:blink 7s linear infinite}@keyframes blink{0%,96%{opacity:0}96.500%,98.500%{opacity:1}99%,100%{opacity:0}}`;
  const label = `A dot-matrix board: a penguin in a straw hat beside changing messages. ATtacK, tools for AI agents. ${total('stars')} stars on two projects. 8 agents in one window. ${compact(total('downloads'))} downloads, ${total('releaseCount')} releases.`;
  return tile(width, height, c, label, `<defs><pattern id="grid" x="11" y="8" width="${PITCH}" height="${PITCH}" patternUnits="userSpaceOnUse"><circle cx="3.500" cy="3.500" r="1.300" fill="${c.unlit}"/></pattern></defs>
<rect x="11" y="8" width="${COLS * PITCH}" height="${ROWS * PITCH}" fill="url(#grid)"/>
<g class="d">${Object.entries(portrait).map(([k, d]) => `<path stroke="${c.penguin[k]}" d="${dotPath(d)}"/>`).join('')}<path class="lid" stroke="${c.penguin.m}" d="${dotPath(eyes)}"/>
${flips}</g>`, style);
}

/* --------------------------------------------------------------- projects */

const STAR = 'M0-6.500L1.900-2.200 6.500-1.700 3.100 1.400 4 6 0 3.600-4 6-3.100 1.400-6.500-1.700-1.900-2.200z';

/** The text column both project tiles share: name, a few short lines, stars and version. */
function caption(repo, about, { size, y, ink, soft, star }) {
  const end = y + 14 + about.length * 20;
  return `<text x="33" y="${y}" font-size="${size}" font-weight="700" letter-spacing="-.4" fill="${ink}">${repo.name}</text>
<g font-size="14.500" fill="${soft}">${about.map((line, i) => `<text x="33" y="${y + 28 + i * 20}">${line}</text>`).join('')}</g>
<path transform="translate(39.500 ${end + 28})" d="${STAR}" fill="${star}"/>
<text x="52" y="${end + 32.5}" font-size="13.500" font-weight="600" fill="${ink}">${repo.stars}<tspan dx="16">${esc(repo.latest.tag)}</tspan><tspan fill="${soft}" font-weight="400">, ${day(repo.latest.date)}</tspan></text>`;
}

/** A rendered product shot (.ref/hero/scene.py) with live text on its wall and a pulse in its cable. */
export function crossnode({ theme, repo }) {
  const c = THEMES[theme];
  const about = ['Two machines, one project.', 'Run eight coding agents on', 'one machine and keep the', 'code on another.'];
  const { cable, led } = JSON.parse(art('hero.json'));
  const [plum, persimmon] = ['#a993e6', '#d97757'];
  const route = `M${cable.map(([x, y]) => `${n(x + 5)} ${n(y + 5)}`).join('L')}`;
  return tile(820, 510, c, `${repo.name}: ${about.join(' ')} ${repo.stars} stars, ${repo.latest.tag}.`, `<defs><linearGradient id="run" gradientUnits="userSpaceOnUse" x1="${n(cable[0][0] + 5)}" y1="0" x2="${n(cable.at(-1)[0] + 5)}" y2="0"><stop stop-color="${plum}"/><stop offset="1" stop-color="${persimmon}"/></linearGradient><filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>
<image href="${dataUri(`hero-${theme}.webp`, 'image/webp')}" x="5" y="5" width="810" height="500"/>
<g fill="none" stroke="url(#run)" stroke-linecap="round"><path class="run" pathLength="100" d="${route}" stroke-width="7" filter="url(#soft)"/><path class="run" pathLength="100" d="${route}" stroke-width="1.800"/></g>
<ellipse class="led" cx="${n(led[0] + 5)}" cy="${n(led[1] + 5)}" rx="15" ry="6" fill="${plum}" filter="url(#soft)"/>
${caption(repo, about, { size: 31, y: 63, ink: c.ink, soft: theme === 'dark' ? '#b9b5ab' : '#4d4942', star: c.project[repo.name] })}`,
  '.run{stroke-dasharray:9 200;stroke-dashoffset:10;animation:run 6s cubic-bezier(.45,0,.55,1) infinite}@keyframes run{0%,8%{stroke-dashoffset:10}62%,100%{stroke-dashoffset:-101}}.led{opacity:.15;animation:led 6s ease-in-out infinite}@keyframes led{0%,30%,100%{opacity:.15}8%{opacity:.8}}');
}

export function dashboard({ theme, repo }) {
  const c = THEMES[theme];
  const about = ['Speed, cache, context and', 'quota, right beside the model', 'selector in Antigravity.'];
  const card = (cls, name, x, y, w, h) => `<g class="${cls}"><rect x="${x}" y="${y + 4}" width="${w}" height="${h}" rx="11" opacity=".18"/><clipPath id="${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="11"/></clipPath><image clip-path="url(#${cls})" href="${dataUri(`${name}.webp`, 'image/webp')}" x="${x}" y="${y}" width="${w}" height="${h}"/></g>`;
  return tile(820, 236, c, `${repo.name}: ${about.join(' ')} ${repo.stars} stars, ${repo.latest.tag}.`, `<rect width="820" height="236" fill="${c.stage}"/>
${card('far', 'speed', 322, 42, 236, 152)}${card('near', 'context', 584, 24, 204, 246)}
${caption(repo, about, { size: 22, y: 63, ink: c.ink, soft: c.mute, star: c.project[repo.name] })}`,
  '.near{animation:drift 9s ease-in-out infinite}.far{animation:drift 9s ease-in-out -4s infinite}@keyframes drift{50%{transform:translateY(-5px)}}');
}

/** Phones get the same two projects as picture-above-text cards, because the wide tiles shrink to 40% there. */
export function narrow({ theme, repo }) {
  const c = THEMES[theme];
  const main = repo.name === 'CrossNode';
  const picture = main
    ? `<image href="${dataUri(`hero-${theme}.webp`, 'image/webp')}" x="5" y="5" width="400" height="247"/>`
    : `<rect width="410" height="189" fill="${c.stage}"/><clipPath id="a"><rect x="24" y="40" width="202" height="130" rx="9"/></clipPath><clipPath id="b"><path d="M242 189V33a9 9 0 0 1 9-9h126a9 9 0 0 1 9 9v156z"/></clipPath><image clip-path="url(#a)" href="${dataUri('speed.webp', 'image/webp')}" x="24" y="40" width="202" height="130"/><image clip-path="url(#b)" href="${dataUri('context.webp', 'image/webp')}" x="242" y="24" width="144" height="174"/>`;
  const about = main
    ? ['Two machines, one project. Run eight coding', 'agents on one machine, keep the code on another.']
    : ['Speed, cache, context and quota, right beside', 'the model selector in Antigravity.'];
  const y = main ? 252 : 189;
  return tile(410, y + 117, c, `${repo.name}: ${about.join(' ')} ${repo.stars} stars, ${repo.latest.tag}.`, `${picture}
<text x="24" y="${y + 31}" font-size="20" font-weight="700" fill="${c.ink}">${repo.name}</text>
<g font-size="14.500" fill="${c.mute}"><text x="24" y="${y + 54}">${about[0]}</text><text x="24" y="${y + 73}">${about[1]}</text></g>
<path transform="translate(30 ${y + 92})" d="${STAR}" fill="${c.project[repo.name]}"/>
<g font-size="13" font-weight="600" fill="${c.ink}"><text x="42" y="${y + 96.5}">${repo.stars}</text><text x="386" y="${y + 96.5}" text-anchor="end">${esc(repo.latest.tag)}<tspan fill="${c.mute}" font-weight="400">, ${day(repo.latest.date)}</tspan></text></g>`);
}

/* ----------------------------------------------------------------- charts */

const CHART = { x: 24, y: 118, width: 225, height: 104 };

function chart(theme, repos, headline, title, note, key, plot) {
  const c = THEMES[theme];
  const digits = textDots(headline, 2).dots.map(([x, y]) => [25.5 + x * 3.1, 26 + y * 3.1]);
  const legend = repos.map((r, i) => {
    const y = 252 + i * 20;
    return `<circle cx="28" cy="${y - 4}" r="4" fill="${c.project[r.name]}"/><text x="40" y="${y}" fill="${c.mute}">${r.name}</text><text x="249" y="${y}" text-anchor="end" font-weight="600" fill="${c.ink}">${r[key].toLocaleString('en-US')}</text>`;
  }).join('');
  return tile(273, 292, c, `${headline} ${title}: ${repos.map((r) => `${r.name} ${r[key]}`).join(', ')}.`, `<path d="${dotPath(digits)}" stroke="${c.big}" stroke-width="2.700" stroke-linecap="round"/>
<text x="24" y="91" font-size="15" font-weight="600" fill="${c.ink}">${title}</text><text x="249" y="91" text-anchor="end" font-size="12.500" fill="${c.mute}">${note}</text>
<g fill="none" stroke-linecap="round">${plot(c)}</g><g font-size="13">${legend}</g>`);
}

function colourPaths(dots) {
  const byColour = new Map();
  for (const [x, y, colour] of dots) byColour.set(colour, [...(byColour.get(colour) ?? []), [x, y]]);
  return [...byColour].map(([colour, d]) => `<path stroke="${colour}" d="${dotPath(d)}"/>`).join('');
}

/** One dot per unit, both projects in a single block. */
function unitChart(theme, repos, key, title) {
  const total = repos.reduce((sum, r) => sum + r[key], 0);
  let unit = 1;
  while (total / unit > 600) unit *= 10;
  return chart(theme, repos, compact(total), title, unit === 1 ? 'one dot each' : `one dot per ${unit.toLocaleString('en-US')}`, key, (c) => {
    const colours = repos.flatMap((r) => Array(Math.round(r[key] / unit)).fill(c.project[r.name]));
    let pitch = 13;
    while (Math.ceil(colours.length / Math.floor(CHART.height / pitch)) * pitch > CHART.width) pitch -= 0.05;
    const rows = Math.floor(CHART.height / pitch);
    const dots = colours.map((colour, i) => [CHART.x + (Math.floor(i / rows) + 0.5) * pitch, CHART.y + ((i % rows) + 0.5) * pitch, colour]);
    return `<g stroke-width="${n(pitch * 0.74)}">${colourPaths(dots)}</g>`;
  });
}

export const stars = ({ theme, repos }) => unitChart(theme, repos, 'stars', 'stars');
export const downloads = ({ theme, repos }) => unitChart(theme, repos, 'downloads', 'downloads');

/** One dot per release, piled up by week. Every number on this tile counts the last six weeks only. */
export function releases({ theme, repos, today }) {
  const WEEKS = 6;
  const DAY = 86400000;
  const end = Date.parse(today) + DAY;
  const weekOf = (release) => WEEKS - 1 - Math.floor((end - Date.parse(release.date)) / (7 * DAY));
  const recent = repos.map((r) => {
    const inWindow = r.releases.map(weekOf).filter((week) => week >= 0);
    return { name: r.name, inWindow, count: inWindow.length };
  });
  const total = recent.reduce((sum, r) => sum + r.count, 0);
  return chart(theme, recent, compact(total), 'releases', 'last six weeks', 'count', (c) => {
    const weeks = Array.from({ length: WEEKS }, () => []);
    for (const r of [...recent].reverse()) for (const week of r.inWindow) weeks[week].push(c.project[r.name]);
    const slot = CHART.width / WEEKS;
    const height = CHART.height - 16;
    const tallest = Math.max(...weeks.map((w) => w.length));
    let across = 4;
    while (Math.ceil(tallest / across) * ((slot - 5) / across) > height) across += 1;
    const pitch = (slot - 5) / across;
    const floor = CHART.y + height;
    const piles = colourPaths(weeks.flatMap((week, w) =>
      week.map((colour, i) => [CHART.x + w * slot + ((i % across) + 0.5) * pitch, floor - (Math.floor(i / across) + 0.5) * pitch, colour])));
    const label = (w, anchor, x) => `<text x="${x}" y="${floor + 17}" text-anchor="${anchor}">${day(end - (WEEKS - w) * 7 * DAY)}</text>`;
    return `<g stroke-width="${n(pitch * 0.76)}">${piles}</g><path d="M${CHART.x} ${floor + 2.5}h${CHART.width}" stroke="${c.line}"/><g stroke="none" fill="${c.mute}" font-size="12">${label(0, 'start', CHART.x)}<text x="${CHART.x + CHART.width}" y="${floor + 17}" text-anchor="end">${day(today)}</text></g>`;
  });
}
