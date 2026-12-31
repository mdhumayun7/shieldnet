import { $, $$, Field, legend, load, calm, openHero, raise } from './common.js';
import { swarm, strips, auditGame, wide, redraw } from './pictures.js';
const H = await openHero(), paint = (f) => Uint8Array.from(H.flag, f), A = 1, SUP = 2, TAUGHT = 4, CHECKED = 8, ALARM = 16;
const S = [
  { layout: 'arrival', code: paint(() => 0), key: ['quiet'], ms: 4200 },
  { layout: 'arrival', code: paint((x) => (x & SUP ? 1 : 0)), key: ['quiet', 'alarm'], dim: .55, ms: 5200 },
  { layout: 'ranked', code: paint((x) => (x & TAUGHT ? (x & A ? 6 : 2) : 0)), key: ['quiet', 'check', 'checkhit'], dim: .3, ms: 6800 },
  { layout: 'ranked', code: paint((x) => (x & CHECKED ? (x & A ? 6 : 2) : x & ALARM ? 1 : 0)), key: ['quiet', 'check', 'checkhit', 'alarm'], dim: .5, ms: 6000 },
  { layout: 'ranked', code: paint((x) => (x & CHECKED ? (x & A ? 6 : 2) : x & ALARM ? (x & A ? 3 : 4) : x & A ? 5 : 7)), key: ['check', 'checkhit', 'hit', 'false'], ms: 0 },
];
const field = new Field($('#field'), H.n, H.place, { tint: H.tint, tall: (w) => (w < 600 ? .95 * w : Math.max(290, Math.min(innerHeight * .4, .3 * w))) }); field.rank = H.rank; raise(field);
const B = $$('.beat'), play = $('#play'), I = { pause: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 2h3.6v12H3zM9.4 2H13v12H9.4z" fill="currentColor"/></svg>', play: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3.5 1.8l10 6.2-10 6.2z" fill="currentColor"/></svg>', again: '<svg width="17" height="17" viewBox="0 0 17 17"><path d="M3 8.5a5.5 5.5 0 1 0 1.7-4M4.9 1v3.7h3.7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>' };
let at = 0, playing = false, t0 = 0, passed = 0, frame;
const face = () => { const k = playing ? 'pause' : at === 4 ? 'again' : 'play'; play.innerHTML = I[k]; play.setAttribute('aria-label', { pause: 'Pause', play: 'Play', again: 'Play again' }[k]); };
const go = (k, tell = true) => { at = k; const s = S[k]; field.show({ layout: s.layout, code: s.code, dim: s.dim || 0, time: 1700 }); legend($('#legend'), s.key); if (tell) $('#told').innerHTML = $('#b' + k).innerHTML; B.forEach((b, i) => { b.setAttribute('aria-pressed', i === k); b.classList.toggle('past', i < k); $('b', b).style.width = i === k ? '100%' : ''; }); };
const tick = (t) => { if (!playing) return; const s = S[at], u = Math.min(1, (t - t0) / s.ms); $('b', B[at]).style.width = 100 * u + '%'; if (u >= 1) { go(at + 1); t0 = t; if (at === 4) { stop(); return; } $('b', B[at]).style.width = 0; } frame = requestAnimationFrame(tick); };
const stop = () => { if (playing) passed = performance.now() - t0; playing = false; cancelAnimationFrame(frame); face(); };
const run = () => { if (at === 4) { go(0); passed = 0; field.arrive(1400); } playing = true; t0 = performance.now() - passed; passed = 0; face(); frame = requestAnimationFrame(tick); };
B.forEach((b) => b.addEventListener('click', () => { stop(); passed = 0; go(+b.dataset.s); face(); }));
play.addEventListener('click', () => (playing ? stop() : run()));
go(0, false); face(); if (!calm) { field.arrive(1800); run(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { stop(); addEventListener('visibilitychange', () => run(), { once: true }); } });

const [C, Y] = await Promise.all([load('data-f838058b/charts.json').then((r) => r.json()), load('data-f838058b/story.json').then((r) => r.json())]);
let set = 'exercise'; const LAB = { exercise: '58 attacks in two live exercises', isp: '42 attack days at a Spanish provider', recent: '11 attacks on three networks' };
const dots = () => { $('#swarm').innerHTML = swarm(C[set], { w: wide($('#swarm'), 820), label: `${LAB[set]}: detection by the classifier and by ShieldNet` }); };
$('#sets').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; set = b.dataset.k; $$('#sets button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $$('[data-for]').forEach((x) => { x.hidden = x.dataset.for !== set; }); dots(); });
redraw(dots); redraw(() => { $('#lanes').innerHTML = strips(Y.lanes.map((l) => ({ ...l, name: l.name[0].toUpperCase() + l.name.slice(1) })), Y.n, { w: wide($('#lanes'), 760), tall: innerWidth >= 1000 ? 52 : 34, label: 'Places of the 58 Kaiji flows in the ranking by the classifier, by novelty and after 20 to 100 checks' }); });
auditGame($('#game'), Y.audit);
$('.chap').addEventListener('click', (e) => { const b = e.target.closest('button'), v = $('#movie'); if (!b) return; const go = () => { v.currentTime = +b.dataset.t; v.play(); }; if (v.readyState) go(); else { v.addEventListener('loadedmetadata', go, { once: true }); v.preload = 'metadata'; v.load(); } v.scrollIntoView({ block: 'nearest' }); });
