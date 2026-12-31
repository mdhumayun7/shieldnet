// Runs the study's Python code in the visitor's browser. Messages in: {type, ...}; messages out: {type, ...}, with flow arrays as typed arrays.
import { loadPyodide } from '../../runtime/pyodide.mjs';
const root = new URL('../../', import.meta.url).href;
const files = ['common', 'models_v3', 'fusion', 'rule5', 'second', 'lagged', 'audit', 'learn', 'adversary', 'engine'];
let py, ready, flows = {}, bytes = 0;
const say = (type, data = {}, move = []) => postMessage({ type, ...data }, move);
// Loads the large files first, counts the bytes for the progress bar, and hands the same bytes to Python: nothing is downloaded twice
const kept = new Map(), net = self.fetch.bind(self);
self.fetch = (u, o) => { const k = String(u.url || u), b = kept.get(k); if (!b) return net(u, o); kept.delete(k); return Promise.resolve(new Response(b, { headers: { 'Content-Type': k.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' } })); };
async function fill() {
  const F = await (await net(root + 'runtime/files.json')).json(), total = Object.values(F).reduce((a, b) => a + b, 0); let got = 0, last = 0;
  await Promise.all(Object.keys(F).map(async (f) => {
    const u = root + 'runtime/' + f, r = await net(u); if (!r.ok) throw new Error(`Failed to load ${f}: ${r.status}`); const R = r.body.getReader(), parts = [];
    for (;;) { const { done, value } = await R.read(); if (done) break; parts.push(value); got += value.length; if (got - last > 3e5 || got >= total) { last = got; say('bytes', { got, total }); } }
    kept.set(u, new Blob(parts));
  }));
}
async function start() {
  say('load', { step: 'python' });
  await fill();
  py = await loadPyodide({ indexURL: root + 'runtime/' });
  say('load', { step: 'libraries' });
  await py.loadPackage(['numpy', 'scikit-learn', 'lightgbm'], { messageCallback: () => {} });
  say('load', { step: 'code' });
  py.FS.mkdirTree('/shieldnet');
  for (const f of files) py.FS.writeFile(`/shieldnet/${f}.py`, await (await fetch(`${root}py/${f}.py`)).text());
  py.globals.set('post', (step, meta, names, arrays) => {
    const m = JSON.parse(meta); names.forEach((k, i) => { m[k] = arrays[i].slice(); });
    say('step', { step, data: m }, names.map((k) => m[k].buffer));
  });
  py.runPython(`
import sys, json, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0, '/shieldnet')
import numpy as np, engine as E
from pyodide.ffi import to_js
def emit(step, d):
    A = {k: v for k, v in d.items() if isinstance(v, np.ndarray)}; M = {k: v for k, v in d.items() if k not in A}
    for k, v in A.items(): M[k + '_shape'] = v.shape
    post(step, json.dumps(M), to_js(list(A)), to_js([np.ascontiguousarray(v).ravel() for v in A.values()]))
VERSION = json.dumps({'Python': sys.version.split()[0], 'NumPy': np.__version__, 'scikit-learn': __import__('sklearn').__version__, 'LightGBM': E.lgb.__version__})
`);
  say('ready', { versions: JSON.parse(py.globals.get('VERSION')) });
}
async function get(url, name) {
  if (py.FS.analyzePath('/' + name).exists) return;
  const r = await fetch(root + url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  py.FS.writeFile('/' + name, new Uint8Array(await r.arrayBuffer()));
}
async function open(src, attack) {
  await get(`demo/${src}_base.npz`, `${src}_base.npz`); await get(`demo/${src}_${attack}.npz`, `${src}_${attack}.npz`);
  py.globals.set('src', src); py.globals.set('attack', attack);
  py.runPython("F = E.Flows(src, attack, np.load(f'/{src}_base.npz'), np.load(f'/{src}_{attack}.npz'))");
}
onmessage = async ({ data }) => {
  try {
    ready ??= start(); await ready;
    if (data.type === 'run') { await open(data.src, data.attack); py.globals.set('opts', JSON.stringify(data.options)); py.runPython('E.run(F, json.loads(opts), emit)'); }
    if (data.type === 'own') {
      const { features, d, older, window: w, attack, known } = data; py.globals.set('own', py.toPy({ features, d, older, w, attack, known })); py.globals.set('opts', JSON.stringify(data.options));
      py.runPython("f = lambda k: np.asarray(own[k], dtype='float32').reshape(-1, own['d'])\nF = E.Own(own['features'], f('older'), f('w'), np.asarray(own['attack']).astype(bool), f('known'))\nE.run(F, json.loads(opts), emit)");
    }
    if (data.type === 'repeat') { py.runPython(`E.repeat(${data.times | 0}, ${data.single ? 'True' : 'False'}, emit)`); }
    if (data.type === 'inline') py.runPython('E.inline(F, emit)');
    if (data.type !== 'start') say('done', { of: data.type });
  } catch (e) { say('error', { of: data.type, message: String(e.message || e).slice(-900) }); }
};
