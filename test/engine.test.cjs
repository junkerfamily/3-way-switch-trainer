const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine.js');

const has = (ev, type) => ev.some((e) => e.type === type);
function safe() {
  const s = E.newGame();
  E.flipBreaker(s, 2);
  E.testWire(s, 'F.h@1');
  E.placeSwitch(s, 'B');
  E.placeSwitch(s, 'T');
  return s;
}
function put(s, end, kind) { E.grab(s, end); return E.attach(s, `${E.boxOf(end)}.${kind}`); }
function wireRight(s, swap = false) {
  for (const box of ['B', 'T']) {
    let t = swap && box === 'T' ? ['T2', 'T1'] : ['T1', 'T2'];
    for (const [end, want] of E.PLAN[box]) put(s, end, want === 'TRV' ? t.shift() : want);
  }
}

test('hands in a live box is a zap', () => {
  const s = E.newGame();
  assert(has(E.placeSwitch(s, 'B'), 'zap'));
  assert(has(E.grab(s, 'F.h@1'), 'zap'));
  assert.equal(s.zaps, 2);
  assert.equal(s.placed.B, false);
});

test('the wrong breaker leaves the wire live', () => {
  const s = E.newGame();
  E.flipBreaker(s, 1);
  assert(has(E.testWire(s, 'F.h@1'), 'beep'));
  assert.equal(s.proved, false);
});

test('off but unproved is refused, and power coming back clears the proof', () => {
  const s = E.newGame();
  E.flipBreaker(s, 2);
  E.placeSwitch(s, 'B');
  assert.equal(s.placed.B, false);
  E.testWire(s, 'F.n@1');
  assert.equal(s.proved, false);
  E.testWire(s, 'F.h@1');
  assert.equal(s.proved, true);
  E.flipBreaker(s, 2); E.flipBreaker(s, 2);
  assert.equal(s.proved, false);
});

test('correct wiring works, with travelers either way round', () => {
  for (const swap of [false, true]) {
    const s = safe();
    wireRight(s, swap);
    assert(E.works(s));
    assert.deepEqual(E.review(s), []);
    E.flipBreaker(s, 2);
    for (const b of ['B', 'T', 'B', 'T', 'T', 'B']) {
      const before = E.lit(s);
      E.flipSwitch(s, b);
      assert.notEqual(E.lit(s), before);
    }
    assert.equal(Object.keys(s.tests).length, 4);
    assert.equal(s.breakers[2].tripped, false);
  }
});

test('hot on a traveler screw: not a working 3-way', () => {
  const s = safe();
  wireRight(s);
  E.grab(s, 'F.h@1'); E.drop(s); E.grab(s, 'R.h@0'); E.drop(s);
  put(s, 'F.h@1', 'T1'); put(s, 'R.h@0', 'COM');
  assert.equal(E.works(s), false);
  assert(E.review(s).length);
});

test('hot in the ground nut trips the breaker, which resets to off', () => {
  const s = safe();
  wireRight(s);
  put(s, 'F.h@1', 'GN');
  assert(has(E.flipBreaker(s, 2), 'trip'));
  assert(!E.powered(s));
  E.flipBreaker(s, 2);
  assert.equal(s.breakers[2].on, false);
  assert.equal(s.breakers[2].tripped, false);
});

test('an open neutral feeds back through the bulb', () => {
  const s = safe();
  wireRight(s);
  E.grab(s, 'L.n@0'); E.drop(s);
  E.flipBreaker(s, 2);
  if (!E.isHot(s, 'L.h@0')) E.flipSwitch(s, 'B');
  assert.equal(E.lit(s), false);
  assert(E.isHot(s, 'L.n@0'));
});

test('one wire per screw', () => {
  const s = safe();
  put(s, 'F.h@1', 'COM'); put(s, 'R.h@0', 'COM');
  assert.equal(s.at['R.h@0'], null);
});

test('random wiring: a clean review always works, and a failure is always explained', () => {
  let working = 0;
  for (let i = 0; i < 20000; i++) {
    const s = safe();
    wireRight(s, i % 2);
    for (let k = 0; k < 1 + (i % 4); k++) {
      const box = Math.random() < 0.5 ? 'B' : 'T';
      const end = E.ENDS[box][Math.floor(Math.random() * 8)];
      put(s, end, [...E.SCREWS, ...E.NUTS][Math.floor(Math.random() * 6)]);
    }
    const clean = E.review(s).length === 0;
    assert.equal(clean, !E.nextMove(s, 'B') && !E.nextMove(s, 'T'));
    if (clean) assert(E.works(s));
    if (E.works(s)) working++; else assert(E.review(s).length > 0);
  }
  assert(working > 0);
});
