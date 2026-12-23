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

const leak = (boss, lives) => `reset(); mode = 'playing'; waveActive = true; currentWave = 3;
  spawned = enemiesToSpawn = 1; lives = ${lives};
  enemies = [{ x: 0, y: 0, point: path.length, speed: 0, hp: 100, boss: ${boss} }]; update(0.01);`;

const tests = {
  'hits flash, kills float a reward, and effects fade'() {
    const t = load();
    t.run(`reset(); startWave(); update(0.01); damageEnemy(enemies[0], 9999, '#fff');`);
    assert.strictEqual(t.run('effects[0].kind'), 'coin');
    assert.ok(t.run('enemies[0].flash') > 0);
    t.run(`mode = 'won'; for (let i = 0; i < 30; i++) update(0.05);`);
    assert.strictEqual(t.run('effects.length'), 0);
  },
  'reduced motion adds no effects'() {
    const t = load();
    t.run(`settings.reducedMotion = true; addEffect({ kind: 'ring', life: 1 });`);
    assert.strictEqual(t.run('effects.length'), 0);
  },
  'later rounds give 2 extra starting coins each'() {
    const t = load();
    assert.strictEqual(t.run('currentLevel = 1; currentRun = 1; reset(); coins'), 80);
    assert.strictEqual(t.run('currentRun = 50; reset(); coins'), 178);
  },
  'the wave panel is rewritten only when something changes'() {
    const t = load();
    t.run('reset(); startWave(); update(0.01)');
    let writes = 0, html = '';
    Object.defineProperty(t.els.waveInfo, 'innerHTML', { get: () => html, set: v => { writes++; html = v; } });
    t.run('for (let i = 0; i < 20; i++) update(0.001)');
    assert.strictEqual(writes, 0);
    t.run('lives--; refreshHud()');
    assert.strictEqual(writes, 1);
  },
  'a boss reaching the base costs 3 lives'() {
    const t = load();
    t.run(leak(true, 6));
    assert.strictEqual(t.run('lives'), 3);
    assert.strictEqual(t.run('mode'), 'won');
  },
  'a normal enemy still costs 1 life'() {
    const t = load();
    t.run(leak(false, 6));
    assert.strictEqual(t.run('lives'), 5);
  },
  'a boss with 2 lives left is a defeat, never below 0'() {
    const t = load();
    t.run(leak(true, 2));
    assert.strictEqual(t.run('lives'), 0);
    assert.strictEqual(t.run('mode'), 'lost');
  },
  'sell refunds in full between waves and half during one'() {
    const t = load();
    const refund = setup => t.run(`(() => { reset(); placeTower(spots[0].x, spots[0].y); ${setup}
      const before = coins; sellTower(towers[0]); return coins - before; })()`);
    assert.strictEqual(refund(''), 50);
    assert.strictEqual(refund('startWave();'), 25);
  },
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
