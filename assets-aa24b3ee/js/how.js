import { $, $$, Field, load, calm, openHero } from './common.js';
import { strips, auditGame, evidence, normalMap, packets, wide, redraw } from './pictures.js';
const L = $$('.stage'), box = $('#stages'), rail = $('#rail'), title = (s) => $('h3', s).textContent;
const G = [['Before', 1, 5], ['At once', 6, 8], ['When the window closes', 9, 15]];
rail.innerHTML = G.map(([t, a, b]) => `<h3>${t}</h3><ol>${L.slice(a - 1, b).map((s) => `<li><button type="button" data-i="${+s.dataset.no - 1}"><b>${s.dataset.no}</b><span>${title(s)}</span></button></li>`).join('')}</ol>`).join('');
let at = 0, all = false;
const [Y, T, H] = await Promise.all([load('data-aa24b3ee/story.json').then((r) => r.json()), load('data-aa24b3ee/trace.json').then((r) => r.json()), openHero()]);
const cap = (l) => ({ ...l, name: l.name[0].toUpperCase() + l.name.slice(1) }), drawn = new Set(), code = (f) => Uint8Array.from(H.flag, f);
const cells = (e, c, dim) => { const v = document.createElement('canvas'); e.className = 'fieldbox'; e.append(v); const f = new Field(v, H.n, H.place, { tint: H.tint, tall: (w) => (w < 600 ? w : .42 * w) }); f.rank = H.rank; f.show({ layout: 'arrival', code: c, dim }); setTimeout(() => f.show({ layout: 'ranked', code: c, dim, time: 1500 }), 250); };
const DRAW = {
  packets: (e) => redraw(() => { e.innerHTML = packets(T.flows, { w: wide(e, 860) }); }),
  map: (e) => redraw(() => { e.innerHTML = normalMap(Y.map, { w: wide(e, 800) }); }),
  lane0: (e) => redraw(() => { e.innerHTML = strips(Y.lanes.slice(0, 1).map(cap), Y.n, { w: wide(e, 860), tall: 46, label: 'Places of the 58 Kaiji flows in the ranking by the classifier' }); }),
  lane1: (e) => redraw(() => { e.innerHTML = strips(Y.lanes.slice(0, 2).map(cap), Y.n, { w: wide(e, 860), tall: 46, label: 'Places of the 58 Kaiji flows by the classifier and by novelty' }); }),
  lanes: (e) => redraw(() => { e.innerHTML = strips(Y.lanes.map(cap), Y.n, { w: wide(e, 860), tall: 38, label: 'Places of the 58 Kaiji flows after every round of checks' }); }),
  evidence: (e) => redraw(() => { e.innerHTML = evidence({ harmless: [Y.evidence.harmless[0], Y.evidence.harmless[1], Y.evidence.harmless[2].map(() => 0)], attack: [Y.evidence.attack[0], Y.evidence.attack[1], Y.evidence.attack[2].map(() => 1)] }, { w: wide(e, 720) }); }),
  evidence2: (e) => redraw(() => { e.innerHTML = evidence(Y.evidence, { w: wide(e, 720) }); }),
  field: (e) => cells(e, code((x) => (x & 4 ? (x & 1 ? 6 : 2) : 0)), .3),
  truth: (e) => cells(e, code((x) => (x & 8 ? (x & 1 ? 6 : 2) : x & 16 ? (x & 1 ? 3 : 4) : x & 1 ? 5 : 7)), 0),
  game: (e) => auditGame(e, Y.audit),
};
const pictures = (s) => $$('[data-pic]', s).forEach((e) => { if (drawn.has(e)) return; drawn.add(e); DRAW[e.dataset.pic](e); });
const show = (i, move = true, push = true) => {
  at = Math.max(0, Math.min(L.length - 1, i)); const s = L[at]; L.forEach((x) => x.classList.toggle('on', x === s)); $$('button', rail).forEach((b) => { if (+b.dataset.i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); $$('.map a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + s.id));
  const p = $('#prev'), n = $('#nextstep'); p.hidden = at === 0; if (at) p.textContent = `Back: ${title(L[at - 1])}`; n.textContent = at < L.length - 1 ? `Next: ${title(L[at + 1])}` : 'Run these steps yourself'; p.style.visibility = at ? '' : 'hidden'; p.hidden = false; pictures(s);
  if (push) history.replaceState(null, '', '#' + s.id); if (move) { (all ? s : $('#steps')).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); s.focus({ preventScroll: true }); }
};
const view = (v) => { all = v === 'all'; box.classList.toggle('one', !all); $('#turn').hidden = all; $$('#view button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); if (all) L.forEach(pictures); };
rail.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
$('#view').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { view(b.dataset.v); show(at, all, false); } });
$('#prev').addEventListener('click', () => show(at - 1)); $('#nextstep').addEventListener('click', () => { if (at === L.length - 1) location.href = 'demo.html?attack=Kaiji&run=1'; else show(at + 1); });
addEventListener('keydown', (e) => { if (all || e.altKey || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.closest('.scroll')) return; if (e.key === 'ArrowRight' && at < L.length - 1) show(at + 1); if (e.key === 'ArrowLeft' && at) show(at - 1); });
const hash = () => { const i = L.findIndex((s) => '#' + s.id === location.hash); if (i >= 0) show(i, true, false); return i >= 0; };
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const i = L.findIndex((s) => '#' + s.id === a.getAttribute('href')); if (i >= 0) { e.preventDefault(); show(i); } });
addEventListener('hashchange', hash); view('one'); if (!hash()) show(0, false, false);
