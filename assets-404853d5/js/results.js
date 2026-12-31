import { $, $$, load, dumbbell, lines, bars, key, numbers, table, csv, flat, pct } from './common.js';
const [C, T] = await Promise.all([load('data-404853d5/charts.json').then((r) => r.json()), load('data-404853d5/tables.json').then((r) => r.json())]), tab = Object.fromEntries(T.map((t) => [t.id, t])), W = () => Math.max(340, Math.min(1090, $('#c-unseen').clientWidth)), small = () => W() < 620;
const press = (box, b) => $$('button', box).forEach((x) => x.setAttribute('aria-pressed', x === b)), rows = (id) => tab[id].rows.map((r) => r.c.map((c) => c[0])), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length, f3 = (v) => v.toFixed(3);
$('#regf').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; press($('#regf'), b); $$('#reg li').forEach((l) => { l.hidden = l.style.display = b.dataset.f && l.dataset.r !== b.dataset.f ? 'none' : ''; }); });

let set = 'recent', bud = '1', adv = 'd';
const TXT = { recent: ['Three operational networks: an internet provider in 2026 and the Czech academic backbone in 2025 and 2022. Average over five seeds and five classifiers. The first version of the rule, the one that was tested as planned.', 'name'], exercise: ['Two live-fire exercises of 2023 and 2024. An attack is a pair of network segment and service that the classifier has not seen. Average over three seeds and two classifiers. Guarded rule, as planned.', 'name'], isp: ["Customers of a Spanish internet provider, August 2016 (UGR'16). The same attacks were run on several days. Three seeds, two classifiers. Hardened rule, as planned.", 'name'] };
function unseen() {
  const d = [...C[set]].sort((a, b) => (b['v' + bud] - b['s' + bud]) - (a['v' + bud] - a['s' + bud])), a = 's' + bud, b = 'v' + bud;
  $('#c-unseen').innerHTML = key([['them', 'o', 'Classifier'], ['us', 'd', 'ShieldNet']]) + dumbbell(d.map((r) => ({ ...r, name: set === 'recent' ? r.name : set === 'exercise' ? `${r.name} (${r.group.slice(-2)})` : r.name })), { w: W(), left: small() ? 150 : set === 'exercise' ? 260 : 210, a, b, label: `Detection of ${d.length} attacks` });
  $('#t-unseen').innerHTML = `<b>Average of ${d.length} attacks: classifier ${pct(avg(d.map((r) => r[a])))}, ShieldNet ${pct(avg(d.map((r) => r[b])))}.</b> ${d.filter((r) => r[b] > r[a]).length} better, ${d.filter((r) => r[b] < r[a]).length} worse. ${TXT[set][0]}`;
  $('#n-unseen').innerHTML = numbers(['Attack', 'Recording', 'Classifier', 'ShieldNet', 'Difference'], d.map((r) => [r.name, r.group, f3(r[a]), f3(r[b]), (r[b] - r[a] >= 0 ? '+' : '−') + Math.abs(r[b] - r[a]).toFixed(3)]), 'Detection of every attack');
}
$('#setf').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { press($('#setf'), b); set = b.dataset.s; unseen(); } });
$('#budf').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { press($('#budf'), b); bud = b.dataset.b; unseen(); } });

const day = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
function days() {
  const S = C.days.series, st = [['amber', 't'], ['bad', 's'], ['them', 'o'], ['us', 'd']], every = small() ? 13 : 7;
  $('#c-days').innerHTML = key(S.map((s, i) => [...st[i], s.name])) + lines(C.days.date.map(day), S.map((s, i) => ({ name: s.name, v: s.false, c: st[i][0], m: st[i][1] })), { w: W(), h: 360, log: true, min: 0.1, max: 100, ticks: [0.1, 1, 10, 100], fmt: (v) => v + '%', xt: (x, i) => (i % every === 0 ? x : null), ref: { v: 1, t: 'limit 1%' }, label: 'False alarms per 100 flows on 28 days for four methods' });
  $('#n-days').innerHTML = numbers(['Method', 'False alarms, average', 'Highest day', 'Attacks found'], S.map((s) => [s.name, avg(s.false).toFixed(2) + '%', Math.max(...s.false).toFixed(2) + '%', f3(avg(s.found))]), 'False alarms by method');
}
function cert() {
  const w = W(), h = 330, L = 52, R = 16, T0 = 14, B = 46, X = (v) => L + Math.min(v, 3.5) / 3.5 * (w - L - R), Y = (p) => T0 + (1 - p) * (h - T0 - B); let s = '';
  for (const p of [0, .25, .5, .75, 1]) s += `<line x1="${L}" x2="${w - R}" y1="${Y(p)}" y2="${Y(p)}" stroke="var(--line2)"/><text x="${L - 9}" y="${Y(p) + 4.5}" text-anchor="end">${p * 100}%</text>`;
  for (const v of [0, 1, 2, 3]) s += `<text x="${X(v)}" y="${h - 24}" text-anchor="middle">${v}</text>`; s += `<text x="${(L + w - R) / 2}" y="${h - 4}" text-anchor="middle">False alarms per 100 flows in a window</text>`;
  s += `<line x1="${X(1)}" x2="${X(1)}" y1="${T0}" y2="${h - B}" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="6 5"/><text class="strong" x="${X(1) + 8}" y="${h - B - 10}">limit</text>`;
  for (const [k, c, sw] of [['mean', 'var(--ink3)', 2], ['window', 'var(--proof)', 3]]) s += `<polyline fill="none" stroke="${c}" stroke-width="${sw}" points="${C.cert[k].map((v, i) => `${X(v).toFixed(1)},${Y(i / 200).toFixed(1)}`).join(' ')}"/>`;
  $('#c-cert').innerHTML = key([['them', 'b', 'Limit on average'], ['us', 'b', 'Limit for every window']]) + `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Distribution of false alarms per window for both certificates: 38.2 percent of windows above the limit with the first, 6.1 percent with the second">${s}</svg>`;
}
function attacker() {
  const R = rows('v9_attacker'), n = (x) => +x, det = adv === 'd', K = det ? [{ k: 'a', name: 'Classifier', c: 'them', fill: 'var(--line)', stroke: 1 }, { k: 'b', name: 'ShieldNet, base rule', c: 'blue' }, { k: 'c', name: 'ShieldNet, hardened rule', c: 'us' }] : [{ k: 'a', name: 'AdaDetect, line from older flows', c: 'amber' }, { k: 'b', name: 'ShieldNet, base rule', c: 'blue' }, { k: 'c', name: 'ShieldNet, hardened rule', c: 'us' }], D = R.map((r) => (det ? { name: r[0], a: n(r[5]), b: n(r[6]), c: n(r[7]) } : { name: r[0], a: n(r[1]), b: n(r[3]), c: n(r[4]) }));
  $('#c-adv').innerHTML = key(K.map((k) => [k.c, k.stroke ? 'h' : 'b', k.name])) + bars(D, { w: W(), left: small() ? 172 : 240, keys: K, max: det ? 1 : 12, tick: det ? [0, .25, .5, .75, 1] : [0, 2, 4, 6, 8, 10, 12], tf: det ? (v) => v * 100 + '%' : (v) => v + '%', fmt: det ? f3 : (v) => v.toFixed(2), ref: det ? undefined : 1, label: 'Twelve conditions, three methods' });
  $('#n-adv').innerHTML = '<details><summary>Show the numbers</summary>' + table(tab.v9_attacker) + '</details>';
}
$('#advf').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { press($('#advf'), b); adv = b.dataset.v; attacker(); } });
function rest() {
  const h = Math.min(760, $('#c-eff').clientWidth || 560);
  $('#c-eff').innerHTML = key([['us', 'd', '1 in 100 allowed'], ['blue', 'o', '1 in 1,000 allowed']]) + lines(C.effort.checks.map(String), [{ name: '1% budget', v: C.effort.d1, c: 'us', m: 'd' }, { name: '0.1% budget', v: C.effort.d01, c: 'blue', m: 'o' }], { w: h, h: 300, ticks: [0, .25, .5, .75, 1], fmt: (v) => v * 100 + '%', label: 'Detection for 0, 20, 50, 100 and 200 chosen checks' });
  const M = rows('v10_tfm').find((r) => r[0] === 'Mean').slice(1).map(Number), nm = ['XGBoost', 'LightGBM', 'TabPFN v2 (foundation model)', 'TabICL v2 (foundation model)'], K = [{ k: 'a', name: 'Alone', c: 'them', fill: 'var(--line)', stroke: 1 }, { k: 'b', name: 'In ShieldNet', c: 'us' }], bw = Math.min(W(), 820);
  $('#c-tfm').innerHTML = key([['them', 'h', 'Alone, with random checks'], ['us', 'b', 'In ShieldNet']]) + bars(nm.map((n, i) => ({ name: small() ? n.split(' ')[0] : n, a: M[i], b: M[i + 4] })), { w: bw, left: small() ? 90 : 230, keys: K, bh: 17, fmt: f3, label: 'Four models alone and inside ShieldNet' }); $('#n-tfm').innerHTML = '<details><summary>Show the numbers for every attack</summary>' + table(tab.v10_tfm) + '</details>';
  const U = rows('v12_ugr'), a = U.find((r) => /^Mean/.test(r[0])), k = U.find((r) => /^Family known/.test(r[0])), K2 = [{ k: 'a', name: 'Classifier', c: 'them', fill: 'var(--line)', stroke: 1 }, { k: 'b', name: 'Hardened rule', c: 'us' }, { k: 'c', name: 'Guarded rule', c: 'blue' }], g = (r, n) => ({ name: n, a: +r[2], b: +r[4], c: +r[5] });
  $('#c-known').innerHTML = key([['them', 'h', 'Classifier'], ['us', 'b', 'Hardened rule (default)'], ['blue', 'b', 'Guarded rule']]) + bars([g(a, small() ? 'New attack' : 'Attack is new to it'), g(k, small() ? 'Known attack' : 'Attack is known to it')], { w: bw, left: small() ? 100 : 170, keys: K2, bh: 20, fmt: f3, label: 'New and known attacks' }); $('#n-known').innerHTML = '<details><summary>Show the numbers</summary>' + table(tab.v12_ugr) + '</details>';
  const A = rows('v8_ablation'), N = small() ? { ShieldNet: 'All parts', 'novelty score only': 'No classifier', 'supervised score only': 'No novelty score', 'random instead of targeted checks': 'Random checks only', 'most uncertain flows': 'Unsure flows checked' } : { ShieldNet: 'All parts', 'novelty score only': 'Without the classifier', 'supervised score only': 'Without the novelty score', 'random instead of targeted checks': 'Checks at random instead of chosen', 'most uncertain flows': 'Checks where the model is unsure' };
  $('#c-abl').innerHTML = bars(A.filter((r) => N[r[0]]).map((r) => ({ name: N[r[0]], b: (+r[1] + +r[2] + +r[3]) / 3 })), { w: bw, left: small() ? 170 : 270, keys: [{ k: 'b', name: 'Detection', c: 'us' }], bh: 22, fmt: f3, label: 'Detection without single parts' }); $('#n-abl').innerHTML = '<details><summary>Show the numbers, also with wrong answers</summary>' + table(tab.v8_ablation) + '</details>';
}
const all = () => { unseen(); days(); cert(); attacker(); rest(); }; all(); let lw = innerWidth, to; addEventListener('resize', () => { if (innerWidth === lw) return; lw = innerWidth; clearTimeout(to); to = setTimeout(all, 150); });

const groups = [...new Set(T.map((t) => t.group))]; $('#pick').innerHTML = groups.map((g) => `<optgroup label="${g}">${T.filter((t) => t.group === g).map((t) => `<option value="${t.id}">${t.caption.split(/[.:;] |\.$/)[0]}</option>`).join('')}</optgroup>`).join('');
const pick = () => { $('#tbl').innerHTML = table(tab[$('#pick').value]); }; $('#pick').addEventListener('change', pick); pick();
$('#tcsv').addEventListener('click', () => { const t = tab[$('#pick').value]; csv([[t.caption], ...flat(t)], `shieldnet_${t.id}.csv`); });
