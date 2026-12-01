// Loads the dashboard data and engine in Node, with the few browser objects they touch stubbed.
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = path.join(__dirname, '..', 'dashboard');
const store = {};
const ctx = {
  console, Math, JSON, Date, Number, String, Array, Object, Set, Map, isFinite, parseFloat,
  location: { search: '', hash: '', pathname: '/' },
  URLSearchParams,
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  document: { getElementById: () => null, documentElement: { classList: { contains: () => false, toggle() {} } }, querySelectorAll: () => [], createElementNS: () => ({}) },
  addEventListener() {}, dispatchEvent() {}, Event: function () {}
};
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['data/bundle.js', 'src/pages.js', 'src/fin.js', 'src/finchecks.js']) vm.runInContext(fs.readFileSync(path.join(D, f), 'utf8'), ctx, { filename: f });
module.exports = ctx;
