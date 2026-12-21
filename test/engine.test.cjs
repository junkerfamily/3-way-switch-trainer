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
function put(s, end, kind) { E.grab(s, end); return E.attach(s, `${E.boxOf(s, end)}.${kind}`); }
function wireRight(s, swap = false) {
  for (const box of ['B', 'T']) {
    let t = swap && box === 'T' ? ['T2', 'T1'] : ['T1', 'T2'];
    for (const [end, want] of E.plan(s, box)) put(s, end, want === 'TRV' ? t.shift() : want);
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
      const end = s.ends[box][Math.floor(Math.random() * 8)];
      put(s, end, [...E.SCREWS[box], ...E.nutsOf(s, box)][Math.floor(Math.random() * 6)]);
    }
    const clean = E.review(s).length === 0;
    assert.equal(clean, !E.nextMove(s, 'B') && !E.nextMove(s, 'T'));
    if (clean) assert(E.works(s));
    if (E.works(s)) working++; else assert(E.review(s).length > 0);
  }
  assert(working > 0);
});

// ---------- the 4-way lesson ----------

function safe4() {
  const s = E.newGame('4');
  E.flipBreaker(s, 2);
  E.testWire(s, 'F.h@1');
  E.placeSwitch(s, 'M');
  return s;
}
const SPLICES = [['R.g@1', 'GN'], ['U.g@0', 'GN'], ['P.M@1', 'GRN'], ['R.n@1', 'NN'], ['U.n@0', 'NN']];
function wireM(s, [rh, rr, uh, ur]) {
  for (const [e, k] of [...SPLICES, ['R.h@1', rh], ['R.r@1', rr], ['U.h@0', uh], ['U.r@0', ur]]) put(s, e, k);
}

test('4-way: the new box is live until the breaker is off', () => {
  const s = E.newGame('4');
  assert(has(E.placeSwitch(s, 'M'), 'zap'));
});

test('4-way: works from all three places, with either cable on either pair', () => {
  for (const w of [['A1', 'A2', 'B1', 'B2'], ['A2', 'A1', 'B1', 'B2'], ['B1', 'B2', 'A2', 'A1']]) {
    const s = safe4();
    wireM(s, w);
    assert(E.works(s));
    assert.deepEqual(E.review(s), []);
    E.flipBreaker(s, 2);
    for (const b of ['B', 'M', 'B', 'T', 'B', 'M', 'B']) {
      const before = E.lit(s);
      E.flipSwitch(s, b);
      assert.notEqual(E.lit(s), before);
    }
    assert(E.allTested(s));
  }
});

test('4-way: splitting a cable across the pairs fails and is explained', () => {
  const s = safe4();
  wireM(s, ['A1', 'B1', 'A2', 'B2']);
  assert.equal(E.works(s), false);
  assert.equal(E.review(s).length, 2);
});

test('4-way: random wiring, a clean review always works and a failure is always explained', () => {
  for (let i = 0; i < 5000; i++) {
    const s = safe4();
    wireM(s, i % 2 ? ['A1', 'A2', 'B1', 'B2'] : ['B1', 'B2', 'A1', 'A2']);
    for (let k = 0; k < i % 5; k++) {
      const box = s.boxes[Math.floor(Math.random() * 3)];
      const kinds = [...E.SCREWS[box], ...E.nutsOf(s, box)];
      put(s, s.ends[box][Math.floor(Math.random() * s.ends[box].length)], kinds[Math.floor(Math.random() * kinds.length)]);
    }
    if (E.review(s).length === 0) assert(E.works(s));
    else if (i % 5 === 0) assert.fail('untouched wiring should be clean');
    if (!E.works(s)) assert(E.review(s).length > 0);
  }
});

test('4-way: following the guide from any mess always reaches a clean review', () => {
  for (let i = 0; i < 2000; i++) {
    const s = safe4();
    for (let k = 0; k < 8; k++) {
      const kinds = [...E.SCREWS.M, ...E.nutsOf(s, 'M')];
      put(s, s.ends.M[Math.floor(Math.random() * 9)], kinds[Math.floor(Math.random() * kinds.length)]);
    }
    let moves = 0;
    for (let m; (m = E.nextMove(s, 'M')); moves++) {
      assert(moves < 40, 'the guide goes in circles');
      const kinds = { PA: ['A1', 'A2'], PB: ['B1', 'B2'] }[m.want] || [m.want];
      const holder = (k) => (E.SCREWS.M.includes(k) ? Object.keys(s.at).find((e) => s.at[e] === `M.${k}` && e !== m.end) : null);
      const free = kinds.find((k) => !holder(k));
      if (free) { put(s, m.end, free); continue; }
      const squatter = kinds.map(holder).find((e) => !E.plan(s, 'M').some(([x, want]) => x === e && want === m.want));
      assert(squatter);
      E.grab(s, squatter); E.drop(s);
    }
    assert(E.works(s));
  }
});

// ---------- the one-cable lesson ----------

function safeLoop() {
  const s = E.newGame('loop');
  E.flipBreaker(s, 2);
  E.testWire(s, 'F.h@1');
  E.placeSwitch(s, 'M');
  return s;
}
// Do what the guide says until it has nothing left to say.
function follow(s) {
  for (let moves = 0; ; moves++) {
    assert(moves < 80, 'the guide goes in circles');
    const box = s.boxes.find((b) => E.nextMove(s, b));
    if (!box) return;
    const m = E.nextMove(s, box);
    const kinds = { TRV: ['T1', 'T2'] }[m.want] || [m.want];
    const holder = (k) => (E.SCREWS[box].includes(k) ? Object.keys(s.at).find((e) => s.at[e] === `${box}.${k}` && e !== m.end) : null);
    const free = kinds.find((k) => !holder(k));
    if (free) { put(s, m.end, free); continue; }
    const squatter = kinds.map(holder).find((e) => !E.plan(s, box).some(([x, want]) => x === e && want === m.want));
    assert(squatter);
    E.grab(s, squatter); E.drop(s);
  }
}

test('one cable: the light works before you start, and still works from all three places after', () => {
  const s = E.newGame('loop');
  const start = E.lit(s);
  E.flipSwitch(s, 'B');
  assert.notEqual(E.lit(s), start);
  E.flipBreaker(s, 2); E.testWire(s, 'F.h@1'); E.placeSwitch(s, 'M');
  follow(s);
  assert(E.works(s));
  assert.equal(s.at['R.h@1'][0], 'T'); // the run upstairs was never touched
  E.flipBreaker(s, 2);
  for (const b of ['B', 'M', 'B', 'T', 'B', 'M', 'B']) {
    const before = E.lit(s);
    E.flipSwitch(s, b);
    assert.notEqual(E.lit(s), before);
  }
  assert(E.allTested(s));
});

test('one cable: other colors for the out pair are fine, but the taped white must go out', () => {
  const wire = (out, back) => {
    const s = safeLoop();
    for (const e of ['R.h@0', 'R.r@0']) { E.grab(s, e); E.drop(s); }
    for (const [e, k] of [['R.h@0', 'S2'], ['R.r@0', 'S1'], ['X.g@0', 'GN'], [`${out[0]}@0`, 'T2'], [`${out[1]}@0`, 'T1'], [`${back[0]}@0`, 'S1'], [`${back[1]}@0`, 'S2'],
      ['X.g@1', 'GN'], ['P.M@1', 'GRN'], [`${out[0]}@1`, 'B1'], [`${out[1]}@1`, 'B2'], [`${back[0]}@1`, 'A2'], [`${back[1]}@1`, 'A1']]) put(s, e, k);
    return s;
  };
  for (const [o, b] of [[['X.b', 'X.w'], ['X.h', 'X.r']], [['X.w', 'X.r'], ['X.h', 'X.b']]]) {
    const s = wire(o, b);
    assert(E.works(s));
    assert.deepEqual(E.review(s), []);
  }
  const s = wire(['X.h', 'X.r'], ['X.w', 'X.b']);
  assert(E.works(s));
  assert(E.review(s).some((r) => r.text.includes('taped white')));
});

test('one cable: from any mess, failures are explained and the guide always gets there', () => {
  for (let i = 0; i < 1500; i++) {
    const s = safeLoop();
    if (i % 2) follow(s);
    for (let k = 0; k < 1 + (i % 8); k++) {
      const box = s.boxes[Math.floor(Math.random() * 3)];
      const kinds = [...E.SCREWS[box], ...E.nutsOf(s, box)];
      put(s, s.ends[box][Math.floor(Math.random() * s.ends[box].length)], kinds[Math.floor(Math.random() * kinds.length)]);
    }
    if (!E.review(s).length) assert(E.works(s));
    if (!E.works(s)) assert(E.review(s).length > 0);
    follow(s);
    assert(E.works(s));
    assert.deepEqual(E.review(s), []);
  }
});

test('Just-Do-It gives a finished, working job with the light on in every lesson', () => {
  for (const lesson of ['3', '4', 'loop', 'floor']) {
    const s = E.solved(lesson);
    assert(E.works(s));
    assert.deepEqual(E.review(s), []);
    assert(E.lit(s));
    assert.equal(s.zaps + s.trips, 0);
  }
});

// ---------- the floor switch lesson ----------

function safeFloor() {
  const s = E.newGame('floor');
  E.flipBreaker(s, 2);
  E.testWire(s, 'F.h@1');
  E.placeSwitch(s, 'D');
  return s;
}

test('floor: three switches work before you start, and all four work after', () => {
  const s = E.newGame('floor');
  for (const b of ['B', 'M', 'T']) {
    const before = E.lit(s);
    E.flipSwitch(s, b);
    assert.notEqual(E.lit(s), before);
  }
  E.flipBreaker(s, 2); E.testWire(s, 'F.h@1'); E.placeSwitch(s, 'D');
  const others = JSON.stringify(Object.entries(s.at).filter(([, t]) => t && 'BT'.includes(t[0])));
  follow(s);
  assert(E.works(s));
  assert.equal(JSON.stringify(Object.entries(s.at).filter(([, t]) => t && 'BT'.includes(t[0]))), others); // those boxes stay shut
  E.flipBreaker(s, 2);
  for (const b of ['B', 'M', 'B', 'D', 'B', 'M', 'B', 'T', 'B', 'M', 'B', 'D', 'B', 'M', 'B']) {
    const before = E.lit(s);
    E.flipSwitch(s, b);
    assert.notEqual(E.lit(s), before);
  }
  assert.equal(Object.keys(s.tests).length, 16);
  assert(E.allTested(s));
});

test('floor: putting the floor switch ahead of the chair switch is right too, but mixed pairs are not', () => {
  const wire = (list) => {
    const s = safeFloor();
    for (const e of ['X.h@1', 'X.w@1', 'X.r@1', 'X.b@1']) { E.grab(s, e); E.drop(s); }
    for (const [e, k] of list) put(s, e, k);
    return s;
  };
  const rest = [['Y.g@0', 'GN'], ['Y.g@1', 'GN'], ['P.D@1', 'GRN'], ['Y.h@1', 'A1'], ['Y.w@1', 'A2'], ['Y.r@1', 'B1'], ['Y.b@1', 'B2']];
  let s = wire([['X.h@1', 'S1'], ['X.w@1', 'S2'], ['Y.h@0', 'S2'], ['Y.w@0', 'S1'], ['X.r@1', 'B1'], ['X.b@1', 'B2'], ['Y.r@0', 'A1'], ['Y.b@0', 'A2'], ...rest]);
  assert(E.works(s));
  assert.deepEqual(E.review(s), []);
  s = wire([['X.h@1', 'A1'], ['X.w@1', 'B1'], ['X.r@1', 'S1'], ['X.b@1', 'S2'], ['Y.h@0', 'A2'], ['Y.w@0', 'B2'], ['Y.r@0', 'S1'], ['Y.b@0', 'S2'], ...rest]);
  assert(!E.works(s));
  assert(E.review(s).length > 0);
});

test('floor: from any mess, failures are explained and the guide always gets there', () => {
  for (let i = 0; i < 400; i++) {
    const s = safeFloor();
    if (i % 2) follow(s);
    for (let k = 0; k < 1 + (i % 8); k++) {
      const box = s.boxes[Math.floor(Math.random() * 4)];
      const kinds = [...E.SCREWS[box], ...E.nutsOf(s, box)];
      put(s, s.ends[box][Math.floor(Math.random() * s.ends[box].length)], kinds[Math.floor(Math.random() * kinds.length)]);
    }
    if (!E.review(s).length) assert(E.works(s));
    if (!E.works(s)) assert(E.review(s).length > 0);
    follow(s);
    assert(E.works(s));
    assert.deepEqual(E.review(s), []);
  }
});

test('box fill counts wires, grounds, switch and clamps, but not pigtails', () => {
  const need = (lesson, clamps) => { const s = E.newGame(lesson); return s.boxes.map((b) => E.boxFill(s, b, clamps).need); };
  assert.deepEqual(need('3'), [16, 16]);
  assert.deepEqual(need('4'), [16, 18, 16]);
  assert.deepEqual(need('loop'), [24, 14, 16]);
  assert.deepEqual(need('floor'), [24, 22, 14, 16]);
  assert.deepEqual(need('floor', true), [26, 24, 16, 18]);
});
