// The electrical simulation, with no DOM. Same approach as Dead Circuit: every wire
// end and terminal is a node, connected nodes are merged into nets, and power is
// whatever shares a net with the panel bus.
//
//   panel --F (14/2)--> B: bottom box --R (14/3)--> T: top box --L (14/2)--> light

const Engine = (() => {
const WIRES = {
  'F.h': { color: 'black', cable: 'F' }, 'F.n': { color: 'white', cable: 'F' }, 'F.g': { color: 'bare', cable: 'F' },
  'R.h': { color: 'black', cable: 'R' }, 'R.r': { color: 'red', cable: 'R' }, 'R.n': { color: 'white', cable: 'R' }, 'R.g': { color: 'bare', cable: 'R' },
  'L.h': { color: 'black', cable: 'L' }, 'L.n': { color: 'white', cable: 'L' }, 'L.g': { color: 'bare', cable: 'L' },
  'P.B': { color: 'bare', cable: 'P' }, 'P.T': { color: 'bare', cable: 'P' },
};
// The wire ends the player can move, by box. Everything else is already connected.
const ENDS = {
  B: ['F.h@1', 'F.n@1', 'F.g@1', 'R.h@0', 'R.r@0', 'R.n@0', 'R.g@0', 'P.B@1'],
  T: ['L.h@0', 'L.n@0', 'L.g@0', 'R.h@1', 'R.r@1', 'R.n@1', 'R.g@1', 'P.T@1'],
};
const SCREWS = ['COM', 'T1', 'T2', 'GRN'];
const NUTS = ['NN', 'GN'];
const BOX_NAME = { B: 'bottom', T: 'top' };
const boxOf = (end) => (ENDS.B.includes(end) ? 'B' : 'T');
const wireOf = (end) => end.split('@')[0];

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
};

function newGame() {
  const s = {
    main: true,
    breakers: {
      1: { name: 'KITCHEN', rating: 20, on: true, tripped: false },
      2: { name: 'BASEMENT LIGHTS', rating: 15, on: true, tripped: false },
      3: { name: 'FURNACE', rating: 20, on: true, tripped: false },
    },
    placed: { B: false, T: false },
    pos: { B: 'down', T: 'down' },
    at: {}, // movable wire end -> terminal such as 'B.COM', or null when loose
    held: null, // a wire end, or 'SW' for a switch from the toolbox
    proved: false, // tested dead since the power was last on
    tests: {}, // 'updown' -> was the light on
    zaps: 0,
    trips: 0,
    shortSeen: false, // tripped, and no wire has moved since
  };
  for (const e of [...ENDS.B, ...ENDS.T]) s.at[e] = null;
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
  join('P.B@0', 'B.GN'); join('P.T@0', 'T.GN');
  for (const b of ['B', 'T']) if (s.placed[b]) join(`${b}.COM`, `${b}.${pos[b] === 'up' ? 'T1' : 'T2'}`);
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

// A proper 3-way pair: either switch, flipped from any position, changes the light.
function works(s) {
  if (!s.placed.B || !s.placed.T) return false;
  const at = (B, T) => !shorted(s, { B, T }) && litAt(s, { B, T });
  const uu = at('up', 'up'), dd = at('down', 'down'), ud = at('up', 'down'), du = at('down', 'up');
  return uu === dd && ud === du && uu !== ud;
}

const termOk = (term, want) => !!term && (want === 'TRV' ? /\.T[12]$/.test(term) : term.endsWith(`.${want}`));
const attached = (s, box) => s.placed[box] && ENDS[box].every((e) => s.at[e]);

// First wire in the box that is missing or misplaced, or null when the box is right.
function nextMove(s, box) {
  for (const [end, want, why] of PLAN[box]) if (!termOk(s.at[end], want)) return { end, want, why };
  return null;
}

// What a teacher would write up, most important first.
function review(s) {
  const out = [];
  const plain = { COM: 'the black common screw', TRV: 'a brass screw', GRN: 'the green screw', NN: 'the neutral wire nut', GN: 'the ground wire nut' };
  const from = { F: 'from the panel', R: 'in the 3-wire cable', L: 'going to the light', P: 'pigtail' };
  for (const box of ['B', 'T']) {
    if (!s.placed[box]) { out.push({ box, end: null, text: `The ${BOX_NAME[box]} box has no switch yet.` }); continue; }
    const bad = PLAN[box].filter(([e, want]) => !termOk(s.at[e], want));
    const byImportance = { COM: 0, TRV: 1, NN: 2, GN: 3, GRN: 4 };
    bad.sort((a, b) => byImportance[a[1]] - byImportance[b[1]]);
    for (const [end, want] of bad) {
      const w = WIRES[wireOf(end)];
      out.push({ box, end, text: `${box === 'B' ? 'Bottom' : 'Top'} box: the ${w.color} wire ${from[w.cable]} ${s.at[end] ? 'belongs on' : 'is loose. It goes on'} ${plain[want]}.` });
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
  if (powered(s) && s.placed.B && s.placed.T) s.tests[s.pos.B + s.pos.T] = lit(s);
  return ev;
}

function zap(s, what) {
  s.zaps += 1;
  s.held = null;
  return [{ type: 'zap' }, say(`ZAP. ${what} That could kill you in a real house. Turn off the Basement Lights breaker first.`, 'bad')];
}

// Is it safe to put hands in this box? Returns blocking events, or null.
function unsafe(s, box) {
  if (ENDS[box].some((e) => isHot(s, e))) return zap(s, 'You put your fingers in a live box.');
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
  if (isHot(s, end)) return [{ type: 'beep' }, say(`BEEP. The ${WIRES[wireOf(end)].color} wire is live. Don't touch it.`, 'bad')];
  if (end === 'F.h@1' && !powered(s)) {
    s.proved = true;
    return [{ type: 'quiet' }, say('Silent. The wire from the panel is dead, so it is safe to work.', 'good')];
  }
  return [{ type: 'quiet' }, say(end.startsWith('F.h') ? 'Silent.' : 'Silent, but this isn\'t the wire that brings the power in. Test the black wire from the panel, in the bottom box.')];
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
  const no = unsafe(s, boxOf(end));
  if (no) return no;
  s.held = end;
  if (s.at[end]) { s.at[end] = null; s.tests = {}; s.shortSeen = false; return [{ type: 'click' }]; }
  return [];
}
function drop(s) { s.held = null; return []; }

function attach(s, term) {
  const end = s.held;
  s.held = null;
  if (!end || end === 'SW' || term[0] !== boxOf(end)) return [];
  const kind = term.slice(2);
  if (SCREWS.includes(kind)) {
    if (!s.placed[term[0]]) return [say('Put the switch in the box first.')];
    if (Object.values(s.at).includes(term)) return [say('That screw already has a wire. One wire per screw.', 'bad')];
  }
  s.at[end] = term;
  s.tests = {};
  s.shortSeen = false;
  return [{ type: 'screw' }];
}

return {
  WIRES, ENDS, SCREWS, NUTS, PLAN, BOX_NAME, boxOf, wireOf, newGame, nets, powered, isHot, lit, shorted, works, termOk, attached, nextMove, review,
  flipBreaker, flipMain, flipSwitch, testWire, grabSwitch, placeSwitch, grab, drop, attach,
};
})();
if (typeof module !== 'undefined') module.exports = Engine;
