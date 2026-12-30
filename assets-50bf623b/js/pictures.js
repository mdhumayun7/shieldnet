// Pictures that several pages share. All of them draw real data of the study.
import { $, $$, G, el, num, pct, esc, calm } from './common.js';
export const wide = (box, max = 1100, min = 300) => Math.max(min, Math.min(max, box.clientWidth || max));
export const redraw = (f) => { let w = innerWidth, t; f(); addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(f, 140); }); };

// Every attack as a dot: upper row the classifier, lower row ShieldNet, a line joins the same attack
export function swarm(rows, { w = 900, a = 's1', b = 'v1', label = '' } = {}) {
  const small = w < 560, r = small ? 3.6 : rows.length > 30 ? 5.4 : 7.5, L = small ? 44 : 196, R = small ? 14 : 24, h = small ? 400 : 350, y1 = small ? 118 : 92, y2 = small ? 306 : 256, X = (v) => L + v * (w - L - R), mean = (k) => rows.reduce((q, x) => q + x[k], 0) / rows.length;
  const place = (k, y) => { const P = []; [...rows.keys()].sort((i, j) => rows[i][k] - rows[j][k]).forEach((i) => { const x = X(rows[i][k]); for (let q = 0; ; q++) { const m = 84, col = Math.floor(q / m), dy = (q % 2 ? 1 : -1) * Math.ceil((q % m) / 2) * 1.05, xx = x + (rows[i][k] > .5 ? 1 : -1) * col * (2 * r + .8); if (P.every((p) => !p || (p.x - xx) ** 2 + (p.y - y - dy) ** 2 >= (2 * r + 0.6) ** 2)) { P[i] = { x: xx, y: y + dy }; break; } } }); return P; };
  const A = place(a, y1), B = place(b, y2); let s = '';
  for (const v of [0, .25, .5, .75, 1]) s += `<line x1="${X(v)}" x2="${X(v)}" y1="34" y2="${h - 34}" stroke="${G.line}"/><text x="${X(v)}" y="${h - 14}" text-anchor="${small && v === 0 ? 'start' : small && v === 1 ? 'end' : 'middle'}">${v * 100}%</text>`;
  rows.forEach((x, i) => { s += `<line x1="${A[i].x}" y1="${A[i].y}" x2="${B[i].x}" y2="${B[i].y}" stroke="${x[b] >= x[a] ? G.us : G.bad}" stroke-width="1.3" stroke-opacity="${rows.length > 30 ? .3 : .5}"/>`; });
  rows.forEach((x, i) => { const t = `<title>${esc(x.name)}: classifier ${pct(x[a])}, ShieldNet ${pct(x[b])}</title>`; s += `<g>${t}<circle cx="${A[i].x}" cy="${A[i].y}" r="${r}" fill="${G.card}" stroke="${G.them}" stroke-width="2"/></g><g>${t}<circle cx="${B[i].x}" cy="${B[i].y}" r="${r}" fill="${G.us}" stroke="${G.card}" stroke-width="1"/></g>`; });
  const row = (y, k, name, c) => { const m = mean(k), top = small ? y - 70 : y; return small ? `<text x="${L}" y="${top}" style="font-size:15px;fill:${c};font-weight:640">${name}: ${pct(m, 0)} on average</text>` : `<text x="0" y="${y - 6}" style="font-size:16px;fill:${c};font-weight:640">${name}</text><text x="0" y="${y + 26}" style="font-size:32px;fill:${c};font-weight:680;font-stretch:112%">${pct(m, 0)}</text>`; };
  s += row(y1, a, 'Classifier', 'var(--ink2)') + row(y2, b, 'ShieldNet', G.us);
  for (const [k, y, c] of [[a, y1, G.them], [b, y2, G.us]]) { const x = X(mean(k)); s += `<path d="M${x} ${y - 38}v76" stroke="${c}" stroke-width="2.4" stroke-dasharray="2 4" fill="none"/>`; }
  return el(w, h, s, label);
}

// The places of the attack flows in several rankings, on a logarithmic axis. Left is the front.
export function strips(lanes, n, { w = 760, label = '', tall = 34 } = {}) {
  const k = lanes[0].ranks.length, small = w < 440, L = small ? 86 : 118, R = small ? 40 : 66, rh = small ? 30 : tall, top = 30, h = top + lanes.length * rh + 30, X = (v) => L + Math.log10(v) / Math.log10(n) * (w - L - R); let s = '';
  s += `<rect x="${L}" y="${top - 4}" width="${X(k) - L}" height="${lanes.length * rh}" fill="var(--mark)" fill-opacity=".28"/><text x="${L}" y="${top - 12}">front: the first ${k} places</text><text x="${w}" y="${top - 12}" text-anchor="end">${small ? 'in front' : 'of ' + k + ' in front'}</text>`;
  for (const v of [1, 10, 100, 1000, 10000]) if (v < n) s += `<line x1="${X(v)}" x2="${X(v)}" y1="${top - 4}" y2="${h - 28}" stroke="${G.line}"/><text x="${X(v)}" y="${h - 9}" text-anchor="middle">${small && v >= 1000 ? v / 1000 + 'k' : num(v)}</text>`;
  lanes.forEach((q, i) => { const y = top + i * rh, c = q.ranks.filter((x) => x <= k).length; s += `<text x="0" y="${y + rh / 2 + 1}" class="${i === lanes.length - 1 ? 'strong' : ''}" ${small ? 'style="font-size:12px"' : ''}>${esc(q.name)}</text><line x1="${L}" x2="${w - R + 6}" y1="${y + rh - 5}" y2="${y + rh - 5}" stroke="${G.line}"/>`; s += `<path d="${q.ranks.map((v) => `M${X(v).toFixed(1)} ${y + 2}v${rh - 9}`).join('')}" stroke="${G.bad}" stroke-width="1.8" stroke-opacity=".8"/><text class="strong" x="${w}" y="${y + rh / 2 + 1}" text-anchor="end">${c}</text>`; });
  return el(w, h, s, label);
}

// The random check as a game: draw, see the line, watch the average. Same steps as learn.certify, on the frozen ranking of the recorded run.
export function auditGame(box, A) {
  const N = A.n, att = new Set(A.attacks); let single = false, runs = [], cur = null;
  const measure = (drawn) => { const need = single ? 299 : 199, rank = single ? 1 : 2, ben = drawn.filter((p) => !att.has(p)).sort((x, y) => x - y), line = ben[rank - 1], hits = drawn.filter((p) => p < line).length, at = A.attacks.filter((p) => p < line).length, atHit = drawn.filter((p) => p < line && att.has(p)).length; return { drawn, line, need, false: line - at - (hits - atHit), found: at - atHit, of: A.attacks.length - drawn.filter((p) => att.has(p)).length }; };
  const draw = () => { const need = single ? 299 : 199, s = new Set(), out = []; let b = 0; while (b < need && out.length < (single ? 400 : 300)) { const p = Math.floor(Math.random() * N); if (s.has(p)) continue; s.add(p); out.push(p); if (!att.has(p)) b++; } return measure(out); };
  box.innerHTML = `<div class="btns" style="margin-bottom:14px"><button type="button" class="btn main" data-n="1">Draw at random</button><button type="button" class="btn" data-n="100">Draw 100 times</button><div class="seg" role="group" aria-label="Kind of limit"><button type="button" data-s="0" aria-pressed="true">Limit on average</button><button type="button" data-s="1" aria-pressed="false">Limit for every window</button></div></div><div class="g1"></div><p class="g2" aria-live="polite" style="min-height:3em"></p><div class="g3"></div><p class="g4 small muted" style="min-height:2.9em"></p>`;
  const paint = () => {
    const w = wide(box, 1040), front = 1200, X = (p) => 4 + Math.min(1, p / front) * (w - 8), q = cur; let s = `<rect x="4" y="26" width="${w - 8}" height="40" fill="var(--t1)"/><rect x="4" y="26" width="${Math.max(1, X(q.line) - 4)}" height="40" fill="${G.ink}" fill-opacity=".82"/>`;
    s += `<path d="${A.attacks.filter((p) => p < front).map((p) => `M${X(p + .5).toFixed(1)} 27v38`).join('')}" stroke="${G.bad}" stroke-width="${Math.max(1, (w - 8) / front)}"/>`;
    s += q.drawn.filter((p) => p < front).map((p) => `<rect x="${X(p) - 3.5}" y="69" width="7" height="7" fill="var(--mark)" stroke="${G.ink}" stroke-width="1"/>`).join('') + `<line x1="${X(q.line)}" x2="${X(q.line)}" y1="16" y2="80" stroke="${G.us}" stroke-width="3"/><text class="strong" x="${X(q.line) + (q.line > front * .7 ? -8 : 8)}" y="17" text-anchor="${q.line > front * .7 ? 'end' : 'start'}" style="fill:${G.us}">the line</text><text x="4" y="97">most suspicious</text><text x="${w - 4}" y="97" text-anchor="end">place ${num(front)} of ${num(N)}</text>`;
    $('.g1', box).innerHTML = el(w, 102, s, 'The front of the frozen ranking with the attack flows, the random checks and the line');
    const share = q.false / A.flows; $('.g2', box).innerHTML = `<b>This draw: ${num(q.false)} false alarms, ${pct(share, 2)} of the window.</b> ${num(q.drawn.length)} flows were drawn, ${q.drawn.filter((p) => p < front).length} of them in this part (yellow). The ${single ? 'highest' : 'second-highest'} harmless one is the line; every flow in front of it raises an alarm. ${q.found} of ${q.of} attack flows are found.`;
    const hi = 3.2, nb = 40, H = Array(nb).fill(0); runs.forEach((v) => H[Math.min(nb - 1, Math.floor(v * 100 / hi * nb))]++); const m = Math.max(6, ...H), hh = 130, Y = (c) => hh - 24 - c / m * (hh - 50), XX = (v) => 4 + Math.min(v, hi) / hi * (w - 8), mean = runs.reduce((x, y) => x + y, 0) / runs.length, above = runs.filter((v) => v > .01).length; s = '';
    H.forEach((c, i) => { if (c) s += `<rect x="${XX(i / nb * hi) + 1}" y="${Y(c)}" width="${(w - 8) / nb - 2}" height="${hh - 24 - Y(c)}" fill="${(i + .5) / nb * hi > 1 ? G.them : 'var(--quiet)'}"/>`; });
    for (const v of [0, 1, 2, 3]) s += `<text x="${XX(v)}" y="${hh - 6}" text-anchor="${v ? 'middle' : 'start'}">${v}%</text>`;
    s += `<line x1="4" x2="${w - 4}" y1="${hh - 24}" y2="${hh - 24}" stroke="${G.ink}"/><line x1="${XX(1)}" x2="${XX(1)}" y1="10" y2="${hh - 24}" stroke="${G.ink}" stroke-width="1.8" stroke-dasharray="6 5"/><text class="strong" x="${XX(1) + 8}" y="18">limit 1%</text><line x1="${XX(mean * 100)}" x2="${XX(mean * 100)}" y1="4" y2="${hh - 24}" stroke="${G.us}" stroke-width="3"/>`;
    $('.g3', box).innerHTML = el(w, hh, s, `False alarms of ${runs.length} draws, average ${pct(mean, 2)}`);
    $('.g4', box).innerHTML = `${num(runs.length)} draw${runs.length > 1 ? 's' : ''} so far. <b style="color:var(--proof)">Average ${pct(mean, 2)}</b> (green line), ${above} above the limit${runs.length > 1 ? ` (${pct(above / runs.length, 0)})` : ''}. ${runs.length < 100 ? 'A few draws say little: draw 100 times.' : single ? 'With this certificate at most 5% of the draws may lie above the limit.' : 'Single draws scatter, the average stays within the limit.'}`;
  };
  const start = () => { cur = single ? draw() : measure(A.drawn); runs = [cur.false / A.flows]; paint(); };
  $$('[data-n]', box).forEach((b) => b.addEventListener('click', () => { for (let i = 0; i < +b.dataset.n; i++) { cur = draw(); runs.push(cur.false / A.flows); } paint(); }));
  $$('[data-s]', box).forEach((b) => b.addEventListener('click', () => { single = b.dataset.s === '1'; $$('[data-s]', box).forEach((x) => x.setAttribute('aria-pressed', x === b)); start(); }));
  cur = measure(A.drawn); runs = [cur.false / A.flows]; redraw(paint); return () => runs.reduce((x, y) => x + y, 0) / runs.length;
}

// The two pieces of evidence of the immediate decision
export function evidence(E, { w = 620 } = {}) {
  const L = 44, B = 40, h = Math.min(400, w * .8), mx = Math.max(...E.attack[0], ...E.harmless[0]) * 1.04, my = Math.max(...E.attack[1], ...E.harmless[1]) * 1.04, X = (v) => L + v / mx * (w - L - 10), Y = (v) => h - B - v / my * (h - B - 12); let s = '';
  for (const v of [0, 2, 4, 6, 8, 10]) { if (v < mx) s += `<line x1="${X(v)}" x2="${X(v)}" y1="12" y2="${h - B}" stroke="${G.line}"/><text x="${X(v)}" y="${h - B + 18}" text-anchor="middle">${v}</text>`; if (v < my) s += `<line x1="${L}" x2="${w - 10}" y1="${Y(v)}" y2="${Y(v)}" stroke="${G.line}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`; }
  E.harmless[0].forEach((v, i) => { const a = E.harmless[2][i]; s += `<rect x="${(X(v) - 2).toFixed(1)}" y="${(Y(E.harmless[1][i]) - 2).toFixed(1)}" width="4" height="4" fill="${a ? G.ink : 'var(--t4)'}" ${a ? '' : 'fill-opacity=".6"'}/>`; });
  E.attack[0].forEach((v, i) => { const a = E.attack[2][i], x = X(v), y = Y(E.attack[1][i]); s += `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="${a ? G.bad : G.card}" stroke="${a ? G.card : G.bad}" stroke-width="${a ? .8 : 2}"/>`; });
  return el(w, h, s + `<text x="${w - 10}" y="${h - 4}" text-anchor="end">evidence of the classifier</text><text x="${L + 6}" y="22">evidence of the map</text>`, 'Evidence of the classifier and of the map for harmless flows and attack flows');
}
// The map of ordinary traffic, seen from the direction with the largest differences
export function normalMap(M, { w = 620 } = {}) {
  const P = [...M.flows, ...M.centres, ...M.three], lo = [0, 1].map((k) => Math.min(...P.map((p) => p[k]))), hi = [0, 1].map((k) => Math.max(...P.map((p) => p[k]))), h = Math.min(430, w * .72), X = (p) => 12 + (p[0] - lo[0]) / (hi[0] - lo[0]) * (w - 24), Y = (p) => 12 + (p[1] - lo[1]) / (hi[1] - lo[1]) * (h - 24), C = [G.bad, 'var(--t5)', G.ink]; let s = '';
  s += M.flows.map((p) => `<circle cx="${X(p).toFixed(1)}" cy="${Y(p).toFixed(1)}" r="1.7" fill="var(--t3)"/>`).join('') + M.centres.map((p) => `<circle cx="${X(p).toFixed(1)}" cy="${Y(p).toFixed(1)}" r="2.6" fill="none" stroke="${G.blue}" stroke-width="1.1"/>`).join('');
  M.three.forEach((p, i) => { const q = M.centres[M.nearest[i]]; s += `<line x1="${X(p)}" y1="${Y(p)}" x2="${X(q)}" y2="${Y(q)}" stroke="${C[i]}" stroke-width="2"/><rect x="${X(p) - 6.5}" y="${Y(p) - 6.5}" width="13" height="13" fill="${C[i]}" stroke="${G.card}" stroke-width="1.6"/>`; });
  return el(w, h, s, 'Map of ordinary traffic with typical points and the three followed flows');
}
// The first packets of the three followed flows
export function packets(F, { w = 860 } = {}) {
  const small = w < 560, C = ['var(--attack)', 'var(--t4)', 'var(--ink)'], T = ['Kaiji flow', 'Ordinary flow', 'Odd but harmless flow'], cw = small ? w : (w - 48) / 3, H = 132, S = (v) => v / 1448 * 92; let s = '';
  F.forEach((f, i) => { const x0 = small ? 0 : i * (cw + 24), y0 = small ? i * (H + 26) : 0; s += `<text class="strong" x="${x0}" y="${y0 + 14}">${T[i]}</text><line x1="${x0}" x2="${x0 + cw}" y1="${y0 + H - 10}" y2="${y0 + H - 10}" stroke="${G.ink}"/>`; for (let k = 0; k < 8; k++) { const v = f.flow['len_' + (k + 1)], bw = cw / 8, y = y0 + H - 10 - S(v); if (v) s += `<rect x="${x0 + k * bw + 2}" y="${y}" width="${bw - 5}" height="${S(v)}" fill="${C[i]}"/><text x="${x0 + k * bw + bw / 2}" y="${y - 5}" text-anchor="middle" style="font-size:11.5px">${v}</text>`; else s += `<rect x="${x0 + k * bw + 2}" y="${y0 + H - 13}" width="${bw - 5}" height="3" fill="${G.line}"/>`; } });
  return el(w, small ? 3 * (H + 26) : H, s, 'Lengths of the first eight packets with content of the three followed flows');
}
// Recordings by year; the area shows the number of flows
export function timeline(D, { w = 1060 } = {}) {
  const small = w < 700, K = [['lab', 'Laboratory'], ['real', 'Networks in use'], ['exercise', 'Live exercises']], L = small ? 8 : 150, R = small ? 30 : 60, at = K.map(([k]) => (small ? 34 + 25 * D.filter((d) => d.k === k).length : 128)), top = 10, h = top + at.reduce((p, q) => p + q, 0) + 30, y0 = 2010.5, y1 = 2026.8, X = (y) => L + (y - y0) / (y1 - y0) * (w - L - R), r = (n) => Math.max(5, Math.sqrt(n) / (small ? 260 : 170)); let s = '', late = '';
  for (let y = 2011; y <= 2026; y += small ? 5 : 3) s += `<line x1="${X(y)}" x2="${X(y)}" y1="${top}" y2="${h - 26}" stroke="${G.line}"/><text x="${X(y)}" y="${h - 8}" text-anchor="middle">${y}</text>`;
  K.forEach(([k, t], i) => { const rh = at[i], y = top + at.slice(0, i).reduce((p, q) => p + q, 0); s += `<line x1="0" x2="${w}" y1="${y + rh}" y2="${y + rh}" stroke="var(--line)"/><text class="strong" x="0" y="${y + 20}">${t}</text>`; D.filter((d) => d.k === k).sort((a, b) => a.y - b.y).forEach((d, j) => { const cy = y + (small ? 42 + j * 25 : 34 + (j % 3) * 31), cx = X(d.y), q = r(d.n), end = cx + q + 6 + d.t.length * 6.4 > w || d.t === 'LSPR23'; late += `<text class="halo" x="${end ? cx - q - 6 : cx + q + 6}" y="${cy + 4.5}" text-anchor="${end ? 'end' : 'start'}" ${small ? 'style="font-size:11.5px"' : ''}>${esc(d.t)}</text>`; s += `<g><title>${esc(d.t)}: ${num(d.n)} flows, ${esc(d.w)}</title><circle cx="${cx}" cy="${cy}" r="${q}" fill="${d.f ? G.us : G.blue}" fill-opacity=".78"/></g>`; }); });
  return el(w, h, s + late, 'Datasets by year of recording and kind of traffic');
}
