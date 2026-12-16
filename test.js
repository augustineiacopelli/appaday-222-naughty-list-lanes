// Naughty List Lanes core tests: node test.js (run from the app folder)
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const m = html.match(/<script id="NLL_CORE">([\s\S]*?)<\/script>/);
assert(m, 'core script found');
const box = {}; vm.createContext(box); vm.runInContext(m[1], box);
const C = box.NLLCore;
let groups = 0;
function group(name, fn) { fn(); groups++; console.log('ok', name); }
const rep = (n, v) => Array(n).fill(v);

group('scoring basics', () => {
  assert.strictEqual(C.scoreGame(rep(12, 10)).total, 300);
  assert(C.scoreGame(rep(12, 10)).isComplete);
  assert.strictEqual(C.scoreGame(rep(21, 5)).total, 150);
  assert.strictEqual(C.scoreGame([].concat(...rep(10, [9, 0]))).total, 90);
  assert.strictEqual(C.scoreGame(rep(20, 0)).total, 0);
  assert(C.scoreGame(rep(20, 0)).isComplete);
});
group('tenth frame bonus balls', () => {
  const nine = [].concat(...rep(9, [0, 0]));
  assert.strictEqual(C.scoreGame(nine.concat([10, 10, 10])).total, 30);
  assert.strictEqual(C.scoreGame(nine.concat([7, 3, 5])).total, 15);
  assert.strictEqual(C.scoreGame(nine.concat([10, 3, 4])).total, 17);
  assert(!C.scoreGame(nine.concat([10, 3])).isComplete);
  assert(C.scoreGame(nine.concat([3, 4])).isComplete);
  assert.deepStrictEqual(Array.from(C.scoreGame(nine.concat([10, 3, 7])).frames[9].marks), ['X', '3', '/']);
  assert.deepStrictEqual(Array.from(C.scoreGame(nine.concat([10, 10, 10])).frames[9].marks), ['X', 'X', 'X']);
  assert.deepStrictEqual(Array.from(C.scoreGame(nine.concat([0, 10, 10])).frames[9].marks), ['-', '/', 'X']);
});
group('incomplete games and marks', () => {
  const s = C.scoreGame([10, 7]);
  assert.strictEqual(s.frames[0].total, null);
  assert.strictEqual(s.isComplete, false);
  const t = C.scoreGame([10, 7, 3, 0, 9]);
  assert.strictEqual(t.frames[0].total, 20);
  assert.strictEqual(t.frames[1].total, 30);
  assert.strictEqual(t.frames[2].total, 39);
  assert.deepStrictEqual(Array.from(t.frames[1].marks), ['7', '/']);
  assert.deepStrictEqual(Array.from(t.frames[2].marks), ['-', '9']);
  assert.deepStrictEqual(Array.from(t.frames[0].marks), ['X']);
});
group('frameState', () => {
  assert.strictEqual(C.frameState([]).frame, 0);
  const a = C.frameState([7]); assert.strictEqual(a.ball, 1); assert.strictEqual(a.fullRack, false); assert.strictEqual(a.standingCount, 3);
  const b = C.frameState([10]); assert.strictEqual(b.frame, 1); assert.strictEqual(b.fullRack, true);
  const nine = rep(9, 10);
  assert.strictEqual(C.frameState(nine.concat([10])).fullRack, true);
  assert.strictEqual(C.frameState(nine.concat([10, 4])).fullRack, false);
  assert.strictEqual(C.frameState(nine.concat([6, 4])).fullRack, true);
  assert.strictEqual(C.frameState(nine.concat([6, 3])).done, true);
  assert.strictEqual(C.frameState(rep(12, 10)).done, true);
});
group('splits', () => {
  [[7, 10], [4, 6], [3, 10], [2, 7], [4, 7, 10], [6, 7], [8, 10]].forEach((s) => assert(C.isSplit(s), s.join('-')));
  [[1, 7, 10], [2, 4, 5], [7], [], [5, 8], [2, 3], [9, 10], [1, 2, 4]].forEach((s) => assert(!C.isSplit(s), s.join('-')));
});
group('cookies', () => {
  assert.strictEqual(C.cookiesFor({kind: 'pins', n: 7}), 7);
  assert.strictEqual(C.cookiesFor({kind: 'spare'}), 10);
  assert.strictEqual(C.cookiesFor({kind: 'strike', streak: 1}), 20);
  assert.strictEqual(C.cookiesFor({kind: 'strike', streak: 2}), 20);
  assert.strictEqual(C.cookiesFor({kind: 'strike', streak: 3}), 50);
  assert.strictEqual(C.cookiesFor({kind: 'strike', streak: 5}), 30);
  assert.strictEqual(C.cookiesFor({kind: 'game', score: 151, clean: true}), 75);
  assert.strictEqual(C.cookiesFor({kind: 'game', score: 120, clean: false}), 0);
  assert.strictEqual(C.cookiesFor({kind: 'daily'}), 40);
  assert.strictEqual(C.withStuffing(100, 2), 120);
  assert.strictEqual(C.withStuffing(100, 0), 100);
});
group('upgrade prices and effects', () => {
  const P = {rocket: [300, 500, 800], rc: [400, 650, 950], fruitcake: [150, 300, 450], coal: [250, 450, 700], snowball: [200, 400, 600], bigger: [100, 250, 500], length: [100, 250, 500], mistletoe: [100, 250, 500], stuffing: [100, 250, 500]};
  Object.keys(P).forEach((id) => { P[id].forEach((p, i) => assert.strictEqual(C.priceOf(id, i + 1), p, id)); assert.strictEqual(C.priceOf(id, 4), null); });
  assert.strictEqual(C.effectOf('rocket', 2).radius, 0.45);
  assert.strictEqual(C.effectOf('rc', 3).authority, 1.2);
  assert.strictEqual(C.effectOf('fruitcake', 1).charges, 2);
  assert.strictEqual(C.effectOf('snowball', 3).rMax, 0.20);
  assert.strictEqual(C.effectOf('bigger', 3).radiusPct, 12);
  assert.strictEqual(C.effectOf('mistletoe', 2).chance, 0.40);
  assert.strictEqual(C.effectOf('stuffing', 1).bonusPct, 10);
  assert.strictEqual(C.upgradeName('bigger', true), 'Big Ball');
  assert.strictEqual(C.upgradeName('length', false), 'Extra Length');
});
group('pickLine: no repeats within a game, deterministic, family and bowler', () => {
  const r1 = C.mulberry32(5), r2 = C.mulberry32(5);
  const a = [], b = [];
  for (let i = 0; i < 6; i++) { a.push(C.pickLine('pre', null, r1, a.map((x) => x.id), false, null, 'm')); b.push(C.pickLine('pre', null, r2, b.map((x) => x.id), false, null, 'm')); }
  assert.deepStrictEqual(a.map((x) => x.id), b.map((x) => x.id));
  // a whole game's worth of heckles never repeats
  const used = [], rng = C.mulberry32(9);
  for (let i = 0; i < 60; i++) { const l = C.pickLine('pre', null, rng, used, false, null, 'w'); assert(used.indexOf(l.id) < 0, 'repeat ' + l.id); used.push(l.id); }
  // all used: falls back to the oldest
  const pool = C.LINES.filter((l) => l.cat === 'turkey' && !l.who).map((l) => l.id);
  assert.strictEqual(C.pickLine('turkey', null, C.mulberry32(1), pool.slice(), false, null, 'm'), null);
  const l = C.pickLine('turkey', null, C.mulberry32(1), pool.slice(), false, null, 'm', true);
  assert.strictEqual(l.id, pool[0]);
  // a gnome out of lines hands off to another gnome, except for ouches
  const mouthyPre = C.LINES.filter((x) => x.cat === 'pre' && x.gnome === 'mouthy' && !x.who).map((x) => x.id);
  const h = C.pickLine('pre', 'mouthy', C.mulberry32(2), mouthyPre.slice(), false, null, 'm');
  assert(h && mouthyPre.indexOf(h.id) < 0);
  const mouthyHit = C.LINES.filter((x) => x.cat === 'hit' && x.gnome === 'mouthy' && (!x.who || x.who === 'w')).map((x) => x.id);
  assert.strictEqual(C.pickLine('hit', 'mouthy', C.mulberry32(2), mouthyHit, false, null, 'w'), null);
  // family mode only yields clean clips
  const fr = C.mulberry32(3), fu = [];
  for (let i = 0; i < 80; i++) { const x = C.pickLine('pre', null, fr, fu, true, null, 'm'); fu.push(x.id); const src = C.LINES.find((y) => y.id === x.id); if (src.family) { assert.strictEqual(x.clip, x.id + '_f'); assert.strictEqual(x.text, src.family); } else assert.strictEqual(x.clip, x.id); }
  // bowler-specific lines only reach their bowler
  const seenM = new Set(), seenW = new Set();
  for (let i = 0; i < 400; i++) { seenM.add(C.pickLine('pre', null, Math.random, [], false, null, 'm').id); seenW.add(C.pickLine('pre', null, Math.random, [], false, null, 'w').id); }
  seenM.forEach((id) => assert(!/_mrs_/.test(id), id)); seenW.forEach((id) => assert(!/_santa_/.test(id), id));
  assert([...seenM].some((id) => /_santa_/.test(id)) && [...seenW].some((id) => /_mrs_/.test(id)));
  // her versions
  const her = C.LINES.find((y) => y.her);
  const used2 = C.LINES.filter((y) => y.cat === her.cat && y.gnome === her.gnome && y.id !== her.id).map((y) => y.id);
  const hw = C.pickLine(her.cat, her.gnome, C.mulberry32(1), used2, false, null, 'w');
  assert.strictEqual(hw.clip, her.id + '_w'); assert.strictEqual(hw.text, her.her);
  const hm = C.pickLine(her.cat, her.gnome, C.mulberry32(1), used2, false, null, 'm');
  assert.strictEqual(hm.clip, her.id);
  const hf = C.pickLine(her.cat, her.gnome, C.mulberry32(1), used2, true, null, 'w');
  assert(/_wf$|_f$/.test(hf.clip));
});
group('daily challenge', () => {
  const a = C.dailyChallenge('2026-12-15'), b = C.dailyChallenge('2026-12-15');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  const types = new Set();
  for (let d = 1; d <= 60; d++) { const c = C.dailyChallenge('2027-01-' + String(d).padStart(2, '0')); types.add(c.type); assert(c.text.length > 10); if (c.type === 'leave') assert(c.pins.length >= 2); }
  assert.strictEqual(types.size, 3);
  assert.notStrictEqual(C.dailySeed('2026-12-15'), C.dailySeed('2026-12-16'));
});
group('ball weights and looks', () => {
  assert.strictEqual(JSON.stringify(Object.keys(C.WEIGHTS).map(Number)), '[8,10,12,14,16]');
  assert(C.WEIGHTS[8].hook > C.WEIGHTS[14].hook && C.WEIGHTS[16].kg > C.WEIGHTS[14].kg && C.WEIGHTS[14].speed === 1);
  const d = C.defaultSave(); assert.strictEqual(d.equipped.weight, 14); assert.strictEqual(d.equipped.skin, 'red'); assert.strictEqual(JSON.stringify(d.skins), '["red","peppermint"]');
  const l = C.loadSave({v: 1, skins: ['blue', 'bogus'], equipped: {skin: 'blue', weight: 10, ball: 'classic', perks: []}});
  assert.strictEqual(JSON.stringify(l.skins), '["red","peppermint","blue"]'); assert.strictEqual(l.equipped.skin, 'blue'); assert.strictEqual(l.equipped.weight, 10);
  const bad = C.loadSave({v: 1, equipped: {skin: 'golden', weight: 13}}); assert.strictEqual(bad.equipped.skin, 'red'); assert.strictEqual(bad.equipped.weight, 14);
  Object.keys(C.SKINS).forEach((k) => assert(C.SKINS[k].name && C.SKINS[k].family && typeof C.SKINS[k].price === 'number'));
});
group('save loading', () => {
  const d = C.defaultSave();
  assert.strictEqual(d.v, 1); assert.strictEqual(d.cookies, 0); assert.strictEqual(d.settings.bowler, 'm');
  ['garbage{', null, 42, '[]', '{"v":9,"cookies":50}'].forEach((g) => assert.strictEqual(C.loadSave(g).cookies, 0));
  const p = C.loadSave(JSON.stringify({v: 1, cookies: 120.7, owned: {rocket: 2, bogus: 1, rc: 9}, equipped: {ball: 'rocket', perks: ['bigger', 'nope']}, settings: {family: true, hand: 'sideways', voice: 3, bowler: 'w'}, stats: {high: 180}}));
  assert.strictEqual(p.cookies, 120); assert.strictEqual(p.owned.rocket, 2); assert(!p.owned.bogus); assert(!p.owned.rc);
  assert.strictEqual(p.equipped.ball, 'rocket'); assert.deepStrictEqual(Array.from(p.equipped.perks), []);
  assert.strictEqual(p.settings.family, true); assert.strictEqual(p.settings.hand, 'right'); assert.strictEqual(p.settings.voice, 1); assert.strictEqual(p.settings.bowler, 'w');
  assert.strictEqual(p.stats.high, 180); assert.strictEqual(p.stats.games, 0);
  const q = C.loadSave({cookies: 5, equipped: {ball: 'rc'}});
  assert.strictEqual(q.equipped.ball, 'classic');
});
group('script and audio files', () => {
  const ids = new Set();
  let need = [];
  C.LINES.forEach((l) => {
    assert(!ids.has(l.id), 'dup ' + l.id); ids.add(l.id);
    need.push(l.id);
    if (l.family) need.push(l.id + '_f');
    if (l.her) need.push(l.id + '_w');
    if (l.her_f) need.push(l.id + '_wf');
    assert(l.text.split(" ").length <= 16, l.id);
  });
  assert(C.LINES.length >= 330, 'line count ' + C.LINES.length);
  const shared = C.LINES.filter((l) => !l.who).length;
  assert(shared >= 270);
  assert(C.LINES.filter((l) => l.family).length >= 120, 'cheeky lines with family versions');
  need.forEach((c) => {
    assert(fs.existsSync(path.join(__dirname, 'audio', c + '.mp3')), 'audio ' + c);
    assert(C.VOICE[c] > 300 && C.VOICE[c] < 9000, 'duration ' + c);
  });
  const total = fs.readdirSync(path.join(__dirname, 'audio')).reduce((s, f) => s + fs.statSync(path.join(__dirname, 'audio', f)).size, 0);
  assert(total < 9 * 1024 * 1024, 'audio size ' + total);
  console.log('   ', C.LINES.length, 'lines,', need.length, 'clips,', (total / 1048576).toFixed(2), 'MB');
});
group('ascii and head tags', () => {
  assert(![...html].some((c) => c.charCodeAt(0) > 127));
  const count = (re) => (html.match(re) || []).length;
  assert.strictEqual(count(/rel="apple-touch-icon" href="https:\/\/augustineiacopelli\.github\.io\/appaday\/icons\/222\.png"/g), 1);
  assert.strictEqual(count(/name="apple-mobile-web-app-title" content="NaughtyLanes"/g), 1);
  assert.strictEqual(count(/name="apple-mobile-web-app-capable"/g), 1);
  assert.strictEqual(count(/name="mobile-web-app-capable"/g), 1);
  assert.strictEqual(count(/name="apple-mobile-web-app-status-bar-style"/g), 1);
  assert.strictEqual(count(/rel="manifest" href="https:\/\/augustineiacopelli\.github\.io\/appaday\/manifests\/222\.webmanifest"/g), 1);
  assert.strictEqual(count(/appaday\/save\.js/g), 1);
  assert(!/keys\.js|models\.js|claude-(sonnet|opus|haiku|fable)/.test(html));
  assert(html.includes('<title>Naughty List Lanes | AppADay 222</title>'));
  assert.strictEqual(count(/href="https:\/\/augustineiacopelli\.github\.io\/appaday\/"/g), 2);
});
console.log(groups, 'groups passed');
