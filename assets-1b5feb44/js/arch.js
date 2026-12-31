// The two views of the architecture: Figure 1 of the paper with a description of every block, and the same figure lifted into three levels.
import { $, $$, load, calm } from './common.js';
const fig = $('#fig1'), arts = $$('.blk'), ids = arts.map((a) => a.id.slice(6)); let at = 0;
const DATA = load('data-1b5feb44/blocks.json').then((r) => r.json());
const ends = (a) => a.split('-');
function choose(id, move) {
  at = Math.max(0, ids.indexOf(id)); id = ids[at]; arts.forEach((a, i) => a.classList.toggle('on', i === at));
  $$('.f-block', fig).forEach((g) => { const on = g.dataset.b === id; g.classList.toggle('on', on); g.setAttribute('aria-pressed', on); });
  $$('.f-arrow', fig).forEach((g) => { const [a, b] = ends(g.dataset.a), G = { branches: ['A', 'B'], evidence: ['l1', 'l2'], joint: ['fusion'] }, m = (x) => x === id || (G[x] || []).includes(id); g.classList.toggle('hot', m(a) || m(b)); });
  $('#bpos').textContent = `Block ${at + 1} of ${ids.length}`; if (move && $('#blocks').getBoundingClientRect().top > innerHeight - 260) $('#blocks').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
}
fig.addEventListener('click', (e) => { const g = e.target.closest('.f-block'); if (g) choose(g.dataset.b, true); });
fig.addEventListener('keydown', (e) => { const g = e.target.closest('.f-block'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(g.dataset.b, true); } });
$('#bprev').onclick = () => choose(ids[(at + ids.length - 1) % ids.length]); $('#bnext').onclick = () => choose(ids[(at + 1) % ids.length]); choose('flow');

// ---- the three levels. The 3D library is loaded only when this part of the page comes near.
const host = $('#stage3'), cv = $('#space'), card = $('#card3'), bar = $('#bar3'); let m, D, run = null, seen = false, started = false, size = [0, 0], last = 0, clock = 0, frame = 0;
const YAW = -.3, TILT = .84, home = () => (m.flat ? m.fit(0, Math.PI / 2 - .0005) : m.fit(YAW, TILT));
const phone = () => host.clientWidth < 760;
const label = (id) => { const b = D.blocks[id]; card.hidden = false; card.innerHTML = `<h3><i style="background:${{ ink: '#8ea5bf', a: '#2f86d1', b: '#e58a1f', c: '#2fae78' }[b.col]}"></i>${b.html}</h3><p class="lv">${D.levels[b.level]}${run ? `<span>${run.i + 1} of ${D.tour.length}</span>` : ''}</p><p class="does">${b.does}</p><dl><dt>In</dt><dd>${b.goes}</dd><dt>Out</dt><dd>${b.out}</dd></dl><p class="more"><a href="#block-${id}" data-b="${id}">Everything about this block</a></p>`; };
const buttons = () => { $('#tour').textContent = !run ? 'Follow one flow' : run.on ? 'Pause' : 'Go on'; $('#tprev').hidden = $('#tnext').hidden = !run; };
const near = (id) => { const b = m.near(id, m.flat ? 0 : -.15, m.flat ? 1.5702 : .95, phone() ? 3.1 : 6.9); if (!phone() && host.clientWidth > 1000) b.x += .95 * Math.cos(b.yaw); return b; };
function stop(whole) { run = null; m.travel([], 2); m.rest(null); buttons(); if (whole) { m.mark(null); card.hidden = true; m.turn(0, 0); turn = [0, 0]; m.go(home(), 1.3); } }
function visit(i) { run.i = i; run.t = clock; run.phase = 'go'; const s = D.tour[i]; m.turn(0, 0); turn = [0, 0]; m.rest(null); m.mark(s.id, [...s.by, ...s.by.some((x) => x.startsWith('fusion-')) ? ['fusion-joint'] : []]); m.go(near(s.id), 1.15); label(s.id); buttons(); }
function tour(t) { if (!run) return; const s = D.tour[run.i], k = (t - run.t) / 1.25; if (run.phase === 'go') { if (s.by.length && k < 1) m.travel(s.by, k); else { m.travel([], 2); m.rest(s.id); m.mark(s.id, [...s.by, ...s.out]); run.phase = 'stay'; } } if (run.on && t - run.t > 6.2) { if (run.i + 1 < D.tour.length) visit(run.i + 1); else stop(true); } }
let turn = [0, 0], hold = null;
function loop(ms) { frame = 0; if (!seen || document.hidden || !m) { last = 0; return; } const dt = last ? Math.min(.1, (ms - last) / 1000) : 0; last = ms; clock += dt; const w = host.clientWidth, h = host.clientHeight; if (w !== size[0] || h !== size[1]) { size = [w, h]; m.size(w, h); if (!run && !card.dataset.id) m.go(home(), 0.01); } tour(clock); m.draw(clock, { traffic: calm ? 0 : 1, speed: run ? .5 : 1 }); wake(); }
const wake = () => { if (!frame) frame = requestAnimationFrame(loop); };
async function open() {
  if (started) return; started = true;
  try {
    const [{ model }, d] = await Promise.all([import('./model.js'), DATA]); D = d; m = model(cv, fig, D); m.flat = false; size = [host.clientWidth, host.clientHeight]; m.size(...size); $('#poster').hidden = true; bar.hidden = false; host.classList.add('live');
    if (calm) m.go(home(), 0.001); else { m.setLift(0); m.go({ ...m.fit(0, Math.PI / 2 - .0005), lift: 0 }, 0.001); m.draw(0); setTimeout(() => { if (!run) { m.setLift(1); const q = home(); m.setLift(0); m.go({ ...q, lift: 1 }, 2.6); } }, 900); }
    wake();
  } catch (e) { cv.hidden = true; console.warn('The three-level view is not available here:', e.message); }
}
new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) { open(); last = 0; wake(); } }, { rootMargin: '120px' }).observe(host); document.addEventListener('visibilitychange', () => { last = 0; wake(); });
const sight = () => { const b = host.getBoundingClientRect(); if (b.top < 90 || b.bottom + 70 > innerHeight) host.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); };
$('#tour').onclick = () => { if (!run) { sight(); if (m.flat) form(1); run = { i: 0, on: true }; visit(0); } else { run.on = !run.on; if (run.on) run.t = clock - 4.7; buttons(); } };
$('#tprev').onclick = () => { run.on = false; visit(Math.max(0, run.i - 1)); }; $('#tnext').onclick = () => { run.on = false; if (run.i + 1 < D.tour.length) visit(run.i + 1); else stop(true); };
$('#whole').onclick = () => { delete card.dataset.id; stop(true); };
function form(v) { m.flat = !v; $$('#form3 button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === +v)); const l = m.lift; m.setLift(+v); const q = home(); m.setLift(l); stop(false); m.mark(null); card.hidden = true; delete card.dataset.id; turn = [0, 0]; m.turn(0, 0); m.go({ ...q, lift: +v }, 1.8); }
$('#form3').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) form(+b.dataset.v); });
cv.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, y: e.clientY, t: [...turn], far: 0 }; });
addEventListener('pointermove', (e) => { if (!hold || !m) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; hold.far = Math.max(hold.far, Math.hypot(dx, dy)); if (hold.far > 5) { turn = [Math.max(-1.1, Math.min(1.1, hold.t[0] - dx * .005)), m.flat ? 0 : Math.max(-.5, Math.min(.7, hold.t[1] + (e.pointerType === 'mouse' ? dy * .004 : 0)))]; if (!m.flat) m.turn(...turn); } });
addEventListener('pointerup', (e) => { const h = hold; hold = null; if (!h || h.far > 5 || !m || e.target !== cv) return; const id = where(e); if (id) { run = null; m.travel([], 2); m.rest(null); card.dataset.id = id; m.mark(id, Object.keys(m.arrows).filter((a) => ends(a).includes(id))); m.turn(0, 0); turn = [0, 0]; m.go(near(id), 1.1); label(id); buttons(); } });
addEventListener('pointercancel', () => { hold = null; });
const where = (e) => { const b = cv.getBoundingClientRect(); return m.pick((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); };
cv.addEventListener('pointermove', (e) => { if (m && !hold && e.pointerType === 'mouse') cv.style.cursor = where(e) ? 'pointer' : 'grab'; });
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-b]'); if (!a) return; e.preventDefault(); choose(a.dataset.b); $('#block-' + a.dataset.b).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); });
