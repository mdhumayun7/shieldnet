// The three levels, each as its own simulation. All flows, ranks, checks and rates are recorded ones; the everyday comparisons stand in the text only.
import { $, $$, load, calm, onTheme, num } from './common.js';
const [Y, L] = await Promise.all(['data-c9464020/story.json', 'data-c9464020/levels.json'].map((f) => load(f).then((r) => r.json())));
const V = 'paper card ink ink2 ink3 line line2 sheet quiet mark attack proof blue amber t1 t2 t3 t5'.split(' '), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ez = (u) => (u = cl(u), u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2), part = (u, a, b) => ez((u - a) / (b - a)), mix = (a, b, u) => a + (b - a) * u;
class Sim {
  constructor(box, { tall, ms, draw }) {
    Object.assign(this, { box, tall, ms, draw, k: 0, u: 1, on: false }); this.c = $('canvas', box); this.g = this.c.getContext('2d'); this.li = $$('.simsteps>li', box); this.btn = $('.simplay', box);
    this.li.forEach((l, i) => $('button', l).addEventListener('click', () => this.go(i, true, false)));
    this.btn.addEventListener('click', () => { if (this.box.classList.contains('stage')) { if (this.on) this.stop(); else if (this.u >= 1) this.go(this.k, true, false); else { this.chain = false; this.start(); } } else if (this.on) this.stop(); else if (this.k === this.li.length - 1 && this.u >= 1) this.go(0, true, true); else if (this.u >= 1) this.go(this.k + 1, true, true); else { this.chain = true; this.start(); } });
    $('.simnext', box).addEventListener('click', () => this.go(Math.min(this.k + 1, this.li.length - 1), true, false)); $('.simback', box).addEventListener('click', () => this.go(Math.max(0, this.k - 1), true, false));
    onTheme(() => this.paint()); new ResizeObserver(() => { const w = this.c.parentElement.clientWidth; const H = this.box.classList.contains('stage') ? this.c.parentElement.clientHeight : 0; if (w && (w !== this.W || H !== this.H)) this.size(w); }).observe(this.c.parentElement); this.go(0, false, false); this.size(this.c.parentElement.clientWidth);
    if (!calm) new IntersectionObserver((E, io) => { if (E[0].isIntersecting) { io.disconnect(); if (!this.touched && !document.body.classList.contains('staging')) this.go(0, true, true, true); } }, { threshold: .55 }).observe(this.c);
    document.addEventListener('visibilitychange', () => document.hidden && this.stop());
  }
  size(W) { if (!W) return; const on = this.box.classList.contains('stage'), H = on ? this.c.parentElement.clientHeight : 0; let z = 1, w = W, h = this.tall(W); if (on && H) { w = W > H ? 760 : 420; z = Math.min(W / w, H / this.tall(w)); w = W / z; h = H / z; } const d = z * Math.min(2, devicePixelRatio || 1); this.W = W; this.H = H; Object.assign(this, { w, h, d }); this.c.width = w * d; this.c.height = h * d; this.c.style.height = h * z + 'px'; this.paint(); }
  paint() { if (!this.w) return; const S = getComputedStyle(this.c), C = Object.fromEntries(V.map((v) => [v, S.getPropertyValue('--' + v).trim()])), g = this.g; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h); g.globalAlpha = 1; this.draw(pen(g, C, this.w), this.w, this.h, this.k, this.u, C); }
  go(k, move, chain, auto) { if (!auto && move) this.touched = true; this.k = k; this.chain = chain; this.li.forEach((l, i) => { l.classList.toggle('on', i === k); $('button', l).setAttribute('aria-expanded', i === k); }); $('.simback', this.box).disabled = !k; $('.simnext', this.box).disabled = k === this.li.length - 1; this.moved?.(); if (move && !calm) { this.u = 0; this.start(); } else { this.u = 1; this.stop(); this.paint(); } }
  start() { cancelAnimationFrame(this.f); this.on = true; this.face(); let last = performance.now(); const tick = (t) => { if (!this.on) return; this.u = Math.min(1, this.u + Math.min(60, t - last) / this.ms[this.k]); last = t; this.paint(); if (this.u < 1) { this.f = requestAnimationFrame(tick); return; } if (this.chain && this.k < this.li.length - 1) this.w8 = setTimeout(() => this.on && this.go(this.k + 1, true, true, true), 2600); else this.stop(); }; clearTimeout(this.w8); this.f = requestAnimationFrame(tick); }
  stop() { this.on = false; cancelAnimationFrame(this.f); clearTimeout(this.w8); this.face(); }
  face() { this.btn.textContent = this.on ? 'Pause' : this.u >= 1 && this.box.classList.contains('stage') ? 'Play again' : this.k === this.li.length - 1 && this.u >= 1 ? 'Play again' : 'Play'; }
}
const pen = (g, C, w) => { const small = w < 560, p = { small,
  a: (v) => { g.globalAlpha = cl(v); return p; },
  text: (s, x, y, { c = C.ink2, size = small ? 12.5 : 14, bold, to = 'left' } = {}) => { g.font = `${bold ? 660 : 440} ${size}px Archivo,Arial,sans-serif`; g.textAlign = to; g.fillStyle = c; g.fillText(s, x, y); return p; },
  line: (x1, y1, x2, y2, c, t = 1, dash = []) => { g.beginPath(); g.setLineDash(dash); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = c; g.lineWidth = t; g.stroke(); g.setLineDash([]); return p; },
  path: (P, c, t = 2) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = c; g.lineWidth = t; g.lineJoin = 'round'; g.stroke(); return p; },
  box: (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); return p; }, frame: (x, y, a, b, c, t = 1.5) => { g.strokeStyle = c; g.lineWidth = t; g.strokeRect(x, y, a, b); return p; },
  dot: (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); return p; }, ring: (x, y, r, c, t = 1.2) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = t; g.stroke(); return p; },
  sq: (x, y, r, c, rim) => { if (rim) { g.fillStyle = rim; g.fillRect(x - r - 1.6, y - r - 1.6, 2 * r + 3.2, 2 * r + 3.2); } g.fillStyle = c; g.fillRect(x - r, y - r, 2 * r, 2 * r); return p; } }; return p; };
const NAME = ['Attack flow (Kaiji)', 'Ordinary flow', 'Unusual, but harmless'], hue = (C) => [C.attack, C.t5, C.ink];

// ---- bottom level: the picture of ordinary traffic, and keeping it up to date
const M = Y.map, all = [...M.flows, ...M.centres, ...M.three], lo = [0, 1].map((k) => Math.min(...all.map((p) => p[k]))), hi = [0, 1].map((k) => Math.max(...all.map((p) => p[k])));
const bottom = (p, w, h, k, u, C) => {
  if (k < 3) {
    const X = (q) => 16 + (q[0] - lo[0]) / (hi[0] - lo[0]) * (w - 32), Z = (q) => 34 + (q[1] - lo[1]) / (hi[1] - lo[1]) * (h - 62), n = k ? M.flows.length : Math.floor(ez(u) * M.flows.length);
    p.a(k ? .55 : 1); for (let i = 0; i < n; i++) p.dot(X(M.flows[i]), Z(M.flows[i]), 2, C.t3); p.a(1);
    if (k) { const m = k > 1 ? M.centres.length : Math.floor(part(u, .05, .9) * M.centres.length); p.a(k > 1 ? .6 : 1); for (let i = 0; i < m; i++) p.ring(X(M.centres[i]), Z(M.centres[i]), 3, C.blue); p.a(1); }
    if (k === 2) M.three.forEach((q, i) => { const v = part(u, .3 * i, .3 * i + .3), c = M.centres[M.nearest[i]], x = X(q), y = mix(-10, Z(q), v), e = part(u, .3 * i + .22, .3 * i + .38); if (!v) return; if (e) { p.line(x, Z(q), mix(x, X(c), e), mix(Z(q), Z(c), e), hue(C)[i], 3); } p.sq(x, y, 7, hue(C)[i], C.paper); });
    p.text(k ? k === 1 ? '1,024 typical points stand for all of them' : 'How far is a flow from the nearest typical point?' : 'Each dot: one older flow, confirmed as harmless', 16, 20, { bold: 1, c: C.ink });
    if (k === 2) { const yy = h - 8; let x = 16; L.flows.forEach((f, i) => { if (part(u, .3 * i + .2, .3 * i + .38) < .5) return; const s = `${['Attack', 'Ordinary', 'Unusual'][i]}${p.small ? '' : ': distance'} ${f.density}`; p.sq(x + 5, yy - 5, 5, hue(C)[i]); p.text(s, x + 16, yy, { size: p.small ? 11.5 : 13.5 }); x += (w - 32) * (p.small ? [.31, .37][i] || 0 : 1 / 3); }); }
    return;
  }
  const D = L.drift, N = D.kept.length, l = 44, r = 12, t = 44, b = k === 4 ? 104 : 40, X = (i) => l + i / (N - 1) * (w - l - r), Z = (v) => t + (1 - v / 100) * (h - t - b), m = Math.max(1, ez(u) * (N - 1)), curve = (A, e) => { const P = []; for (let i = 0; i <= Math.floor(e); i++) P.push([X(i), Z(A[i])]); if (e % 1) { const i = Math.floor(e); P.push([X(e), Z(mix(A[i], A[i + 1], e % 1))]); } return P; };
  p.text('Harmless flows that look suspicious, in every 100', 12, 20, { bold: 1, c: C.ink }); for (const v of [0, 25, 50, 75, 100]) p.line(l, Z(v), w - r, Z(v), C.line2).text(String(v), l - 8, Z(v) + 4, { to: 'right' });
  p.line(l, Z(1), w - r, Z(1), C.ink, 1.6, [5, 4]); p.a(k === 4 ? .38 : 1).path(curve(D.frozen, k === 4 ? N - 1 : m), C.amber, 2.6).a(1);
  const late = X(N - 1) - 4; if (k === 4 || u > .7) p.text(p.small ? 'never renewed' : 'the old picture, never renewed', X(1), Z(76), { c: C.amber, bold: 1 });
  if (k === 4) {
    p.path(curve(D.kept, m), C.proof, 3); if (u > .5) p.text('renewed', X(1), Z(8), { c: C.proof, bold: 1 });
    const y = h - 58, W = w - l - r, at = X(m), a = Math.max(l, at - W * .16), a0 = Math.max(l, a - W * .42); p.box(l, y, W, 20, C.line2).box(l, y, at - l, 20, C.t1).box(a0, y, a - a0, 20, C.t3).box(a, y, at - a, 20, C.mark).line(at, t, at, y + 24, C.ink, 1.4, [3, 3]);
    p.box(l, h - 24, 11, 11, C.mark).text(p.small ? 'newest: alarm line' : 'newest checked flows: new alarm line', l + 17, h - 14, { size: p.small ? 11.5 : 13 }); const x2 = l + (p.small ? 128 : 270); p.box(x2, h - 24, 11, 11, C.t3).text(p.small ? 'before: new picture' : 'the ones before them: new picture of normal', x2 + 17, h - 14, { size: p.small ? 11.5 : 13 });
  } else p.text('time: 160,000 flows of 2022', w - r, h - 12, { to: 'right' });
};

// ---- middle level: one flow, two questions, one answer at once
const E = Y.evidence, top0 = 10.4, R = 1.5, TA = L.inline.tau_alert, order = [...E.harmless[0].keys()].sort((a, b) => (a * 7919) % 1409 - (b * 7919) % 1409);
const middle = (p, w, h, k, u, C) => {
  const s = p.small, one = k < 3, f = [L.flows[1], L.flows[2], L.flows[0]][k], j = [1, 2, 0][k], col = one && hue(C)[j], pw = s ? w - 24 : w * .5, px = s ? 34 : w - pw - 8, py = s ? 176 : 40, ph = (s ? h - 176 - 116 : h - 40 - 48), X = (v) => px + v / 8 * (w - px - 12), Z = (v) => py + (1 - v / top0) * ph;
  // the plane: both answers together
  p.box(px, py, w - px - 12, ph, C.sheet); const P = []; for (let i = 0; i <= 40; i++) { const a = TA * i / 40; P.push([X(a), Z(Math.max(0, TA ** R - a ** R) ** (1 / R))]); } p.path(P, C.ink, 2.2); p.text('alarm', X(7.8), Z(9.5), { bold: 1, to: 'right', c: C.ink }).text('pass', X(3.1), Z(1.3), { bold: 1, c: C.ink }).text('looks like a known attack', w - 12, py + ph + 18, { to: 'right', size: s ? 11.5 : 13 }).text('unlike normal', px, py - 9, { size: s ? 11.5 : 13 });
  const gates = (cnt, lit) => { const G = [['ALLOW', 'passes', C.proof], ['ALERT', s ? 'is reported' : 'somebody looks', C.amber], ['BLOCK', 'is cut off', C.attack]]; G.forEach(([n, sub, c], i) => { const gw = s ? (w - 40) / 3 : pw * .74, x = s ? 12 + i * (gw + 8) : 8, y = s ? h - 78 : h - 160 + i * 52, on = lit === n || cnt; p.a(on ? 1 : .42).box(x, y, gw, s ? 66 : 44, C.card).frame(x, y, gw, s ? 66 : 44, lit === n ? c : C.line, lit === n ? 3 : 1.2).box(x, y, 6, s ? 66 : 44, c); p.text(n, x + 14, y + (s ? 20 : 19), { bold: 1, c: C.ink }).text(cnt ? '' : sub, x + 14, y + 36, { size: s ? 11 : 13 }); if (cnt) { p.text(num(cnt[0][i]), x + 14, y + 37, { size: 13, c: C.ink }); s ? p.text(`${cnt[1][i]} Kaiji`, x + 14, y + 55, { size: 12, c: C.attack, bold: 1 }) : p.text(`${cnt[1][i]} Kaiji`, x + gw - 10, y + 28, { size: 14, c: C.attack, bold: 1, to: 'right' }); } p.a(1); }); };
  if (one) {
    const a = part(u, 0, .16), b = part(u, .18, .44), c = part(u, .48, .72), d = part(u, .76, .86), bw = s ? w - 24 : pw * .74, bar = (y, t, v, m, q, cc) => p.text(t, 12, y, { size: s ? 12.5 : 13.5 }).box(12, y + 7, bw, 12, C.line2).box(12, y + 7, bw * cl(v / m) * q, 12, cc);
    p.a(a).sq(20, 20, 8, col).text(NAME[j], 38, 25, { bold: 1, size: s ? 15 : 17, c: C.ink }).text(`${num(f.packets)} packets, ${num(f.bytes)} bytes, first message ${num(f.length)} bytes`, 12, 50, { size: s ? 12.5 : 13.5 }).a(1);
    const y0 = s ? 78 : 88; bar(y0, 'Does it look like a known attack?', f.e1, 8, part(u, .18, .32), C.blue); bar(y0 + 44, 'Is it unlike normal traffic?', f.e2, 8, part(u, .3, .44), C.amber);
    if (c) { const x = X(f.e1), z = Z(f.e2); p.line(x, Z(0), x, mix(Z(0), z, c), C.blue, 1.5, [4, 3]).line(X(0), z, mix(X(0), x, c), z, C.amber, 1.5, [4, 3]).a(c).sq(x, z, 8, col, C.paper).a(1); } gates(null, d > .3 ? f.inline : '');
  } else {
    const n = Math.floor(ez(u) * order.length), q = ez(u); for (let i = 0; i < n; i++) { const v = order[i], z = E.harmless[2][v]; p.a(z ? 1 : .55).sq(X(Math.min(7.9, E.harmless[0][v])), Z(E.harmless[1][v]), z ? 3 : 1.8, z ? C.ink : C.t5); } p.a(1); E.attack[0].forEach((v, i) => { if (i < q * 58) p.sq(X(v), Z(E.attack[1][i]), 3.6, C.attack, C.paper); });
    const A = L.inline, c = (o) => ['allow', 'alert', 'block'].map((z) => Math.round(o[z] * q)); p.text(`${num(Math.round(L.n * q))} flows judged`, 12, 26, { bold: 1, size: s ? 16 : 19, c: C.ink }).text('one after the other, each at once', 12, 48).sq(17, 74, 4, C.attack).text('Kaiji, an attack nobody has labelled', 30, 79).sq(17, 98, 3, C.t5).text(s ? 'harmless flows' : 'harmless flows (every fourteenth drawn)', 30, 103).sq(17, 122, 3.4, C.ink).text('false alarm', 30, 127); gates([c(A.benign), c(A.attack)]);
  }
};

// ---- top level: the whole window at once
const K = Y.lanes, AU = Y.audit, att = new Set(AU.attacks), med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const topl = (p, w, h, k, u, C) => {
  const s = p.small, l = 14, r = 14;
  if (k < 3) {
    const X = (v) => l + Math.log10(v) / Math.log10(Y.n) * (w - l - r), pos = k === 0 ? 0 : k === 1 ? part(u, .15, .85) : 1 + cl(u * 5.6, 0, 5), i = Math.min(5, Math.floor(pos)), e = ez(pos - i), y = h * .26, H = s ? 84 : 116, R0 = K[i].ranks, R1 = K[i + 1].ranks, now = R0.map((v, q) => 10 ** mix(Math.log10(v), Math.log10(R1[q]), e)), front = now.filter((v) => v <= 58.5).length, done = k === 2 ? Math.min(100, Math.round((pos - 1) * 20)) : 0;
    p.text(s ? 'All 20,058 flows, most suspicious first' : 'All 20,058 flows in one queue, the most suspicious first', l, 22, { bold: 1, c: C.ink, size: s ? 12.5 : 15 }); p.box(l, y, w - l - r, H, C.t1).box(l, y, X(58) - l, H, C.mark); now.forEach((v) => p.a(.85).line(X(v), y + 4, X(v), y + H - 4, C.attack, 2.4)); p.a(1);
    for (const v of [1, 10, 100, 1000, 10000]) p.line(X(v), y + H, X(v), y + H + 6, C.ink3).text(num(v), v === 1 ? X(v) : X(v), y + H + 22, { to: v === 1 ? 'left' : 'center', size: s ? 11.5 : 13 }); p.text('place in the queue', w - r, y + H + 42, { to: 'right', size: s ? 11.5 : 13 });
    p.text('first 58 places', l, y - 9, { size: s ? 11.5 : 13 }).text(`${front} of 58 attack flows are there`, w - r, y - 9, { to: 'right', bold: 1, c: C.attack, size: s ? 12.5 : 15 });
    if (k === 2) { p.text(s ? `${done} of 100 checks` : `${done} of 100 checks by a person`, l, y + H + 74, { bold: 1, c: C.ink }); const bw = (w - l - r) / 100; for (let q = 0; q < 100; q++) p.box(l + q * bw, y + H + 84, Math.max(1.2, bw - 1.5), 14, q < done ? C.mark : C.line2); if (pos >= 2) p.text(pos >= 4 ? '2 were attacks' : '1 was an attack', w - r, y + H + 74, { to: 'right', c: C.attack, bold: 1 }); } else p.text(k ? 'Order: what was not there before?' : 'Order: what looks like a known attack?', l, y + H + 74, { bold: 1, c: C.ink });
    return;
  }
  const F = 1200, X = (v) => l + v / F * (w - l - r), y = h * .27, H = s ? 78 : 112, D = AU.drawn, line = AU.line, q = k === 3 ? part(u, .05, .62) : 1, v = k === 3 ? part(u, .7, .92) : 1, see = k === 4 ? part(u, 0, .6) : 0, n = Math.round(q * D.length);
  p.text(k === 3 ? '200 flows are drawn blindly from the whole queue' : 'Every flow in front of the line raises an alarm', l, 22, { bold: 1, c: C.ink, size: s ? 12.5 : 15 }); p.box(l, y, w - l - r, H, C.t1);
  if (v) { p.a(v * .85).box(l, y, X(line) - l, H, C.ink).a(1).line(X(line), y - 24, X(line), y + H + 24, C.proof, 4).text('alarm line', X(line) + 9, y - 12, { c: C.proof, bold: 1 }); } p.a(k === 3 ? .5 : 1); AU.attacks.forEach((a) => { if (a < F && (k === 3 ? 0 : a / F < see * 1.05)) p.line(X(a + .5), y + 2, X(a + .5), y + H - 2, C.attack, Math.max(1.5, (w - 28) / F)); }); p.a(1);
  D.forEach((d, i) => { if ((i * 37) % D.length < n && d < F) p.sq(X(d), y + H + 12, 5, att.has(d) ? C.attack : C.mark, C.ink); });
  p.text('most suspicious', l, y + H + 42, { size: s ? 11.5 : 13 }).text(s ? 'place 1,200' : 'place 1,200 of 19,958 (the rest is not drawn)', w - r, y + H + 42, { to: 'right', size: s ? 11.5 : 13 });
  const y2 = y + H + (s ? 76 : 82); if (k === 3) p.text(`${n} of 200 drawn and checked`, l, y2, { bold: 1, c: C.ink }).text(v > .5 ? 'The second harmless one from the front is the line.' : 'Most of them lie far behind, outside the picture.', l, y2 + 22, { size: s ? 12 : 14 });
  else p.a(see).sq(l + 6, y2 - 5, 6, C.attack).text(s ? '55 of the 55 unchecked attack flows found' : '55 of the 55 attack flows that nobody had checked are found', l + 20, y2, { bold: 1, c: C.ink }).sq(l + 6, y2 + 19, 6, C.ink).text(s ? '333 false alarms; the limit is 200 on average' : '333 false alarms in this window; the limit is 200 on average over windows', l + 20, y2 + 24).a(1);
};
// ---- all three together: one round of a window
const ND = 600, KA = 58, mixd = [...Array(ND + KA).keys()].map((i) => ({ i, a: i < KA, o: ((i + 1) * 0.61803398875) % 1 })).sort((x, y) => x.o - y.o), falseN = Math.round(L.ten['cc25|Kaiji'].learned.result.false / 20000 * ND);
mixd.forEach((q, t) => { q.t = t; q.out = q.a ? (q.i < L.inline.attack.allow ? 0 : 1) : (E.harmless[2][q.i] ? 1 : 0); q.r = q.a ? q.i : q.i; q.hot = q.a || q.i < KA + falseN; });
const every = (p, w, h, k, u, C) => {
  const s = p.small, gap = 16, bh = (h - 2 * gap) / 3, Y0 = [0, bh + gap, 2 * (bh + gap)], n = mixd.length, col3 = [C.proof, C.mark, C.t3];
  const act = k === 0 ? [part(u, 0, .1) * .999, 1, 0] : k === 1 ? [1, 0, 0] : [0, part(u, .8, .95), 1];
  ['Top level: looks back', 'Middle level: decides now', 'Bottom level: keeps normal up to date'].forEach((t, i) => { p.box(0, Y0[i], w, bh, C.sheet).box(0, Y0[i], 7, bh, col3[i]); if (act[i]) p.a(act[i]).frame(1, Y0[i] + 1, w - 2, bh - 2, C.ink, 1.6).a(1); p.text(t, 18, Y0[i] + 21, { bold: 1, c: C.ink, size: s ? 13 : 15 }); });
  // middle
  const my = Y0[1], cy = my + bh * .58, gx = w * (s ? .36 : .44), ex = w - (s ? 118 : 190), A = L.inline, q = k ? 1 : u >= 1 ? 1 : cl(u / .92), rows = [0, 1, 2].map((i) => my + 34 + i * (bh - 40) / 3), rh = (bh - 40) / 3 - 5, N3 = ['ALLOW', 'ALERT', 'BLOCK'], K3 = ['allow', 'alert', 'block'], c3 = [C.proof, C.amber, C.attack];
  p.box(gx - 5, my + 32, 10, bh - 42, C.ink); if (!s) p.text('two questions', gx, my + 24, { to: 'center', size: 12.5 });
  N3.forEach((t, i) => { p.box(ex, rows[i], w - ex - 10, rh, C.card).box(ex, rows[i], 5, rh, c3[i]).text(t, ex + 11, rows[i] + rh / 2 + 5, { bold: 1, c: C.ink, size: s ? 11 : 13 }).text(num(Math.round((A.benign[K3[i]] + A.attack[K3[i]]) * q)), w - 16, rows[i] + rh / 2 + 5, { to: 'right', size: s ? 11.5 : 14, c: C.ink }); });
  // top
  const tw = w - 36, th = bh - 58, cell = Math.max(3, Math.floor(Math.sqrt(tw * th / n) * .97)), cols = Math.floor(tw / cell), ty = 32, slot = (j) => [18 + (j % cols) * cell, ty + Math.floor(j / cols) * cell];
  if (!k) {
    mixd.forEach((f) => { const t0 = f.t / n * .86, a = (u - t0) / .07, b = (u - t0 - .06) / .07; if (u >= 1 || b >= 1) { const [x, y] = slot(f.t); p.box(x, y, cell - 1, cell - 1, C.t5); return; } if (a < 0) return; const jy = cy + ((f.i * 37) % 41 - 20) / 41 * bh * .4; if (a < 1) { p.dot(mix(12, gx, a), jy, 2.6, C.t6 || C.t5); return; }
      const e = ez(b), oy = rows[f.out] + rh / 2, [x, y] = slot(f.t); p.dot(mix(gx, ex, e), mix(jy, oy, e), 2.6, c3[f.out]); p.a(.8).sq(mix(gx, x, e), mix(jy, y, e), 2, C.t5).a(1); });
    p.text(u >= 1 ? 'The window is full: 20,058 flows' : `The window fills: ${num(Math.round(Y.n * q))} flows`, 18, bh - 10, { size: s ? 12.5 : 14 });
  } else {
    const m = k === 1 ? part(u, .05, .55) : 1, line = k === 1 ? part(u, .6, .75) : 1, hot = KA + falseN;
    mixd.forEach((f) => { const [x0, y0] = slot(f.t), [x1, y1] = slot(f.r), c = !f.hot || line < .4 ? C.t5 : f.a ? (f.i < L.ten['cc25|Kaiji'].learned.result.taught ? C.mark : C.attack) : C.ink; p.box(mix(x0, x1, m), mix(y0, y1, m), cell - 1, cell - 1, c); });
    if (line) { const y = ty + Math.ceil(hot / cols) * cell; const x = 18 + (hot % cols) * cell - .5, yr = ty + Math.floor(hot / cols) * cell; p.a(line).path([[18 + cols * cell - 1, yr], [x, yr], [x, yr + cell], [18, yr + cell]].map(([a, b]) => [a, b - .5]), C.proof, 3).a(1); }
    p.text(line > .4 ? (s ? '55 attack flows found, 333 false alarms' : 'Alarm list: 55 attack flows that nobody had checked, 333 false alarms, 3 attacks met during the checks') : 'Sorted by what is new, with 300 checks by a person', 18, bh - 10, { size: s ? 12 : 13.5, bold: line > .4, c: C.ink });
  }
  // bottom
  const by = Y0[2], bx = 18, bw = w * (s ? .4 : .34), bb = by + bh - 34, mx = w * (s ? .5 : .56), mw = w - mx - 14, my2 = by + 32, mh = bh - 60, fall = k === 2 ? part(u, .05, .45) : 0, fresh = k === 2 ? part(u, .5, .75) : 0, up = k === 2 ? part(u, .8, 1) : 0, R0 = 40;
  for (let i = 0; i < R0; i++) { const x = bx + (i % 10) * (bw / 10), y = my2 + 6 + Math.floor(i / 10) * Math.min(15, mh / 4), isn = i < 14; if (isn && k === 2) { const v = ez((fall * 1.5 - i / 28)); const sx = ex + 30 + (i % 5) * 9, sy = rows[0] + rh; if (v > 0) p.sq(mix(sx, x + 4, v), mix(sy, y + 4, v), 4, C.mark, v < 1 ? C.paper : 0); } else p.sq(x + 4, y + 4, 4, C.t3); }
  p.text(s ? 'reviewed, harmless' : 'flows reviewed by a person: harmless', bx, by + bh - 10, { size: s ? 11.5 : 13 });
  const lx = lo[0], hx = hi[0], ly = lo[1], hy = hi[1]; for (let i = 0; i < 420; i++) { const c = M.centres[(i * 7) % M.centres.length], on = i / 420 < fresh; p.a(on ? 1 : k === 2 ? .5 : .7).ring(mx + 6 + (c[0] - lx) / (hx - lx) * (mw - 12), my2 + (c[1] - ly) / (hy - ly) * mh, on ? 2.4 : 2, on ? C.proof : C.t5, 1.1); } p.a(1).text(fresh > .5 ? (s ? 'fresh picture' : 'fresh picture of normal') : (s ? 'picture of normal' : 'picture of normal, in use'), mx + 6, by + bh - 10, { size: s ? 11.5 : 13, bold: fresh > .5, c: fresh > .5 ? C.proof : C.ink2 });
  const ay = my + bh - 8, ax = s ? w - 22 : mx + 10, g0 = by + 26; if (up || k < 2) { const c = up ? C.proof : C.ink3; p.a(up || .5).path([[ax, g0], [ax, by - gap / 2], [gx, by - gap / 2], [gx, mix(by - gap / 2, ay, up || 1)]], c, up ? 3 : 1.5).path([[gx - 5, ay + 7], [gx, ay], [gx + 5, ay + 7]], c, up ? 3 : 1.5).a(1); }
};
const H = { bottom: { draw: bottom, ms: [3200, 3000, 6500, 5500, 7000], tall: (w) => (w < 560 ? 340 : 400) }, middle: { draw: middle, ms: [5200, 5200, 5200, 6000], tall: (w) => (w < 560 ? 520 : 440) }, top: { draw: topl, ms: [1200, 3000, 9000, 6000, 3000], tall: (w) => (w < 560 ? 320 : 360) }, all: { draw: every, ms: [15000, 6500, 7500], tall: (w) => (w < 560 ? 520 : 520) } };
const SIMS = $$('.sim').map((b) => new Sim(b, H[b.dataset.sim]));
$('#without').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('#without button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $$('[data-out]').forEach((x) => { x.hidden = x.dataset.out !== b.dataset.k; }); $$('#stack g[data-l]').forEach((x) => x.classList.toggle('gone', x.dataset.l === b.dataset.k)); });

// ---- presentation: one simulation at a time over the whole screen; arrow keys, space or a presenter remote move on
let at = -1, back; const pb = $('#present'); pb.hidden = false;
const show = (i, k) => { SIMS.forEach((m) => { m.box.classList.remove('stage'); m.box.removeAttribute('role'); $('.stagehead', m.box).hidden = true; m.stop(); }); at = i; const m = SIMS[i]; m.box.classList.add('stage'); m.box.setAttribute('role', 'dialog'); m.box.setAttribute('aria-label', 'Presentation'); m.touched = true; const h = $('.stagehead', m.box); h.hidden = false; m.moved = () => { $('b', h).textContent = ['Bottom level', 'Middle level', 'Top level', 'All three together'][i]; $('span', h).textContent = `${SIMS.slice(0, i).reduce((a, x) => a + x.li.length, 0) + m.k + 1} of ${SIMS.reduce((a, x) => a + x.li.length, 0)}`; if (at === i) { $('.simnext', m.box).disabled = i === SIMS.length - 1 && m.k === m.li.length - 1; $('.simback', m.box).disabled = !i && !m.k; } }; requestAnimationFrame(() => { m.size(m.c.parentElement.clientWidth); m.go(k, true, false); $('.simplay', m.box).focus({ preventScroll: true }); }); };
const end = () => { if (at < 0) return; const m = SIMS[at]; at = -1; m.box.classList.remove('stage'); m.box.removeAttribute('role'); m.box.removeAttribute('aria-label'); $('.stagehead', m.box).hidden = true; document.body.classList.remove('staging'); SIMS.forEach((x) => { x.moved = null; }); m.size(m.c.parentElement.clientWidth); m.go(m.k, false, false); if (document.fullscreenElement) document.exitFullscreen(); scrollTo(0, back); pb.focus({ preventScroll: true }); };
const move = (d) => { const m = SIMS[at]; if (d > 0 ? m.k < m.li.length - 1 : m.k > 0) m.go(m.k + d, true, false); else if (SIMS[at + d]) show(at + d, d > 0 ? 0 : SIMS[at + d].li.length - 1); };
pb.addEventListener('click', () => { back = scrollY; document.body.classList.add('staging'); document.documentElement.requestFullscreen?.().catch(() => {}); show(0, 0); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) end(); });
document.addEventListener('click', (e) => { if (at < 0) return; const b = e.target.closest('.stage .stageend,.stage .simnext,.stage .simback'); if (!b) return; e.stopPropagation(); e.preventDefault(); if (b.matches('.stageend')) end(); else move(b.matches('.simnext') ? 1 : -1); }, true);
document.addEventListener('keydown', (e) => { if (at < 0) return; const f = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (f) { e.preventDefault(); move(f); } else if (e.key === 'Escape') end(); else if (e.key === 'Tab') { const L2 = $$('.simctl .btn:not(:disabled),.stageend', SIMS[at].box), i = L2.indexOf(document.activeElement); e.preventDefault(); L2[(i + (e.shiftKey ? -1 : 1) + L2.length) % L2.length].focus(); } });
