// Run: node challenge_tests.js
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

const finishLastWave = `currentWave = 3; mode = 'playing'; waveActive = true;
  spawned = enemiesToSpawn; enemies = []; challengeState.wavesSurvived = 2; update(0.01);`;
const loseNow = `mode = 'playing'; lives = 0; update(0.01);`;

const tests = {
  'the challenge bar updates during a wave'() {
    const t = load();
    t.run(`startChallenge('last_stand'); startWave(); update(0.01);`);
    const bar = () => t.els.challengeHud.innerHTML;
    t.run('lives = 4; coins = 123; refreshHud()');
    assert.ok(bar().includes('❤️ 4') && bar().includes('💰 123'), 'lives and coins are stale');
    t.run('challengeState.shieldBroken = true; refreshHud()');
    assert.ok(bar().includes('broken'), 'shield state is stale');
  },
  'picking a campaign level ends the challenge'() {
    const t = load();
    t.run(`startChallenge('endurance_trial'); showCampaignMenu();`);
    t.els.campaignGrid.children[0].listeners.click();
    assert.deepStrictEqual(t.state(), [false, null, 1]);
    assert.strictEqual(t.els.challengeHud.hidden, true);
    t.run(finishLastWave);
    assert.strictEqual(t.run('challengeRecords.endurance_trial.bestMedal'), 0);
  },
  'boss objective requires the challenge level'() {
    const t = load();
    t.run(`startChallenge('shieldbreaker'); challengeState.bossDefeated = challengeState.shieldBroken = true;`);
    assert.strictEqual(t.run('evaluateChallengeObjective()'), true);
    t.run('currentLevel = 1');
    assert.strictEqual(t.run('evaluateChallengeObjective()'), false);
  },
  'Try Again restarts after a win'() {
    const t = load();
    t.run(`startChallenge('endurance_trial'); ${finishLastWave}`);
    assert.strictEqual(t.els.challengeHud.hidden, true);
    t.click('challengeContinue');
    assert.deepStrictEqual(t.state(), [true, 'endurance_trial', 4]);
    assert.strictEqual(t.els.challengeOverlay.hidden, true);
  },
  'Try Again restarts after a loss'() {
    const t = load();
    t.run(`startChallenge('last_stand'); ${loseNow}`);
    t.click('challengeContinue');
    assert.deepStrictEqual(t.state(), [true, 'last_stand', 3]);
    assert.strictEqual(t.run('lives'), 6);
  },
  'Back to campaign returns to the saved level'() {
    const t = load();
    t.run(`startChallenge('last_stand'); ${loseNow}`);
    t.click('challengeBack');
    assert.deepStrictEqual(t.state(), [false, null, 1]);
    assert.strictEqual(t.run('mode'), 'ready');
  },
  'Quit button leaves the challenge'() {
    const t = load();
    t.run(`startChallenge('last_stand')`);
    assert.strictEqual(t.els.challengeQuit.hidden, false);
    t.click('challengeQuit');
    assert.deepStrictEqual(t.state(), [false, null, 1]);
    assert.strictEqual(t.els.challengeQuit.hidden, true);
  },
  'starting another challenge switches to it'() {
    const t = load();
    t.run(`startChallenge('last_stand')`);
    assert.strictEqual(t.run(`startChallenge('shieldbreaker')`), true);
    assert.deepStrictEqual(t.state(), [true, 'shieldbreaker', 5]);
    t.run('quitChallenge()');
    assert.strictEqual(t.run('currentLevel'), 1);
  },
  'unknown challenge does not end the current one'() {
    const t = load();
    t.run(`startChallenge('last_stand')`);
    assert.strictEqual(t.run(`startChallenge('nope')`), false);
    assert.deepStrictEqual(t.state(), [true, 'last_stand', 3]);
  }
};

let failed = 0;
for (const [name, test] of Object.entries(tests)) {
  try { test(); console.log('OK  ', name); }
  catch (e) { failed++; console.log('FAIL', name, '-', e.message.split('\n')[0]); }
}
console.log(`${Object.keys(tests).length - failed}/${Object.keys(tests).length} passed`);
process.exitCode = failed ? 1 : 0;
