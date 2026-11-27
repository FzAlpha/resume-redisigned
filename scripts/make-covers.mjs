// Draws the project covers in public/images/work/ from what each repo actually contains: a real terminal session,
// the real module layout, the real API. Rendered to WebP with sharp so the type looks the same everywhere.
// Run: node scripts/make-covers.mjs. (velvane.webp is a screenshot of the live showcase, not drawn here.)
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const W = 1200;
const H = 900;
const BG = '#0e151d';
const C = { green: '#9fc27f', lavender: '#b9a6e3', blue: '#8cb8e6', signal: '#ff4f00', ink: '#e0e6ec', dim: '#7d8a97' };
const mono = "Consolas, 'Cascadia Mono', 'DejaVu Sans Mono', monospace";
const serif = "Georgia, 'Times New Roman', serif";
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const frame = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="${BG}"/>
<g stroke="${C.ink}" stroke-opacity="0.045" stroke-width="1">${Array.from({ length: 19 }, (_, i) => `<path d="M${i * 64 + 24} 0V${H}"/>`).join('')}${Array.from({ length: 15 }, (_, i) => `<path d="M0 ${i * 64 + 2}H${W}"/>`).join('')}</g>
${body}
</svg>`;

/** A terminal window; each line is [[text, colour], …]. */
function terminal({ x, y, w, title, lines, size = 24, lh = 40 }) {
  const h = 74 + lines.length * lh + 24;
  let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#141d27" stroke="${C.ink}" stroke-opacity="0.12"/>`;
  out += `<path d="M${x} ${y + 52}H${x + w}" stroke="${C.ink}" stroke-opacity="0.1"/>`;
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => (out += `<circle cx="${x + 28 + i * 22}" cy="${y + 26}" r="7" fill="${c}" fill-opacity="0.75"/>`));
  out += `<text x="${x + w / 2}" y="${y + 33}" text-anchor="middle" font-family="${mono}" font-size="18" fill="${C.dim}">${esc(title)}</text>`;
  lines.forEach((parts, i) => {
    const spans = parts.map(([t, c]) => `<tspan fill="${c ?? C.ink}">${esc(t)}</tspan>`).join('');
    out += `<text x="${x + 30}" y="${y + 74 + 18 + i * lh}" font-family="${mono}" font-size="${size}" xml:space="preserve">${spans}</text>`;
  });
  return out;
}

const label = (text, colour) =>
  `<text x="72" y="96" font-family="${mono}" font-size="20" letter-spacing="3" fill="${colour}">${esc(text)}</text>`;

// NovaShell: a real session against the commands engine.cpp handles (built-ins, fork/execvp, '>' via dup2).
function novashell() {
  const p = [['alpha@arch', C.green], [':', C.ink], ['~/projects', C.blue], ['$ ', '#e5c07b']];
  const lines = [
    [...p, ['./novashell']],
    [['NovaShell — C++23 · POSIX', C.dim]],
    [...p, ['ls -la > out.txt']],
    [['  fork() → child 4127 · dup2(3, STDOUT) · execvp("ls")', C.dim]],
    [...p, ['cd ../notes']],
    [...p.map(([t, c]) => [t === '~/projects' ? '~/notes' : t, c]), ['pwd']],
    [['/home/alpha/notes', C.ink]],
    [...p, ['sleep 30']],
    [['^C  SIGINT → child only; the shell stays up', C.dim]],
    [...p, ['exit', C.ink], ['█', C.green]],
  ];
  return frame(label('NOVASHELL / OS INTERNALS', C.green) + terminal({ x: 72, y: 150, w: 1056, title: 'novashell — 120×40', lines, size: 28, lh: 60 }));
}

// CentralPlatform: the layered module map from its README.
function centralPlatform() {
  let out = label('CENTRALPLATFORM / C++23', C.blue);
  const layers = [
    ['api/gateway', 'HttpServerModule · Crow + Asio'],
    ['modules/', 'auth · users · messaging · files'],
    ['Core/', 'IModule · ModuleManager · AppError'],
    ['providers/', 'IDatabaseProvider → SQLite'],
  ];
  layers.forEach(([name, body], i) => {
    const y = 170 + i * 150;
    const hi = i === 2;
    out += `<rect x="72" y="${y}" width="1056" height="112" rx="14" fill="${hi ? C.blue : '#141d27'}" fill-opacity="${hi ? 0.16 : 1}" stroke="${hi ? C.blue : C.ink}" stroke-opacity="${hi ? 0.7 : 0.12}"/>`;
    out += `<text x="108" y="${y + 50}" font-family="${mono}" font-size="28" fill="${hi ? C.blue : C.ink}">${esc(name)}</text>`;
    out += `<text x="108" y="${y + 86}" font-family="${mono}" font-size="21" fill="${C.dim}">${esc(body)}</text>`;
    if (i < layers.length - 1) out += `<path d="M600 ${y + 112}V${y + 150}" stroke="${C.blue}" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="4 6"/>`;
  });
  out += `<text x="1128" y="${H - 50}" text-anchor="end" font-family="${mono}" font-size="20" fill="${C.dim}">std::expected&lt;T, AppError&gt; all the way down</text>`;
  return frame(out);
}

// AlgoVault: the REST API the C++ server exposes.
function algoVault() {
  const rows = [
    ['GET', '/api/problems', 'list + filter the vault'],
    ['POST', '/api/problems', 'save a solution'],
    ['GET', '/api/stats', 'heatmap · languages · speed'],
    ['POST', '/api/leetcode/sync', 'pull stats from LeetCode'],
    ['GET', '/api/db/export', 'full JSON backup'],
    ['GET', '/api/health', 'uptime'],
  ];
  const lines = [
    [['$ ', '#e5c07b'], ['./build/algovault_server --port 3001', C.ink]],
    [['  listening on :3001 · sqlite ./algovault.db', C.dim]],
    [['']],
    ...rows.map(([m, path, what]) => [
      [`  ${m.padEnd(5)}`, m === 'GET' ? C.green : C.lavender],
      [path.padEnd(21), C.ink],
      [what, C.dim],
    ]),
  ];
  return frame(label('ALGOVAULT / C++17 SERVER', C.lavender) + terminal({ x: 72, y: 150, w: 1056, title: 'algovault — http', lines, size: 27, lh: 66 }));
}

// Rewards platform: the database modules, every one behind RLS.
function rewards() {
  let out = label('REWARDS PLATFORM / POSTGRES + RLS', C.signal);
  const mods = ['core', 'identity', 'businesses', 'staff', 'cards', 'offers', 'partners', 'claims', 'redemptions', 'audit', 'security', 'accounts', 'reporting', 'jobs'];
  mods.forEach((m, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 72 + col * 536;
    const y = 150 + row * 86;
    out += `<rect x="${x}" y="${y}" width="520" height="68" rx="12" fill="#141d27" stroke="${C.ink}" stroke-opacity="0.12"/>`;
    out += `<text x="${x + 26}" y="${y + 43}" font-family="${mono}" font-size="24" fill="${C.ink}">${esc(m)}</text>`;
    out += `<text x="${x + 494}" y="${y + 43}" text-anchor="end" font-family="${mono}" font-size="18" fill="${C.green}">RLS ✓</text>`;
  });
  out += `<text x="72" y="${H - 52}" font-family="${mono}" font-size="20" fill="${C.dim}">deny by default · writes only through api.* RPCs · pgTAP in CI</text>`;
  return frame(out);
}

// B2B manufacturing site: its locked palette and type, client name left out.
function manufacturer() {
  const maroon = '#5c0f1f';
  const gold = '#b8893b';
  const ivory = '#fbf6ec';
  let out = `<rect width="${W}" height="${H}" fill="${ivory}"/>`;
  out += `<text x="72" y="96" font-family="${mono}" font-size="20" letter-spacing="3" fill="${gold}">GARMENT MANUFACTURER / NEXT.JS</text>`;
  out += `<text x="72" y="300" font-family="${serif}" font-size="104" fill="${maroon}">Uniforms,</text>`;
  out += `<text x="72" y="410" font-family="${serif}" font-size="104" font-style="italic" fill="${maroon}">made to order.</text>`;
  const cats = ['Premium formal', 'Premium T-shirts', 'Security uniforms'];
  cats.forEach((c, i) => {
    const x = 72 + i * 360;
    out += `<rect x="${x}" y="520" width="336" height="250" rx="6" fill="#f3e9d6" stroke="#e2d3b8"/>`;
    out += `<text x="${x + 24}" y="${560}" font-family="${mono}" font-size="17" fill="${gold}">0${i + 1}</text>`;
    out += `<text x="${x + 24}" y="${740}" font-family="${serif}" font-size="34" fill="#2a1a16">${esc(c)}</text>`;
  });
  out += `<rect x="72" y="806" width="230" height="56" rx="28" fill="${maroon}"/>`;
  out += `<text x="187" y="842" text-anchor="middle" font-family="${mono}" font-size="20" fill="${ivory}">Request a quote</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${out}</svg>`;
}

mkdirSync('public/images/work', { recursive: true });
const covers = { novashell, 'central-platform': centralPlatform, 'algo-vault': algoVault, 'rewards-platform': rewards, 'manufacturer-site': manufacturer };
for (const [name, draw] of Object.entries(covers)) {
  await sharp(Buffer.from(draw())).webp({ quality: 86 }).toFile(`public/images/work/${name}.webp`);
  console.log(`public/images/work/${name}.webp`);
}
