import { $, $$, Field, legend, load, calm } from './common.js';
const buf = await load('data/hero.bin').then((r) => r.arrayBuffer()), n = buf.byteLength / 5, place = new Uint16Array(buf.slice(0, 2 * n)), rank = new Uint16Array(buf.slice(2 * n, 4 * n)), flag = new Uint8Array(buf, 4 * n);
const paint = (f) => Uint8Array.from(flag, f), A = 1, SUP = 2, TAUGHT = 4, CHECKED = 8, ALARM = 16;
const S = [
  { layout: 'arrival', code: paint(() => 0), key: ['quiet'] },
  { layout: 'arrival', code: paint((x) => (x & SUP ? 1 : 0)), key: ['quiet', 'alarm'] },
  { layout: 'ranked', code: paint((x) => (x & TAUGHT ? (x & A ? 6 : 2) : 0)), key: ['quiet', 'check', 'checkhit'] },
  { layout: 'ranked', code: paint((x) => (x & CHECKED ? (x & A ? 6 : 2) : x & ALARM ? 1 : 0)), key: ['quiet', 'check', 'checkhit', 'alarm'] },
  { layout: 'ranked', code: paint((x) => (x & CHECKED ? (x & A ? 6 : 2) : x & ALARM ? (x & A ? 3 : 4) : x & A ? 5 : 7)), key: ['check', 'checkhit', 'hit', 'false'] },
];
const field = new Field($('#field'), n, place); field.rank = rank;
let timer;
const go = (k) => { const s = S[k]; field.show(s); legend($('#legend'), s.key); $('#say').innerHTML = $('#s' + k).innerHTML; $$('.stepper button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.s == k)); };
$$('.stepper button').forEach((b) => b.addEventListener('click', () => { clearTimeout(timer); go(+b.dataset.s); }));
go(0);
