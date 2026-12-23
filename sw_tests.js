// Run: node sw_tests.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');

function load(network) {
  const handlers = {}, stores = new Map();
  const key = r => (typeof r === 'string' ? r : r.url).split('?')[0];
  const open = async name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return { match: async r => m.get(key(r)), put: async (r, v) => { m.set(key(r), v); }, addAll: async () => {} };
  };
  const box = {
    URL, Promise, setTimeout: fn => setTimeout(fn, 20), fetch: (...a) => network(...a),
    Request: function (url) { this.url = url; },
    caches: { open, keys: async () => [...stores.keys()], delete: async k => stores.delete(k) },
    self: { location: { origin: 'https://x.test' }, addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting() {}, clients: { claim() {} } }
  };
  vm.createContext(box);
  vm.runInContext(fs.readFileSync('sw.js', 'utf8'), box);
  const cacheName = vm.runInContext('CACHE', box);
  const url = 'https://x.test/game.js';
  const seed = async body => (await open(cacheName)).put(url, response(body));
  const get = () => {
    let out;
    handlers.fetch({ request: { url, method: 'GET' }, respondWith: p => { out = p; }, waitUntil() {} });
    return out;
  };
  return { handlers, stores, open, cacheName, seed, get, url };
}
function response(body, status = 200) {
  return { body, status, ok: status === 200, clone() { return this; } };
}

const tests = {
  async 'online: serves and stores the new file'() {
    const t = load(async () => response('new'));
    await t.seed('old');
    assert.strictEqual((await t.get()).body, 'new');
    assert.strictEqual((await (await t.open(t.cacheName)).match(t.url)).body, 'new');
  },
  async 'offline: serves the cached file'() {
    const t = load(async () => { throw new Error('offline'); });
    await t.seed('old');
    assert.strictEqual((await t.get()).body, 'old');
  },
  async 'server error: keeps the cached file'() {
    const t = load(async () => response('oops', 500));
    await t.seed('old');
    assert.strictEqual((await t.get()).body, 'old');
    assert.strictEqual((await (await t.open(t.cacheName)).match(t.url)).body, 'old');
  },
  async 'slow network: falls back to the cache'() {
    const t = load(() => new Promise(() => {}));
    await t.seed('old');
    assert.strictEqual((await t.get()).body, 'old');
  },
  async 'activate removes only old myTowerDef caches'() {
    const t = load(async () => response(''));
    for (const n of ['mytd-v1', 'other-app', t.cacheName]) await t.open(n);
    let done;
    t.handlers.activate({ waitUntil: p => { done = p; } });
    await done;
    assert.deepStrictEqual([...t.stores.keys()].sort(), ['other-app', t.cacheName].sort());
  }
};

(async () => {
  let failed = 0;
  for (const [name, test] of Object.entries(tests)) {
    try { await test(); console.log('OK  ', name); }
    catch (e) { failed++; console.log('FAIL', name, '-', e.message.split('\n')[0]); }
  }
  console.log(`${Object.keys(tests).length - failed}/${Object.keys(tests).length} passed`);
  process.exitCode = failed ? 1 : 0;
})();
