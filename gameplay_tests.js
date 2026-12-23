// Run: node gameplay_tests.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');

function load() {
  const els = {};
  const make = () => ({
    style: {}, classList: { add() {}, remove() {}, toggle() {} }, dataset: {}, children: [],
    hidden: true, textContent: '', innerHTML: '', listeners: {},
    addEventListener(type, fn) { this.listeners[type] = fn; },
    appendChild(child) { this.children.push(child); }, focus() {}, setAttribute() {},
    querySelector() { return null; }
  });
  const gfx = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  const canvas = { getContext: () => gfx, addEventListener() {} };
  const store = {};
  const box = {
    console, setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame() {},
    Image: function () { return {}; },
    document: { querySelector: () => canvas, getElementById: id => els[id] || (els[id] = make()), createElement: make },
    window: {
      localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
      addEventListener() {}
    }
  };
  vm.createContext(box);
  vm.runInContext(fs.readFileSync('game.js', 'utf8'), box);
  const run = code => vm.runInContext(code, box);
  const click = id => els[id].listeners.click();
  const state = () => JSON.parse(run('JSON.stringify([challengeMode, activeChallenge, currentLevel])'));
  return { run, click, els, state };
}

// Index of the enemy that "First" picks, given fractions along one path segment.
const pickFirst = fractions => `(() => {
  const a = path[0], b = path[1];
  const list = ${JSON.stringify(fractions)}.map(f => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, point: 1 }));
  return list.indexOf(pickTarget({ x: a.x, y: a.y, range: 999, targeting: 'first' }, list));
})()`;

const spendAndRestart = `for (let i = 0; i < 10; i++) {
  reset(); selectedTowerType = 'archer'; placeTower(spots[0].x, spots[0].y);
}`;

const tests = {
  'First picks the enemy ahead on the same segment'() {
    const t = load();
    assert.strictEqual(t.run(pickFirst([0.2, 0.8])), 1);
    assert.strictEqual(t.run(pickFirst([0.8, 0.2])), 0);
  },
  'First still prefers a later segment'() {
    const t = load();
    assert.strictEqual(t.run(`pickTarget({ x: 0, y: 0, range: 9999, targeting: 'first' },
      [{ x: path[1].x, y: path[1].y, point: 1 }, { x: path[1].x, y: path[1].y, point: 2 }]).point`), 2);
  },
  'coins spent do not add up across restarts'() {
    const t = load();
    t.run(spendAndRestart);
    assert.strictEqual(t.run('statsState.levelCoinsSpent'), 50);
    assert.strictEqual(t.run(`achievements.includes('big_spender')`), false);
  },
  'big_spender still unlocks within one attempt'() {
    const t = load();
    t.run(`reset(); coins = 999; recordCoinSpend(500);`);
    assert.strictEqual(t.run(`achievements.includes('big_spender')`), true);
  }
};

let failed = 0;
for (const [name, test] of Object.entries(tests)) {
  try { test(); console.log('OK  ', name); }
  catch (e) { failed++; console.log('FAIL', name, '-', e.message.split('\n')[0]); }
}
console.log(`${Object.keys(tests).length - failed}/${Object.keys(tests).length} passed`);
process.exitCode = failed ? 1 : 0;
