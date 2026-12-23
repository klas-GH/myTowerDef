// Run: node balance_check.js [attemptsPerStage]
// Plays every level and challenge with the real game.js, searching for a winning
// build order. A win proves the stage can be won; "not found" proves nothing.
const fs = require('fs'), vm = require('vm');

const make = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, dataset: {}, children: [],
  addEventListener() {}, appendChild() {}, focus() {}, setAttribute() {}, querySelector() { return null; } });
const els = {};
const gfx = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
const box = {
  console, setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame() {}, Image: function () { return {}; },
  document: { querySelector: () => ({ getContext: () => gfx, addEventListener() {} }),
    getElementById: id => els[id] || (els[id] = make()), createElement: make },
  window: { addEventListener() {} }
};
vm.createContext(box);
vm.runInContext(fs.readFileSync('game.js', 'utf8'), box);

// The player: buys the next step of its plan as soon as it can afford it.
vm.runInContext(`
// Display and storage have no effect on the outcome, so they are skipped for speed.
spawnParticles = updateUI = refreshHud = updateUpgradePanel = updateWaveInfo = showBossNotice = () => {};
saveGame = () => true;
function playPlan(plan, level, challengeId, run) {
  if (challengeId) { challengeMode = false; challengeRecords = {}; startChallenge(challengeId); }
  else { challengeMode = false; currentLevel = level; currentRun = run; reset(); }
  let step = 0, livesLeft = lives, hurt = 0;
  const killsBefore = statsState.enemiesDefeated;
  const act = () => {
    while (step < plan.length) {
      const p = plan[step];
      const tower = towers.find(t => distance(t, spots[p.spot]) < 1);
      if (!tower) {
        if (coins < getTowerType(p.type).cost) return;
        selectedTowerType = p.type;
        placeTower(spots[p.spot].x, spots[p.spot].y);
        const built = towers.find(t => distance(t, spots[p.spot]) < 1);
        if (!built) { step++; continue; }
        built.targeting = p.target;
      } else if (tower.level < 3) {
        if (coins < tower.upgradeCost) return;
        selectedTower = tower; upgradeTower();
      }
      step++;
    }
  };
  for (let w = 0; w < MAX_WAVE; w++) {
    act(); startWave();
    let frames = 0;
    while (mode === 'playing' && frames++ < 60 * 600) {
      update(1 / 60);
      if (mode === 'playing') { livesLeft = lives; act(); }
      if (frames % 30 === 0) hurt += enemies.reduce((sum, e) => sum + (e.maxHp - e.hp) / e.maxHp, 0);
    }
    if (mode === 'lost') return { won: false, score: w * 100000 + (statsState.enemiesDefeated - killsBefore) * 500 + hurt, lives: 0 };
  }
  // Winning the last level opens the next round at once, which resets the board.
  const nextRoundOpened = level === MAX_LEVEL && mode === 'ready' && currentWave === 0;
  const passed = challengeId ? !!(challengeRecords[challengeId] && challengeRecords[challengeId].completions)
    : mode === 'won' || nextRoundOpened;
  return { won: passed, score: 1000000 + livesLeft * 100 + (passed ? 1000 : 0), lives: nextRoundOpened ? livesLeft : lives };
}
`, box);
const run = code => vm.runInContext(code, box);

let seed = 1;
const rand = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
const pick = list => list[rand(list.length)];

function search(level, challengeId, runNum, attempts) {
  const info = JSON.parse(run(`JSON.stringify({ spots: LEVELS[${level - 1}].spots.length,
    types: ${challengeId ? `CHALLENGE_DEFS['${challengeId}'].allowedTowerTypes` : `Object.keys(TOWER_TYPES)`} })`));
  const gene = () => ({ spot: rand(info.spots), type: pick(info.types), target: pick(['first', 'first', 'strongest', 'nearest', 'fastest']) });
  const mutate = plan => {
    const p = plan.map(g => ({ ...g }));
    for (let n = 1 + rand(3); n > 0; n--) {
      const i = rand(p.length), kind = rand(4);
      if (kind === 0) p[i] = gene();
      else if (kind === 1) p.splice(i, 0, { ...pick(p) });
      else if (kind === 2) { const j = rand(p.length); [p[i], p[j]] = [p[j], p[i]]; }
      else p[i].type = pick(info.types);
    }
    return p.slice(0, 40);
  };
  let best = null;
  for (let i = 0; i < attempts; i++) {
    const plan = !best || i % 200 === 0 ? Array.from({ length: 24 }, gene) : mutate(best.plan);
    box.plan = plan;
    const r = run(`playPlan(plan, ${level}, ${challengeId ? `'${challengeId}'` : 'null'}, ${runNum})`);
    if (!best || r.score >= best.score) best = { ...r, plan, tries: i + 1 };
    if (r.won) return { ...best, won: true, tries: i + 1 };
  }
  return best;
}

const attempts = Number(process.argv[2]) || 1500;
const report = (name, r) => console.log(name.padEnd(28), r.won ? `WIN  lives ${r.lives}, attempt ${r.tries}` : `not found (best score ${r.score})`);
const only = process.argv[3];
const [from, to] = (process.argv[4] || '1-12').split('-').map(Number);
const rounds = process.argv[5] ? [Number(process.argv[5])] : [1, 50];
if (!only || only === 'levels') for (const r of rounds) for (let l = from; l <= to; l++) report(`round ${r} level ${l}`, search(l, null, r, attempts));
if (!only || only === 'challenges') for (const id of JSON.parse(run('JSON.stringify(Object.keys(CHALLENGE_DEFS))')))
  report(id, search(run(`CHALLENGE_DEFS['${id}'].level`), id, 1, attempts));
