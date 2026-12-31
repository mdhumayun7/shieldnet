// Shared parts of every page: explained terms, the flow field, charts, tables.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const num = (x) => Number(x).toLocaleString('en-US');
export const pct = (x, d = 1) => (100 * x).toFixed(d).replace(/\.0+$/, '') + '%';
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const load = (u) => fetch(new URL('../../' + u, import.meta.url)).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r; });

export const TERMS = {
  flow: 'One conversation between two computers, summarised in one line: how long it lasted, how many packets and bytes. No content is read.',
  window: 'The stretch of traffic that is judged together. In the study it holds 20,000 ordinary flows plus the attack flows.',
  budget: 'The share of flows that may raise an alarm although they are harmless. At 1%, a window of 20,000 flows may give 200 false alarms on average.',
  classifier: 'A model trained on labelled examples of ordinary traffic and of known attacks.',
  unseen: 'An attack of a kind that the classifier never saw in training.',
  verified: 'Older flows that somebody has already confirmed as harmless.',
  check: 'An analyst looks at one flow and says: attack or harmless. In the study the label of the recording gives the answer.',
  audit: 'Checks on flows that are drawn at random. Because the draw is random, it measures the detector honestly.',
  novelty: 'A score for how much a flow differs from the older verified traffic. High means: new.',
  threshold: 'The line in the ranking. Flows above it raise an alarm.',
  detection: 'The share of attack flows that raise an alarm, counted among the flows nobody checked.',
  certificate: 'The statement that comes with the threshold: how many false alarms there can be, and why.',
  drift: 'Ordinary traffic changes with time: new services, new users, other hours of the day.',
  planned: 'The rule, the data, the test and its code were stored in the repository before any result existed.',
};
function terms() {
  let tip;
  const hide = () => { tip?.remove(); tip = null; };
  const show = (el) => {
    hide(); tip = document.createElement('div'); tip.className = 'tip'; tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); tip.textContent = TERMS[el.dataset.t]; document.body.append(tip); el.setAttribute('aria-describedby', 'tip');
    const b = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; let x = Math.max(8, Math.min(b.left, innerWidth - w - 8)), y = b.bottom + 6; if (y + h > innerHeight) y = b.top - h - 6;
    tip.style.left = x + scrollX + 'px'; tip.style.top = y + scrollY + 'px';
  };
  document.addEventListener('mouseover', (e) => { const t = e.target.closest?.('.term'); if (t) show(t); });
  document.addEventListener('mouseout', (e) => { if (e.target.closest?.('.term')) hide(); });
  document.addEventListener('focusin', (e) => { const t = e.target.closest?.('.term'); if (t) show(t); });
  document.addEventListener('focusout', hide);
  document.addEventListener('click', (e) => { const t = e.target.closest?.('.term'); if (t) { e.preventDefault(); show(t); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
}
terms();

// Light or dark: the choice is stored in this browser only
const root = document.documentElement;
export const onTheme = (f) => addEventListener('theme', f);
$('#theme')?.addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.theme = root.dataset.theme; } catch { /* private window */ } dispatchEvent(new Event('theme')); });

// The flow field: every flow of a window is one cell. Codes: 0 quiet, 1 alarm, 2 checked, 3 attack found, 4 false alarm, 5 missed attack, 6 checked and an attack, 7 pale.
// Quiet cells take one of seven tints, from the size of the flow where it is known.
const hex = (h) => (h.length === 4 ? h.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3') : h), mix = (a, b, t) => { const v = (h) => [1, 3, 5].map((k) => parseInt(hex(h).slice(k, k + 2), 16)), A = v(a), B = v(b); return `rgb(${A.map((x, k) => Math.round(x + (B[k] - x) * t)).join(',')})`; };
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
export class Field {
  constructor(canvas, n, place, { tint = null, tall = (w) => (w < 600 ? 1.05 * w : 0.36 * w) } = {}) {
    Object.assign(this, { c: canvas, g: canvas.getContext('2d'), n, place, tint, tall, code: new Uint8Array(n), rank: null, layout: 'arrival', pos: null, dim: 0 }); this.colours();
    new ResizeObserver(() => { if (this.c.parentElement.clientWidth !== this.w) this.size(); }).observe(canvas.parentElement); onTheme(() => { this.colours(); this.bucket(); if (this.pos) this.paint(this.pos); }); this.size();
  }
  colours() { const S = getComputedStyle(this.c), v = (k) => S.getPropertyValue('--' + k).trim(); this.k = { paper: v('paper'), ink: v('ink'), mark: v('mark'), attack: v('attack'), t: [0, 1, 2, 3, 4, 5, 6].map((q) => v('t' + q)) }; }
  bucket() {   // cells of one colour are painted together, the important ones last
    const { paper, ink, mark, attack, t } = this.k, B = new Map(), put = (z, fill, inner, i) => { const q = `${z}|${fill}`; let b = B.get(q); if (!b) B.set(q, b = { z, fill, inner, i: [] }); b.i.push(i); };
    const quiet = t.map((x) => mix(x, paper, this.dim)), pale = t.map((x) => mix(x, paper, 0.72));
    for (let i = 0; i < this.n; i++) { const c = this.code[i], q = this.tint ? this.tint[i] : 2; if (c === 0) put(1, quiet[q], null, i); else if (c === 7) put(0, pale[q], null, i); else if (c === 1 || c === 4) put(2, ink, null, i); else if (c === 2) put(3, mark, null, i); else if (c === 6) put(4, mark, attack, i); else if (c === 3) put(5, attack, null, i); else put(6, attack, paper, i); }
    this.B = [...B.values()].sort((a, b) => a.z - b.z);
  }
  arrival(w) {   // equal cells in the order of arrival
    const n = this.n, step = Math.max(2, Math.sqrt(w * this.tall(w) / n)), cols = Math.floor(w / step), s = w / cols, P = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) { const p = this.place[i]; P[3 * i] = (p % cols) * s; P[3 * i + 1] = Math.floor(p / cols) * s; P[3 * i + 2] = s; }
    this.h1 = Math.ceil(n / cols) * s; return P;
  }
  ranked(w) {   // the most suspicious flows first, in large cells; the rest shrinks
    const n = this.n, R = [[4, w / 18.5], [5, w / 11.8], [7, w / 7.2]].map(([r, c]) => [r, Math.round(c)]), spot = new Float32Array(3 * n), top = R.reduce((q, [r, c]) => q + r * w / c, 0), rest = n - R.reduce((q, [r, c]) => q + r * c, 0), last = Math.max(20, Math.ceil(Math.sqrt(rest * w / Math.max(60, this.h1 - top)))); let k = 0, y = 0;
    for (const [rows, cols] of [...R, [1e6, last]]) { const s = w / cols; for (let r = 0; r < rows && k < n; r++) { for (let c = 0; c < cols && k < n; c++, k++) { spot[3 * k] = c * s; spot[3 * k + 1] = y; spot[3 * k + 2] = s; } y += s; } }
    const P = new Float32Array(3 * n); for (let i = 0; i < n; i++) { const q = this.rank ? this.rank[i] : this.place[i]; P[3 * i] = spot[3 * q]; P[3 * i + 1] = spot[3 * q + 1]; P[3 * i + 2] = spot[3 * q + 2]; }
    this.h2 = y; return P;
  }
  size() {
    const w = this.c.parentElement.clientWidth; if (!w) return; this.w = w; const d = Math.min(2, devicePixelRatio || 1); this.d = d; cancelAnimationFrame(this.f);
    this.arrival(w); this.ranked(w); this.h = Math.ceil(Math.max(this.h1, this.h2)); this.c.width = Math.round(w * d); this.c.height = Math.round(this.h * d); this.c.style.height = this.h + 'px'; this.pos = this[this.layout](w); this.bucket(); this.paint(this.pos);
  }
  paint(P, upto = Infinity) {
    const g = this.g, L = this.place; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h);
    for (const b of this.B) { g.fillStyle = b.fill; const cut = b.inner ? (b.z === 6 ? 0.24 : 0.27) : 0;
      for (const i of b.i) { if (L[i] >= upto) continue; const x = P[3 * i], y = P[3 * i + 1], s = P[3 * i + 2], q = s > 5 ? s - 1.1 : s - 0.65; g.fillRect(x, y, q, q); if (cut) { const e = Math.max(1, q * cut); g.fillStyle = b.inner; g.fillRect(x + e, y + e, q - 2 * e, q - 2 * e); g.fillStyle = b.fill; } } }
  }
  arrive(time = 1500) {   // the window fills up in the order of arrival
    if (calm || !this.pos) return; cancelAnimationFrame(this.f); const t0 = performance.now(), go = (t) => { const u = Math.min(1, (t - t0) / time); this.paint(this.pos, u < 1 ? u * this.n : Infinity); if (u < 1) this.f = requestAnimationFrame(go); }; this.f = requestAnimationFrame(go);
  }
  show({ layout = this.layout, rank = this.rank, code = this.code, time = 1100, dim = 0 }) {
    this.code = code; this.dim = dim; const moved = layout !== this.layout || rank !== this.rank; this.rank = rank; this.layout = layout; if (!this.w) { this.size(); return; } this.bucket();
    const A = this.pos, B = this[layout](this.w), n = this.n; cancelAnimationFrame(this.f);
    if (!moved || calm || !A || document.hidden) { this.pos = B; this.paint(B); return; }
    const t0 = performance.now(), M = new Float32Array(A.length), late = 0.7, o = rank || this.place, go = (t) => { const u = Math.min(1, (t - t0) / time); for (let i = 0; i < n; i++) { const e = ease(u * (1 + late) - late * o[i] / n), k = 3 * i; M[k] = A[k] + (B[k] - A[k]) * e; M[k + 1] = A[k + 1] + (B[k + 1] - A[k + 1]) * e; M[k + 2] = A[k + 2] + (B[k + 2] - A[k + 2]) * e; } this.pos = M; this.paint(M); if (u < 1) this.f = requestAnimationFrame(go); else { this.pos = B; this.paint(B); } };
    this.f = requestAnimationFrame(go);
  }
  at(x, y) { const P = this.pos; for (let i = 0; i < this.n; i++) { const s = P[3 * i + 2]; if (x >= P[3 * i] && x < P[3 * i] + s && y >= P[3 * i + 1] && y < P[3 * i + 1] + s) return i; } return -1; }
}
// the same field in three dimensions where the browser can draw it
export const raise = async (f, o = {}) => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return; g.getExtension('WEBGL_lose_context')?.loseContext(); const { lift } = await import('./world.js'); lift(f, { calm, ...o }); } catch { /* the flat field stays */ } };
// hero.bin: place, rank, flags and size of every flow of the recorded run
export const openHero = async () => { const b = await load('data-404853d5/hero.bin').then((r) => r.arrayBuffer()), n = b.byteLength / 6; return { n, place: new Uint16Array(b.slice(0, 2 * n)), rank: new Uint16Array(b.slice(2 * n, 4 * n)), flag: new Uint8Array(b, 4 * n, n), tint: new Uint8Array(b, 5 * n, n) }; };
export const legend = (el, items) => { const T = { quiet: 'not checked, no alarm; shade: size of the flow', alarm: 'alarm', check: 'checked, harmless', checkhit: 'checked, an attack', hit: 'attack found', false: 'false alarm', miss: 'attack missed' }; el.innerHTML = items.map((k) => `<span><i class="sw ${k}"></i>${T[k]}</span>`).join(''); };

// Tables generated from the paper
const HEAD = { DR: 'Detection', FA: 'False alarms', FAR: 'False alarms' };
export function table(t, { us = /^(ShieldNet: learn|ShieldNet$|Hardened rule$|Guarded rule$)/, caption = true } = {}) {
  const numeric = (s) => /^[<>≈+\-−–]?\s?[\d.,]+\s?[%kM]?(\s?[±/(].*)?$/.test(s) || s === '–' || s === '';
  const head = t.head.map((r) => '<tr>' + r.map(([x, w], j) => `<th${w > 1 ? ` colspan="${w}" scope="colgroup"` : ' scope="col"'}${j ? ' class="n"' : ''}>${esc(HEAD[x] || x)}</th>`).join('') + '</tr>').join('');
  const body = t.rows.map((r) => `<tr class="${[r.rule ? 'rule' : '', r.sub || (r.c.length > 1 && r.c.slice(1).every((c) => c[0] === '')) ? 'sub' : '', us.test(r.c[0][0]) ? 'us' : ''].join(' ').trim()}">` + r.c.map(([x, w, b], j) => `<td${w > 1 ? ` colspan="${w}"` : ''}${j && numeric(x) ? ' class="n"' : ''}>${b ? '<b>' : ''}${esc(x)}${b ? '</b>' : ''}</td>`).join('') + '</tr>').join('');
  return `${caption ? `<p class="cap">${esc(t.caption)}</p>` : ''}<div class="scroll" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}
export function csv(rows, name) { const u = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map((x) => /[",\n]/.test(x) ? `"${String(x).replace(/"/g, '""')}"` : x).join(',')).join('\n')], { type: 'text/csv' })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
export const flat = (t) => [...t.head, ...t.rows.map((r) => r.c)].map((r) => r.flatMap(([x, w]) => [x, ...Array(w - 1).fill('')]));

// Charts, drawn as SVG
export const el = (w, h, inner, label) => `<svg class="chart" viewBox="0 0 ${w} ${h}" style="max-width:${w}px" role="img" aria-label="${esc(label)}">${inner}</svg>`;
export const G = { us: 'var(--proof)', them: 'var(--ink3)', bad: 'var(--attack)', ink: 'var(--ink)', line: 'var(--line2)', blue: 'var(--blue)', amber: 'var(--amber)', card: 'var(--card)' };
export function dumbbell(rows, { w = 720, left = 190, a = 's1', b = 'v1', label = '' } = {}) {
  const rh = rows.length > 30 ? 19 : 25, top = 28, W = w - left - 26, X = (v) => left + v * W, H = top + rows.length * rh + 30; let s = '';
  for (const v of [0, .25, .5, .75, 1]) s += `<line x1="${X(v)}" x2="${X(v)}" y1="${top - 6}" y2="${H - 26}" stroke="${G.line}"/><text x="${X(v)}" y="${H - 8}" text-anchor="middle">${v * 100}%</text>`;
  rows.forEach((r, i) => { const y = top + i * rh + rh / 2, p = X(r[a]), q = X(r[b]); s += `<g><title>${esc(r.name)}: classifier ${pct(r[a])}, ShieldNet ${pct(r[b])}</title><rect x="0" y="${y - rh / 2}" width="${w}" height="${rh}" fill="transparent"/><text x="${left - 14}" y="${y + 4.5}" text-anchor="end" ${rh < 20 ? 'style="font-size:12px"' : ''}>${esc(r.name)}</text><line x1="${p}" x2="${q}" y1="${y}" y2="${y}" stroke="${q >= p ? G.us : G.bad}" stroke-opacity=".42" stroke-width="3"/><circle cx="${p}" cy="${y}" r="5" fill="var(--card)" stroke="${G.them}" stroke-width="2"/><rect x="${q - 5}" y="${y - 5}" width="10" height="10" fill="${G.us}" transform="rotate(45 ${q} ${y})"/></g>`; });
  return el(w, H, s, label);
}
export function lines(xs, series, { w = 720, h = 320, log = false, min = 0, max = 1, ticks, fmt = (v) => v, xt, ref, label = '', left = 52 } = {}) {
  const R = 14, T = 14, B = 34, W = w - left - R, HH = h - T - B, X = (i) => left + (xs.length > 1 ? i / (xs.length - 1) : .5) * W, L = Math.log10, Y = (v) => T + HH * (1 - (log ? (L(Math.max(v, min)) - L(min)) / (L(max) - L(min)) : (v - min) / (max - min))); let s = '';
  for (const t of ticks) s += `<line x1="${left}" x2="${w - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="${G.line}"/><text x="${left - 9}" y="${Y(t) + 4.5}" text-anchor="end">${fmt(t)}</text>`;
  xs.forEach((x, i) => { const t = xt ? xt(x, i) : x; if (t !== null && t !== '') s += `<text x="${X(i)}" y="${h - 10}" text-anchor="${i === 0 ? 'start' : i === xs.length - 1 ? 'end' : 'middle'}">${esc(t)}</text>`; });
  if (ref) s += `<line x1="${left}" x2="${w - R}" y1="${Y(ref.v)}" y2="${Y(ref.v)}" stroke="${G.ink}" stroke-width="1.6" stroke-dasharray="6 5"/><text class="strong halo" x="${w - R}" y="${Y(ref.v) - 7}" text-anchor="end">${esc(ref.t)}</text>`;
  for (const q of series) { s += `<polyline fill="none" stroke="${G[q.c]}" stroke-width="${q.c === 'us' ? 2.6 : 1.8}" points="${q.v.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`; q.v.forEach((v, i) => { const x = X(i), y = Y(v); s += `<g><title>${esc(q.name)}, ${esc(xs[i])}: ${v}</title>${q.m === 'd' ? `<rect x="${x - 3.6}" y="${y - 3.6}" width="7.2" height="7.2" fill="${G[q.c]}" transform="rotate(45 ${x} ${y})"/>` : q.m === 't' ? `<path d="M${x} ${y - 4.6}l4.4 7.6h-8.8z" fill="var(--card)" stroke="${G[q.c]}" stroke-width="1.6"/>` : q.m === 's' ? `<rect x="${x - 3.4}" y="${y - 3.4}" width="6.8" height="6.8" fill="var(--card)" stroke="${G[q.c]}" stroke-width="1.6"/>` : `<circle cx="${x}" cy="${y}" r="3.6" fill="var(--card)" stroke="${G[q.c]}" stroke-width="1.6"/>`}</g>`; }); }
  return el(w, h, s, label);
}
export function bars(rows, { w = 720, left = 210, max = 1, fmt = (v) => v, keys, label = '', bh = 13, tick = [0, .25, .5, .75, 1], tf = (v) => v * 100 + '%', ref } = {}) {
  const gap = 13, top = 8, rh = keys.length * (bh + 2) + gap, W = w - left - 58, X = (v) => left + Math.min(v, max) / max * W, H = top + rows.length * rh + 28; let s = '';
  for (const t of tick) s += `<line x1="${X(t)}" x2="${X(t)}" y1="${top}" y2="${H - 26}" stroke="${G.line}"/><text x="${X(t)}" y="${H - 8}" text-anchor="middle">${tf(t)}</text>`;
  if (ref !== undefined) s += `<line x1="${X(ref)}" x2="${X(ref)}" y1="${top}" y2="${H - 26}" stroke="${G.ink}" stroke-width="1.6" stroke-dasharray="6 5"/>`;
  rows.forEach((r, i) => { const y = top + i * rh + gap / 2; s += `<text x="${left - 14}" y="${y + (rh - gap) / 2 + 4}" text-anchor="end">${esc(r.name)}</text>`; keys.forEach((k, j) => { const v = r[k.k]; if (v === undefined || v === null) return; const yy = y + j * (bh + 2); s += `<g><title>${esc(r.name)}, ${esc(k.name)}: ${fmt(v)}</title><rect x="${left}" y="${yy}" width="${Math.max(1.5, X(v) - left)}" height="${bh}" fill="${k.fill || G[k.c]}" ${k.stroke ? `stroke="${G[k.c]}" stroke-width="1.4"` : ''}/><text class="${k.c === 'us' ? 'strong' : ''}" x="${X(v) + 7}" y="${yy + bh - 2.2}" style="font-size:12px">${fmt(v)}</text></g>`; }); });
  return el(w, H, s, label);
}
export function histogram(v, budget, { w = 720, h = 210, label = '' } = {}) {
  const hi = Math.max(3 * budget, ...v), n = 30, H = Array(n).fill(0); v.forEach((x) => H[Math.min(n - 1, Math.floor(x / hi * n))]++); const m = Math.max(...H), L = 12, W = w - 2 * L, T = 30, B = 32, X = (x) => L + x / hi * W; let s = '';
  H.forEach((c, i) => { const y = (h - T - B - 6) * c / m; s += `<rect x="${L + i * W / n + 1}" y="${h - B - y}" width="${W / n - 2}" height="${y}" fill="${(i + .5) / n * hi > budget ? G.them : 'var(--quiet)'}"><title>${c} audits</title></rect>`; });
  const mean = v.reduce((a, b) => a + b, 0) / v.length, tick = hi / budget > 6 ? 2 : 1; for (let k = 0; k * budget <= hi; k += tick) s += `<text x="${X(k * budget)}" y="${h - 10}" text-anchor="${k ? 'middle' : 'start'}">${pct(k * budget, 2)}</text>`;
  s += `<line x1="${L}" x2="${w - L}" y1="${h - B}" y2="${h - B}" stroke="${G.ink}"/><line x1="${X(budget)}" x2="${X(budget)}" y1="${T - 12}" y2="${h - B}" stroke="${G.ink}" stroke-width="1.8" stroke-dasharray="6 5"/><text class="strong" x="${X(budget) + 7}" y="${T - 13}">budget ${pct(budget, 2)}</text><line x1="${X(mean)}" x2="${X(mean)}" y1="${T - 12}" y2="${h - B}" stroke="${G.us}" stroke-width="3"/><text x="${X(mean) - 7}" y="${T - 13}" text-anchor="end" style="fill:${G.us};font-weight:620">average ${pct(mean, 2)}</text>`;
  return el(w, h, s, label);
}
export const key = (items) => '<div class="key">' + items.map(([c, m, t]) => `<span><svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden="true">${m === 'd' ? `<rect x="-5" y="-5" width="10" height="10" fill="${G[c]}" transform="rotate(45)"/>` : m === 't' ? `<path d="M0-6l6 10h-12z" fill="var(--card)" stroke="${G[c]}" stroke-width="2"/>` : m === 's' ? `<rect x="-5" y="-5" width="10" height="10" fill="var(--card)" stroke="${G[c]}" stroke-width="2"/>` : m === 'b' ? `<rect x="-6" y="-6" width="12" height="12" fill="${G[c]}"/>` : m === 'h' ? `<rect x="-6" y="-6" width="12" height="12" fill="var(--line)" stroke="${G[c]}" stroke-width="1.4"/>` : `<circle r="5" fill="var(--card)" stroke="${G[c]}" stroke-width="2"/>`}</svg>${t}</span>`).join('') + '</div>';
export function numbers(head, rows, name) { return `<details><summary>Show the numbers</summary><div class="scroll" tabindex="0" role="region" aria-label="${esc(name)}"><table><thead><tr>${head.map((h, i) => `<th scope="col"${i ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => '<tr>' + r.map((x, i) => `<td${i ? ' class="n"' : ''}>${esc(x)}</td>`).join('') + '</tr>').join('')}</tbody></table></div></details>`; }

const marks = $$('.toc a'); if (marks.length && 'IntersectionObserver' in window) {
  const seen = new Set(), T = marks.map((a) => $(a.getAttribute('href'))), io = new IntersectionObserver((E) => { E.forEach((e) => seen[e.isIntersecting ? 'add' : 'delete'](e.target)); const k = T.findIndex((t) => seen.has(t)); marks.forEach((a, i) => a.classList.toggle('on', i === k)); if (k >= 0) { const box = marks[k].parentElement; if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: marks[k].offsetLeft - 40, behavior: calm ? 'auto' : 'smooth' }); } }, { rootMargin: '-130px 0px -55% 0px' }); T.forEach((t) => t && io.observe(t));
}
