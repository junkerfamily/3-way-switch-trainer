// The electrical simulation, with no DOM. Same approach as Dead Circuit: every wire
// end and terminal is a node, connected nodes are merged into nets, and power is
// whatever shares a net with the panel bus.
//
//   panel --F (14-2)--> B: bottom box --R (14-3)--> T: top box --L (14-2)--> light
//
// The 4-way lesson puts a third box in the middle of the 14-3 run:
//   B: bottom box --R (14-3)--> M: box by the chair --U (14-3)--> T: top box
//
// The one-cable lesson leaves the 14-3 run alone. The travelers detour through a 14-4:
//   B: bottom box --R (14-3)--> T: top box, and B --X (14-4)--> M: box by the chair
//
// The floor lesson does the same again from the chair: M --Y (14-4)--> D: box in the floor

const Engine = (() => {
const WIRES = {
  'F.h': { color: 'black', cable: 'F' }, 'F.n': { color: 'white', cable: 'F' }, 'F.g': { color: 'bare', cable: 'F' },
  'R.h': { color: 'black', cable: 'R' }, 'R.r': { color: 'red', cable: 'R' }, 'R.n': { color: 'white', cable: 'R' }, 'R.g': { color: 'bare', cable: 'R' },
  'U.h': { color: 'black', cable: 'U' }, 'U.r': { color: 'red', cable: 'U' }, 'U.n': { color: 'white', cable: 'U' }, 'U.g': { color: 'bare', cable: 'U' },
  // The 14-4. Its white carries a traveler, so it is re-marked with tape.
  'X.h': { color: 'black', cable: 'X' }, 'X.r': { color: 'red', cable: 'X' }, 'X.b': { color: 'blue', cable: 'X' }, 'X.w': { color: 'white', cable: 'X', taped: true }, 'X.g': { color: 'bare', cable: 'X' },
  'Y.h': { color: 'black', cable: 'Y' }, 'Y.r': { color: 'red', cable: 'Y' }, 'Y.b': { color: 'blue', cable: 'Y' }, 'Y.w': { color: 'white', cable: 'Y', taped: true }, 'Y.g': { color: 'bare', cable: 'Y' },
  'L.h': { color: 'black', cable: 'L' }, 'L.n': { color: 'white', cable: 'L' }, 'L.g': { color: 'bare', cable: 'L' },
  'P.B': { color: 'bare', cable: 'P' }, 'P.T': { color: 'bare', cable: 'P' }, 'P.M': { color: 'bare', cable: 'P' }, 'P.D': { color: 'bare', cable: 'P' },
};
// The wire ends the player can move, by box. Everything else is already connected.
const ENDS3 = {
  B: ['F.h@1', 'F.n@1', 'F.g@1', 'R.h@0', 'R.r@0', 'R.n@0', 'R.g@0', 'P.B@1'],
  T: ['L.h@0', 'L.n@0', 'L.g@0', 'R.h@1', 'R.r@1', 'R.n@1', 'R.g@1', 'P.T@1'],
};
const ENDS4 = {
  B: ENDS3.B,
  M: ['R.h@1', 'R.r@1', 'R.n@1', 'R.g@1', 'U.h@0', 'U.r@0', 'U.n@0', 'U.g@0', 'P.M@1'],
  T: ENDS3.T.map((e) => e.replace('R.', 'U.')),
};
const ENDS1 = {
  B: [...ENDS3.B, 'X.h@0', 'X.r@0', 'X.b@0', 'X.w@0', 'X.g@0'],
  M: ['X.h@1', 'X.r@1', 'X.b@1', 'X.w@1', 'X.g@1', 'P.M@1'],
  T: ENDS3.T,
};
const ENDS_FLOOR = {
  B: ENDS1.B,
  M: [...ENDS1.M, 'Y.h@0', 'Y.r@0', 'Y.b@0', 'Y.w@0', 'Y.g@0'],
  D: ['Y.h@1', 'Y.r@1', 'Y.b@1', 'Y.w@1', 'Y.g@1', 'P.D@1'],
  T: ENDS1.T,
};
// A 4-way has two pairs of traveler screws: dark (A) and brass (B).
const SCREWS = { B: ['COM', 'T1', 'T2', 'GRN'], T: ['COM', 'T1', 'T2', 'GRN'], M: ['A1', 'A2', 'B1', 'B2', 'GRN'], D: ['A1', 'A2', 'B1', 'B2', 'GRN'] };
const nutsOf = (s, box) => (!s.loop ? ['NN', 'GN'] : { B: ['NN', 'GN', 'S1', 'S2'], M: s.lesson === 'floor' ? ['GN', 'S1', 'S2'] : ['GN'], D: ['GN'], T: ['NN', 'GN'] }[box]);
const BOX_NAME = { B: 'bottom', M: 'chair', D: 'floor', T: 'top' };
const boxOf = (s, end) => s.boxes.find((b) => s.ends[b].includes(end));
const wireOf = (end) => end.split('@')[0];
const colorOf = (end) => { const w = WIRES[wireOf(end)]; return w.taped ? 'taped white' : w.color; };

// The right answer, in a sensible working order. TRV means either brass screw.
const PLAN = {
  B: [
    ['F.g@1', 'GN', 'Bare copper from the panel goes in the ground wire nut (the one with the short bare pigtail).'],
    ['R.g@0', 'GN', 'Bare copper from the 3-wire cable joins it. All the grounds connect together.'],
    ['P.B@1', 'GRN', 'The bare pigtail goes on the green screw. That grounds the switch.'],
    ['F.n@1', 'NN', 'White from the panel goes in the empty wire nut. The neutral skips the switch.'],
    ['R.n@0', 'NN', 'White from the 3-wire cable joins it, so the neutral carries on upstairs.'],
    ['F.h@1', 'COM', 'Black from the panel goes on the black screw, the common. This is the wire that brings the power in.'],
    ['R.h@0', 'TRV', 'Black from the 3-wire cable is a traveler. It goes on a brass screw, either one.'],
    ['R.r@0', 'TRV', 'Red is the other traveler. It goes on the other brass screw.'],
  ],
  T: [
    ['R.g@1', 'GN', 'Bare copper from the 3-wire cable goes in the ground wire nut.'],
    ['L.g@0', 'GN', 'Bare copper from the light cable joins it.'],
    ['P.T@1', 'GRN', 'The bare pigtail goes on the green screw.'],
    ['R.n@1', 'NN', 'White from the 3-wire cable goes in the empty wire nut.'],
    ['L.n@0', 'NN', 'White from the light cable joins it. The light now has its neutral.'],
    ['L.h@0', 'COM', 'Black from the light cable goes on the black screw, the common. Look carefully: this switch has it in a different place.'],
    ['R.h@1', 'TRV', 'Black from the 3-wire cable is a traveler. It goes on a brass screw.'],
    ['R.r@1', 'TRV', 'Red is the other traveler. It goes on the other brass screw.'],
  ],
  M: [
    ['R.g@1', 'GN', 'Bare copper from the bottom box goes in the ground wire nut.'],
    ['U.g@0', 'GN', 'Bare copper going to the top box joins it.'],
    ['P.M@1', 'GRN', 'The bare pigtail goes on the green screw.'],
    ['R.n@1', 'NN', 'White from the bottom box goes in the empty wire nut. The neutral skips this switch too.'],
    ['U.n@0', 'NN', 'White going to the top box joins it.'],
    ['R.h@1', 'PA', 'Black from the bottom box is a traveler. It goes on one of the two dark screws.'],
    ['R.r@1', 'PA', 'Red from the bottom box is its partner. It goes on the other dark screw. Both travelers from one cable share a color of screw.'],
    ['U.h@0', 'PB', 'Black going to the top box goes on one of the two brass screws.'],
    ['U.r@0', 'PB', 'Red going to the top box goes on the other brass screw.'],
  ],
};

// Every right way to wire the one-cable lessons, as exact terminals. The taped white
// always goes out, with any other color. The other two come back.
const both = [0, 1];
const S = ['S1', 'S2'], T = ['T1', 'T2'], COLORS = ['h', 'r', 'b'];
const PAIR = { A: 'dark', B: 'brass' };
const cap = (str) => str[0].toUpperCase() + str.slice(1);
const nameOf = (w) => cap(WIRES[w].color);

function bottomPlans(o) {
  const out = `X.${o}`, back = COLORS.filter((c) => c !== o).map((c) => `X.${c}`);
  const list = [];
  for (const i of both) for (const j of both) for (const k of both) list.push([
    ...PLAN.B.filter(([, want]) => want !== 'TRV'),
    ['R.h@0', S[j], 'Black going upstairs comes off its brass screw and into an orange wire nut. It used to connect straight to this switch. Now it waits for a wire coming back from the chair.'],
    ['R.r@0', S[1 - j], 'Red going upstairs comes off its brass screw and into the other orange wire nut.'],
    ['X.g@0', 'GN', 'Bare copper from the new 14-4 joins the other grounds.'],
    [`${out}@0`, T[i], `${nameOf(out)} from the 14-4 goes on a brass screw. It carries a traveler out to the chair.`],
    ['X.w@0', T[1 - i], 'The white with black tape goes on the other brass screw. It is a traveler here, not a neutral, so it is re-marked. Keep it on the way out, never on the way back.'],
    [`${back[k]}@0`, S[j], `${nameOf(back[k])} from the 14-4 comes back from the chair. Join it to the black going upstairs.`],
    [`${back[1 - k]}@0`, S[1 - j], `${nameOf(back[1 - k])} from the 14-4 also comes back. Join it to the red going upstairs.`],
  ]);
  return list;
}
// A 4-way at the end of a 14-4: cable c into the box, from the switch called source.
function endPlans(box, c, o, source) {
  const out = `${c}.${o}`, back = COLORS.filter((x) => x !== o).map((x) => `${c}.${x}`);
  const list = [];
  for (const i of both) for (const j of both) for (const k of both) {
    const [O, K] = i ? ['B', 'A'] : ['A', 'B'];
    list.push([
      [`${c}.g@1`, 'GN', 'Bare copper from the 14-4 goes in the ground wire nut.'],
      [`P.${box}@1`, 'GRN', 'The bare pigtail goes on the green screw.'],
      [`${out}@1`, O + (1 + j), `${nameOf(out)} brings a traveler out from the ${source} switch. It goes on a ${PAIR[O]} screw.`],
      [`${c}.w@1`, O + (2 - j), `The taped white is the other wire coming out. It goes on the other ${PAIR[O]} screw, so the two stay together.`],
      [`${back[0]}@1`, K + (1 + k), `${nameOf(back[0])} carries a traveler back. It goes on a ${PAIR[K]} screw.`],
      [`${back[1]}@1`, K + (2 - k), `${nameOf(back[1])} is the other way back. It goes on the other ${PAIR[K]} screw.`],
    ]);
  }
  return list;
}
// The chair box once a second 14-4 (Y) carries on to the floor. The chair switch can come
// before the floor switch, as taught, or after it: the travelers don't care.
function middlePlans(o, y) {
  const xb = COLORS.filter((c) => c !== o).map((c) => `X.${c}`), yb = COLORS.filter((c) => c !== y).map((c) => `Y.${c}`);
  const xo = [`X.${o}`, 'X.w'], yo = [`Y.${y}`, 'Y.w'];
  const tape = (w) => (WIRES[w].taped ? 'The taped white' : nameOf(w));
  const list = [];
  for (const after of both) {
    const [onX, onY, nutX, nutY] = after ? [xb, yb, xo, yo] : [xo, yo, xb, yb];
    for (const i of both) for (const j of both) for (const k of both) for (const l of both) for (const m of both) {
      const [O, K] = i ? ['B', 'A'] : ['A', 'B'];
      list.push([
        ['X.g@1', 'GN', 'Bare copper from the bottom box goes in the ground wire nut.'],
        ['Y.g@0', 'GN', 'Bare copper from the new 14-4 joins the other grounds.'],
        ['P.M@1', 'GRN', 'The bare pigtail goes on the green screw.'],
        [`${nutX[0]}@1`, S[l], `${tape(nutX[0])} going to the bottom box comes off its screw and into an orange wire nut. Now it waits for a wire from the floor.`],
        [`${nutX[1]}@1`, S[1 - l], `${tape(nutX[1])} going to the bottom box comes off too, and into the other orange wire nut.`],
        [`${onX[0]}@1`, O + (1 + j), `${tape(onX[0])} from the bottom box goes on a ${PAIR[O]} screw.`],
        [`${onX[1]}@1`, O + (2 - j), `${tape(onX[1])} from the bottom box is its partner. It goes on the other ${PAIR[O]} screw.`],
        [`${onY[0]}@0`, K + (1 + k), `${tape(onY[0])} in the new 14-4 goes on a ${PAIR[K]} screw. It carries a traveler between here and the floor.`],
        [`${onY[1]}@0`, K + (2 - k), after ? `${tape(onY[1])} goes on the other ${PAIR[K]} screw.` : `The taped white goes on the other ${PAIR[K]} screw. It is a traveler on the way out, just like the one from the bottom box.`],
        [`${nutY[m]}@0`, S[l], `${tape(nutY[m])} in the new 14-4 connects back from the floor. Join it to the ${colorOf(nutX[0])} in the orange nut.`],
        [`${nutY[1 - m]}@0`, S[1 - l], `${tape(nutY[1 - m])} does the same. Join it to the ${colorOf(nutX[1])} in the other orange nut.`],
      ]);
    }
  }
  return list;
}
const LOOP = COLORS.map((o) => ({ B: bottomPlans(o), M: endPlans('M', 'X', o, 'bottom') }));
const FLOOR = COLORS.flatMap((o) => COLORS.map((y) => ({ B: bottomPlans(o), M: middlePlans(o, y), D: endPlans('D', 'Y', y, 'chair') })));

// The right answer closest to what the player has already done.
function loopPlan(s, box) {
  const now = {};
  for (const [e, term] of Object.entries(s.at)) now[e] = term?.slice(2);
  let best, top = -1;
  for (const v of s.lesson === 'floor' ? FLOOR : LOOP) {
    let sum = 0;
    const pick = {};
    for (const b of Object.keys(v)) {
      let most = -1;
      for (const p of v[b]) {
        let n = 0;
        for (const [e, want] of p) if (now[e] === want) n += 1;
        if (n > most) { most = n; pick[b] = p; }
      }
      sum += most;
    }
    if (sum > top) { top = sum; best = pick; }
  }
  return best[box];
}

// The plan for this game. Either cable may use either pair on a 4-way, so follow
// whichever way round the player has started.
function plan(s, box) {
  if (s.loop && box !== 'T') return loopPlan(s, box);
  if (box === 'T' && s.lesson === '4') return PLAN.T.map(([e, want, why]) => [e.replace('R.', 'U.'), want, why]);
  if (box !== 'M') return PLAN[box];
  const flip = (want) => ({ PA: 'PB', PB: 'PA' }[want] || want);
  const score = (f) => PLAN.M.filter(([e, want]) => want[0] === 'P' && termOk(s.at[e], f(want))).length;
  if (score(flip) <= score((w) => w)) return PLAN.M;
  const swap = { dark: 'brass', brass: 'dark' };
  return PLAN.M.map(([e, want, why]) => [e, flip(want), want[0] === 'P' ? why.replace(/dark|brass/g, (w) => swap[w]) : why]);
}

// lesson: '3' (both 3-ways), '4' (4-way in the run), 'loop' (4-way on one 14-4)
// or 'floor' (a second 4-way, on a 14-4 from the first)
function newGame(lesson = '3') {
  const four = lesson !== '3';
  const ends = { 3: ENDS3, 4: ENDS4, loop: ENDS1, floor: ENDS_FLOOR }[lesson];
  const s = {
    lesson, four, ends,
    loop: lesson === 'loop' || lesson === 'floor', // travelers detour through a 14-4
    boxes: Object.keys(ends),
    main: true,
    breakers: {
      1: { name: 'KITCHEN', rating: 20, on: true, tripped: false },
      2: { name: 'BASEMENT LIGHTS', rating: 15, on: true, tripped: false },
      3: { name: 'FURNACE', rating: 20, on: true, tripped: false },
    },
    placed: { B: false, M: false, D: false, T: false },
    pos: { B: 'down', M: 'down', D: 'down', T: 'down' },
    at: {}, // movable wire end -> terminal such as 'B.COM', or null when loose
    held: null, // a wire end, or 'SW' for a switch from the toolbox
    proved: false, // tested dead since the power was last on
    tests: {}, // 'updown', in box order, -> was the light on
    zaps: 0,
    trips: 0,
    shortSeen: false, // tripped, and no wire has moved since
  };
  for (const b of s.boxes) for (const e of ends[b]) s.at[e] = null;
  if (lesson === 'floor') { // so is the one-cable job
    const before = solved('loop');
    Object.assign(s.at, before.at);
    for (const b of before.boxes) s.placed[b] = true;
  } else if (four) for (const b of ['B', 'T']) { // the 3-way job is already done
    const screws = ['T1', 'T2'];
    s.placed[b] = true;
    for (const [e, want] of lesson === 'loop' ? PLAN[b] : plan(s, b)) s.at[e] = `${b}.${want === 'TRV' ? screws.shift() : want}`;
  }
  return s;
}

function nets(s, pos = s.pos) {
  const parent = {};
  const find = (x) => { parent[x] ??= x; return parent[x] === x ? x : (parent[x] = find(parent[x])); };
  const join = (a, b) => { parent[find(a)] = find(b); };
  for (const w of Object.keys(WIRES)) join(`${w}@0`, `${w}@1`);
  for (const [end, term] of Object.entries(s.at)) if (term) join(end, term);
  join('F.h@0', 'BRK2'); join('F.n@0', 'NBAR'); join('F.g@0', 'NBAR'); // bonded at the panel
  join('L.h@1', 'LAMP_H'); join('L.n@1', 'LAMP_N');
  join('P.B@0', 'B.GN'); join('P.T@0', 'T.GN'); join('P.M@0', 'M.GN'); join('P.D@0', 'D.GN');
  for (const b of ['B', 'T']) if (s.placed[b]) join(`${b}.COM`, `${b}.${pos[b] === 'up' ? 'T1' : 'T2'}`);
  for (const b of ['M', 'D']) if (s.placed[b]) { // straight through, or crossed over
    join(`${b}.A1`, `${b}.${pos[b] === 'up' ? 'B1' : 'B2'}`);
    join(`${b}.A2`, `${b}.${pos[b] === 'up' ? 'B2' : 'B1'}`);
  }
  return find;
}

const powered = (s) => s.main && s.breakers[2].on && !s.breakers[2].tripped;

function isHot(s, point) {
  if (!powered(s)) return false;
  const find = nets(s);
  const src = find('BRK2'), gnd = find('NBAR'), h = find('LAMP_H'), n = find('LAMP_N'), p = find(point);
  if (p === src) return true;
  if (p === gnd) return false;
  // A bulb with an open neutral passes the voltage straight through to its far side.
  return (h === src && p === n) || (n === src && p === h);
}

function litAt(s, pos) {
  const find = nets(s, pos);
  const src = find('BRK2'), gnd = find('NBAR'), h = find('LAMP_H'), n = find('LAMP_N');
  return src !== gnd && ((h === src && n === gnd) || (n === src && h === gnd));
}
const lit = (s) => powered(s) && litAt(s, s.pos);
const shorted = (s, pos = s.pos) => { const f = nets(s, pos); return f('BRK2') === f('NBAR'); };

// Every combination of switch positions, ordered so that each is one flip from the last.
const combos = (s) => Array.from({ length: 2 ** s.boxes.length }, (_, i) => {
  const gray = i ^ (i >> 1);
  return Object.fromEntries(s.boxes.map((b, k) => [b, (gray >> k) & 1 ? 'up' : 'down']));
});
const comboKey = (s, pos) => s.boxes.map((b) => pos[b]).join('');
const allPlaced = (s) => s.boxes.every((b) => s.placed[b]);
const allTested = (s) => Object.keys(s.tests).length === 2 ** s.boxes.length;

// Working means any switch, flipped from any position, changes the light.
function works(s) {
  if (!allPlaced(s)) return false;
  const at = (pos) => !shorted(s, pos) && litAt(s, pos);
  return combos(s).every((pos) => s.boxes.every((b) => at(pos) !== at({ ...pos, [b]: pos[b] === 'up' ? 'down' : 'up' })));
}

const termOk = (term, want) => !!term && (want === 'TRV' ? /\.T[12]$/.test(term) : want === 'PA' ? /\.A[12]$/.test(term) : want === 'PB' ? /\.B[12]$/.test(term) : term.endsWith(`.${want}`));
const attached = (s, box) => s.placed[box] && s.ends[box].every((e) => s.at[e]);

// First wire in the box that is missing or misplaced, or null when the box is right.
function nextMove(s, box) {
  for (const [end, want, why] of plan(s, box)) if (!termOk(s.at[end], want)) return { end, want, why };
  return null;
}

// What a teacher would write up, most important first.
function review(s) {
  const out = [];
  const plain = { COM: 'the black common screw', TRV: 'a brass screw', PA: 'a dark screw', PB: 'a brass screw', GRN: 'the green screw', NN: 'the neutral wire nut', GN: 'the ground wire nut' };
  const from = { F: 'from the panel', R: 'in the 3-wire cable', U: 'in the 3-wire cable', X: 'in the 14-4 cable', Y: 'in the 14-4 cable', L: 'going to the light', P: 'pigtail' };
  for (const box of s.boxes) {
    const steps = plan(s, box);
    const where = (end, want) => {
      if (want[0] !== 'S') return plain[want] || { T: 'a brass screw', A: 'a dark screw', B: 'a brass screw' }[want[0]];
      const mate = steps.find(([e, w]) => w === want && e !== end)[0];
      return `an orange wire nut, joined to the ${colorOf(mate)} wire ${{ X: box === 'M' ? 'from the bottom box' : 'in the 14-4', Y: 'going to the floor box', R: 'going upstairs' }[wireOf(mate)[0]]}`;
    };
    const src = box === 'M' ? { ...from, R: 'from the bottom box', U: 'going to the top box', ...(s.lesson === 'floor' ? { X: 'from the bottom box', Y: 'going to the floor box' } : {}) } : from;
    if (!s.placed[box]) { out.push({ box, end: null, text: `The ${BOX_NAME[box]} box has no switch yet.` }); continue; }
    const bad = steps.filter(([e, want]) => !termOk(s.at[e], want));
    const byImportance = { COM: 0, TRV: 1, PA: 1, PB: 1, NN: 2, GN: 3, GRN: 4 };
    bad.sort((a, b) => (byImportance[a[1]] ?? 1) - (byImportance[b[1]] ?? 1));
    for (const [end, want] of bad) {
      const w = WIRES[wireOf(end)];
      out.push({ box, end, text: `${cap(BOX_NAME[box])} box: the ${colorOf(end)} wire ${src[w.cable]} ${s.at[end] ? 'belongs on' : 'is loose. It goes on'} ${where(end, want)}.` });
    }
  }
  return out;
}

// ---------- actions: each changes s and returns the events it caused ----------

const say = (text, tone) => ({ type: 'say', text, tone });

function settle(s, ev) {
  if (powered(s)) s.proved = false;
  if (powered(s) && shorted(s)) {
    s.breakers[2].tripped = true;
    s.trips += 1;
    s.shortSeen = true;
    ev.push({ type: 'trip' }, say('BANG. The breaker tripped: the hot wire is touching neutral or ground somewhere.', 'bad'));
  }
  if (powered(s) && allPlaced(s)) s.tests[comboKey(s, s.pos)] = lit(s);
  return ev;
}

function zap(s, what) {
  s.zaps += 1;
  s.held = null;
  return [{ type: 'zap' }, say(`ZAP. ${what} That could kill you in a real house. Turn off the Basement Lights breaker first.`, 'bad')];
}

// Is it safe to put hands in this box? Returns blocking events, or null.
function unsafe(s, box) {
  if (s.ends[box].some((e) => isHot(s, e))) return zap(s, 'You put your fingers in a live box.');
  if (powered(s)) return [say('The Basement Lights breaker is on. Turn it off before you touch any wires.', 'bad')];
  if (!s.proved) return [say('The power should be off, but you haven\'t proved it. In the bottom box, put the voltage tester on the black wire from the panel.', 'bad')];
  return null;
}

function flipBreaker(s, n) {
  const b = s.breakers[n];
  const ev = [{ type: 'click', big: true }];
  if (b.tripped) {
    b.tripped = false; b.on = false;
    ev.push(say('You reset the tripped breaker to OFF. Find the short before you turn it back on.'));
  } else {
    b.on = !b.on;
    if (n !== 2 && !b.on) ev.push(say(`That was the ${b.name.toLowerCase()}. Read the labels.`, 'bad'));
    if (n === 2 && !b.on) ev.push(say('Basement Lights is off. In a real house, tape the breaker so nobody turns it back on.'));
  }
  return settle(s, ev);
}

function flipMain(s) {
  s.main = !s.main;
  return settle(s, [{ type: 'click', big: true }, say(s.main ? 'The whole house is back on.' : 'You turned off the whole house. It works, but you only need the Basement Lights breaker.')]);
}

function flipSwitch(s, box) {
  if (!s.placed[box]) return [];
  s.pos[box] = s.pos[box] === 'up' ? 'down' : 'up';
  return settle(s, [{ type: 'click' }]);
}

function testWire(s, end) {
  if (isHot(s, end)) return [{ type: 'beep' }, say(`BEEP. The ${colorOf(end)} wire is live. Don't touch it.`, 'bad')];
  if (end === 'F.h@1' && !powered(s)) {
    s.proved = true;
    return [{ type: 'quiet' }, say('Silent. The wire from the panel is dead, so it is safe to work.', 'good')];
  }
  return [{ type: 'quiet' }, say(end.startsWith('F.h') ? 'Silent.' : 'Silent, but don\'t trust that. A traveler goes quiet whenever its switch is set the other way, and this isn\'t the wire that brings the power in. Test the black wire from the panel, in the bottom box.')];
}

function grabSwitch(s) {
  s.held = 'SW';
  return [];
}
function placeSwitch(s, box) {
  s.held = null;
  if (s.placed[box]) return [say('This box already has a switch.')];
  const no = unsafe(s, box);
  if (no) return no;
  s.placed[box] = true;
  s.tests = {};
  return [{ type: 'screw' }, say(`The ${BOX_NAME[box]} switch is in.`, 'good')];
}

function grab(s, end) {
  const no = unsafe(s, boxOf(s, end));
  if (no) return no;
  s.held = end;
  if (s.at[end]) { s.at[end] = null; s.tests = {}; s.shortSeen = false; return [{ type: 'click' }]; }
  return [];
}
function drop(s) { s.held = null; return []; }

function attach(s, term) {
  const end = s.held;
  s.held = null;
  if (!end || end === 'SW' || term[0] !== boxOf(s, end)) return [];
  const kind = term.slice(2);
  if (SCREWS[term[0]].includes(kind)) {
    if (!s.placed[term[0]]) return [say('Put the switch in the box first.')];
    if (Object.values(s.at).includes(term)) return [say('That screw already has a wire. One wire per screw.', 'bad')];
  }
  s.at[end] = term;
  s.tests = {};
  s.shortSeen = false;
  return [{ type: 'screw' }];
}

// The finished job, wired by the same steps the guide teaches, with the light on.
function solved(lesson) {
  const s = newGame(lesson);
  flipBreaker(s, 2);
  testWire(s, 'F.h@1');
  for (const b of s.boxes) if (!s.placed[b]) placeSwitch(s, b);
  for (const b of s.boxes) {
    for (let m; (m = nextMove(s, b));) {
      const kinds = { TRV: ['T1', 'T2'], PA: ['A1', 'A2'], PB: ['B1', 'B2'] }[m.want] || [m.want];
      grab(s, m.end);
      attach(s, `${b}.${kinds.find((k) => !SCREWS[b].includes(k) || !Object.values(s.at).includes(`${b}.${k}`))}`);
    }
  }
  flipBreaker(s, 2);
  if (!lit(s)) flipSwitch(s, 'B');
  return s;
}

// Box fill for 14-gauge wire, 2 cubic inches a count: every wire that enters the box, one
// for all the grounds (up to four), two for the switch, one for any internal clamps.
// Pigtails start and end inside the box, so they are free.
function boxFill(s, box, clamps = false) {
  const wires = s.ends[box].filter((e) => WIRES[wireOf(e)].color !== 'bare').length;
  const count = wires + 1 + 2 + (clamps ? 1 : 0);
  return { wires, count, need: count * 2 };
}

return {
  boxFill, solved, WIRES, SCREWS, nutsOf, colorOf, BOX_NAME, plan, combos, comboKey, allPlaced, allTested, boxOf, wireOf, newGame, nets, powered, isHot, lit, shorted, works, termOk, attached, nextMove, review,
  flipBreaker, flipMain, flipSwitch, testWire, grabSwitch, placeSwitch, grab, drop, attach,
};
})();
if (typeof module !== 'undefined') module.exports = Engine;
