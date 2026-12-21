const $ = (id) => document.getElementById(id);
const svg = $('scene');
const E = Engine;

let s, view, tool, guide = true, xray, drag, showReview, finished;
let demo = null; // while the finished job is on show: the player's own work, to go back to

const progress = () => ({ s, view, tool, guide, xray, showReview, finished });

// Just-Do-It: show the finished job, then put the player's own work back.
function toggleDemo() {
  E.drop(s);
  if (demo) {
    ({ s, view, tool, guide, xray, showReview, finished } = demo);
    demo = null;
  } else {
    demo = progress();
    s = E.solved(s.lesson);
    view = 'stairs';
    tool = 'hand';
    xray = finished = true;
    showReview = false;
  }
  say('');
  render();
}

// Each lesson keeps its own progress while you look at the other one.
const saved = {};
function openLesson(which) {
  if (s) { E.drop(s); saved[s.lesson] = { ...progress(), demo }; }
  if (saved[which]) {
    ({ s, view, tool, guide, xray, showReview, finished, demo } = saved[which]);
    say('');
    render();
  } else reset(true, which);
}

function reset(guided, which = s.lesson) {
  s = E.newGame(which);
  guide = guided;
  view = 'stairs';
  tool = 'hand';
  xray = showReview = finished = false;
  drag = demo = null;
  say('');
  render();
}

function say(message, tone = '') {
  const el = $('say');
  el.textContent = message;
  el.className = tone;
  el.hidden = !message;
  clearTimeout(say.t);
  if (message) say.t = setTimeout(() => { el.hidden = true; }, Math.max(3500, message.length * 65));
}

function flash(cls) {
  document.body.classList.remove(cls);
  void document.body.offsetWidth;
  document.body.classList.add(cls);
}

function run(events) {
  for (const e of events) {
    if (e.type === 'say') say(e.text, e.tone);
    else if (e.type === 'click') sfx.click(e.big);
    else if (e.type === 'screw') sfx.screw();
    else if (e.type === 'beep') sfx.beep();
    else if (e.type === 'trip') { sfx.trip(); flash('spark'); }
    else if (e.type === 'zap') { sfx.zap(); flash('zapped'); }
  }
  render();
  if (!finished && E.allTested(s) && E.works(s) && !E.review(s).length) {
    finished = true;
    render();
    setTimeout(showDone, 900);
  }
}

// ---------- the lesson ----------

const STEPS3 = [
  ['off', 'Turn off the Basement Lights breaker'],
  ['prove', 'Prove the wires are dead'],
  ['place', 'Put a switch in each box'],
  ['B', 'Wire the bottom switch'],
  ['T', 'Wire the top switch'],
  ['on', 'Turn the breaker back on'],
  ['test', 'Test all four switch positions'],
];
const STEPS4 = [
  STEPS3[0],
  STEPS3[1],
  ['place', 'Put a 4-way switch in the chair box'],
  ['M', 'Wire the 4-way switch'],
  ['on', 'Turn the breaker back on'],
  ['test', 'Test all eight switch positions'],
];
const STEPS_LOOP = [
  STEPS3[0],
  STEPS3[1],
  STEPS4[2],
  ['B', 'Detour the travelers in the bottom box'],
  ['M', 'Wire the 4-way switch'],
  ['on', 'Turn the breaker back on'],
  ['test', 'Test all eight switch positions'],
];
const STEPS_FLOOR = [
  STEPS3[0],
  STEPS3[1],
  ['place', 'Put a 4-way switch in the floor box'],
  ['M', 'Send the travelers on from the chair box'],
  ['D', 'Wire the floor switch'],
  ['on', 'Turn the breaker back on'],
  ['test', 'Test all 16 switch positions'],
];

const boxDone = (b) => (guide ? s.placed[b] && !E.nextMove(s, b) : E.attached(s, b));
const tested = () => E.allTested(s);

function step() {
  if (finished) return 'done';
  const todo = s.boxes.find((b) => !boxDone(b));
  const wired = !todo;
  if (wired && s.breakers[2].tripped) return 'tripped';
  if (wired && !E.powered(s) && (s.shortSeen || tested())) return 'repair';
  if (wired) return !E.powered(s) ? 'on' : tested() ? 'fix' : 'test';
  if (E.powered(s) || (s.breakers[2].on && !s.breakers[2].tripped)) return 'off';
  if (!s.proved) return 'prove';
  return E.allPlaced(s) ? todo : 'place';
}

const TRAVELER = 'The two brass screws are the travelers. The black screw is the common.';
function lesson() {
  const st = step();
  const other = E.BOX_NAME[st];
  switch (st) {
    case 'off': return { target: view === 'panel' ? 'breaker' : 'panel', go: 'panel', html: s.lesson === 'floor'
      ? '<p>Three switches already work. One new <b>14-4 cable</b> runs from the chair box to a <b>new box in the floor</b>. The bottom and top boxes stay closed.</p><p>Go to the power panel and turn off <b>Basement Lights</b>.</p>'
      : s.lesson === 'loop'
      ? '<p>The two 3-ways already work, and the cable between them stays as it is. One new <b>14-4 cable</b> runs from the bottom box to a <b>new box by your chair</b>.</p><p>The bottom box is live. Go to the power panel and turn off <b>Basement Lights</b>.</p>'
      : s.four
      ? '<p>The 3-way switches are already wired. The cable between them now stops at a <b>new box by your chair</b>, so the light is out until you put a 4-way switch there.</p><p>That cable can be live. Go to the power panel and turn off <b>Basement Lights</b>.</p>'
      : '<p>There is live power in the bottom box. Go to the power panel and turn off <b>Basement Lights</b>.</p>' };
    case 'prove': return { target: 'B', go: 'B', tool: 'tester', end: 'F.h@1', html: `<p>Labels in panels are often wrong, so check. Pick up the <b>voltage tester</b> and touch the <b>black wire from the panel</b> in the bottom box.</p><p>${s.loop ? 'That wire is always live when the breaker is on, so it is the one to trust.' : s.four ? 'Test there because that wire is always live when the breaker is on. A traveler at the chair can be silent just because of how the bottom switch is set.' : 'With a real tester, try it on something you know is live first, so you know it works.'}</p>` };
    case 'place': return { target: view === 'stairs' ? 'boxes' : 'tray', tool: 'hand', go: view === 'stairs' || (E.BOX_NAME[view] && !s.placed[view]) ? null : 'stairs', html: s.lesson === 'floor'
      ? '<p>Drag the second 4-way switch into the box in the floor. It works just like the one by the chair: it swaps the travelers and passes them on.</p><p>A real one has to be <b>rated for floor use</b>.</p>'
      : s.four
      ? '<p>Drag the 4-way switch into the box by the chair. A 4-way has <b>two pairs of screws plus a green one</b>, and no common. It goes between the two 3-ways and swaps the travelers.</p>'
      : '<p>Drag a 3-way switch into each box. A 3-way has <b>three screws plus a green one</b>, and no ON or OFF printed on the handle.</p>' };
    case 'B': case 'M': case 'D': case 'T': {
      if (!guide) return { go: st, tool: 'hand', html: `<p>Wire the ${other} box. Drag every wire end to a screw or a wire nut.</p><p>${s.loop && st === 'B' ? 'The 3-way\'s brass screws feed two wires of the 14-4 going <b>out</b>. The other two come <b>back</b> and join the wires going upstairs in the orange nuts. Keep the taped white on the way out.' : s.lesson === 'floor' && st === 'M' ? 'The two wires going <b>back</b> to the bottom box come off the 4-way and into the orange nuts. Two wires of the new 14-4 take their screws and go <b>out</b> to the floor. The other two come back and join the orange nuts.' : s.loop && st === 'D' ? 'Put the two wires that come out from the chair switch on one color of screw, and the two that go back on the other.' : s.loop && st === 'M' ? 'Put the two wires that come out from the bottom switch on one color of screw, and the two that go back on the other.' : st === 'M' ? 'The dark screws are one pair and the brass screws are the other. Keep each cable\'s two travelers together on one pair.' : TRAVELER}</p>` };
      const m = E.nextMove(s, st);
      const kinds = { TRV: ['T1', 'T2'], PA: ['A1', 'A2'], PB: ['B1', 'B2'] }[m.want] || [m.want];
      const holder = (k) => (E.SCREWS[st].includes(k) ? Object.keys(s.at).find((e) => s.at[e] === `${st}.${k}` && e !== m.end) : null);
      const free = kinds.filter((k) => !holder(k));
      if (!free.length) {
        // Someone else is on that screw: the one that doesn't belong there has to come off.
        const squatter = kinds.map(holder).find((e) => !E.plan(s, st).some(([x, want]) => x === e && want === m.want));
        return { target: st, go: st, tool: 'hand', end: squatter, html: '<p>The highlighted wire is on the wrong screw. Drag it off into an empty part of the box.</p>' };
      }
      return { target: st, go: st, tool: 'hand', end: m.end, terms: free, html: `<p>${m.why}</p>` };
    }
    case 'on': return { target: view === 'panel' ? 'breaker' : 'panel', go: 'panel', html: '<p>Every wire is connected. In a real house you would now fold the wires in and screw on the cover plates.</p><p>Go turn <b>Basement Lights</b> back on.</p>' };
    case 'test': return { go: 'stairs', html: s.lesson === 'floor'
      ? '<p>Flip the four switches until all 16 positions are filled in. The light should change on <b>every</b> flip, including the one in the floor.</p><p>Turn on <b>See the wires in the wall</b> to follow the power out to the floor and back.</p>'
      : s.four
      ? '<p>Flip the three switches until all eight positions are filled in. The light should change on <b>every</b> flip, including the one by the chair.</p><p>Turn on <b>See the wires in the wall</b> to watch the 4-way swap the travelers.</p>'
      : '<p>Flip the switches at the top and bottom until all four positions are filled in. The light should change on <b>every</b> flip.</p><p>Turn on <b>See the wires in the wall</b> to watch the power switch from one traveler to the other.</p>' };
    case 'tripped': return { go: 'panel', html: '<p>The breaker tripped. The hot wire is touching a neutral or a ground.</p><p>Reset the breaker to OFF, then find the mistake.</p>' };
    case 'repair': return { html: `<p>${s.shortSeen ? 'There is still a short: the hot wire is touching a neutral or a ground.' : 'The wiring still needs a fix.'}</p><p>${s.proved ? 'The wires are proved dead. Use <b>Check my wiring</b> to see what to move.' : 'Before you touch anything, use the <b>voltage tester</b> on the black wire from the panel in the bottom box.'}</p>` };
    case 'fix': return { html: `<p>${E.works(s)
      ? 'The light works, but the wiring isn\'t right yet, and that can be dangerous.'
      : s.loop ? 'Some flips don\'t change the light. The usual cause is an <b>out wire and a back wire</b> sharing one color of screw at a 4-way.'
      : s.four ? 'Some flips don\'t change the light. The usual cause is a cable whose two travelers are on <b>different colors of screw</b> at the 4-way.'
      : 'That isn\'t working as a 3-way: some flips don\'t change the light. The usual cause is a <b>traveler and the common swapped</b>.'}</p><p>Turn the breaker off, prove it dead, and use <b>Check my wiring</b>.</p>` };
    default: if (demo) return { html: `<p><b>This is the finished job.</b> Flip any switch and the light changes. The yellow glow shows which wires are live.</p><p>Open a box to see how it's wired. When you're ready to try, press <b>Back to wiring</b>.</p>` };
      return { html: '<p><b>Done.</b> Flip the switches as much as you like, or practice again.</p>', again: true };
  }
}

// ---------- drawing ----------

let current = {};
function render() {
  const focus = document.activeElement?.dataset?.key;
  const l = current = lesson();
  const st = step();
  const cue = guide && !s.held;
  const wrong = showReview ? E.review(s) : [];
  svg.setAttribute('viewBox', VIEWBOX[view]);
  svg.innerHTML = VIEWS[view](s, {
    drag, xray,
    target: guide ? l.target : null,
    pulseEnd: cue && (l.tool !== 'tester' || tool === 'tester') && l.go === view ? l.end : null,
    pulseTerms: guide && l.go === view && l.terms && (!s.held || s.held === l.end) ? l.terms : [],
    wrong: wrong.map((r) => r.end),
  });
  svg.classList.toggle('dragging', !!s.held);
  svg.classList.toggle('tester', tool === 'tester');
  if (focus) svg.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });

  document.querySelectorAll('nav button').forEach((b) => {
    b.hidden = !!E.BOX_NAME[b.dataset.view] && !s.boxes.includes(b.dataset.view);
    b.classList.toggle('on', b.dataset.view === view);
    b.classList.toggle('next', guide && l.go === b.dataset.view);
  });
  document.querySelectorAll('[data-tool]').forEach((b) => {
    b.classList.toggle('on', b.dataset.tool === tool);
    b.classList.toggle('next', guide && l.tool === b.dataset.tool);
  });
  document.querySelectorAll('[data-lesson]').forEach((b) => {
    b.classList.toggle('on', b.dataset.lesson === s.lesson);
    b.setAttribute('aria-pressed', b.dataset.lesson === s.lesson);
  });
  $('xray').hidden = view !== 'stairs' || !s.boxes.every((b) => E.attached(s, b));
  $('xray').classList.toggle('on', xray);
  $('xray').setAttribute('aria-pressed', xray);
  $('demo').textContent = demo ? 'Back to wiring' : 'Just-Do-It';
  $('demo').classList.toggle('on', !!demo);
  $('guide').textContent = `Guide: ${guide ? 'on' : 'off'}`;
  $('guide').setAttribute('aria-pressed', guide);

  const STEPS = { 3: STEPS3, 4: STEPS4, loop: STEPS_LOOP, floor: STEPS_FLOOR }[s.lesson];
  const key = { tripped: 'on', repair: 'on', fix: 'test' }[st] || (s.lesson === '4' && E.BOX_NAME[st] ? 'M' : s.lesson === 'loop' && st === 'T' ? 'B' : s.lesson === 'floor' && (st === 'B' || st === 'T') ? 'M' : st);
  const idx = st === 'done' ? STEPS.length : STEPS.findIndex(([k]) => k === key);
  $('steps').innerHTML = STEPS.map(([, name], i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}">${name}</li>`).join('');
  const html = l.html + (l.again ? '<button data-again="0" class="primary">Again, without the guide</button>' : '');
  if ($('coach').dataset.html !== html) { $('coach').innerHTML = html; $('coach').dataset.html = html; }

  $('results').hidden = !['test', 'fix', 'repair', 'done'].includes(st) || (st === 'repair' && s.shortSeen);
  $('results').innerHTML = `<table><caption>Switch test</caption><tr>${s.boxes.map((b) => `<th>${{ B: 'Bottom', M: 'Chair', D: 'Floor', T: 'Top' }[b]}</th>`).join('')}<th>Light</th></tr>${
    E.combos(s).map((pos) => {
      const r = s.tests[E.comboKey(s, pos)];
      return `<tr class="${s.boxes.every((b) => s.pos[b] === pos[b]) ? 'here' : ''}">${s.boxes.map((b) => `<td>${pos[b]}</td>`).join('')}<td>${r === undefined ? 'not tested' : r ? 'ON' : 'off'}</td></tr>`;
    }).join('')}</table>`;
  $('check').hidden = finished || !E.allPlaced(s);
  $('review').hidden = !showReview;
  $('review').innerHTML = wrong.length ? wrong.map((r) => `<li>${r.text}</li>`).join('') : '<li>Every wire is in the right place.</li>';
}

function showDone() {
  const d = $('done');
  sfx.win();
  d.innerHTML = `<h2>${s.lesson === 'floor' ? 'Four switches, one light' : s.four ? 'Lights out from your chair' : 'It works from both ends'}</h2>
    <p>The light changes on every flip, from ${s.lesson === 'floor' ? 'the bottom, the top, the chair and the floor' : s.four ? 'the bottom, the top and the chair' : 'the bottom and the top'}. ${s.zaps ? `You were zapped ${s.zaps === 1 ? 'once' : `${s.zaps} times`}, so watch that breaker.` : 'No zaps.'} ${s.trips ? `The breaker tripped ${s.trips === 1 ? 'once' : `${s.trips} times`}.` : ''}</p>
    <h3>Take this to the real job</h3>
    <ul>${s.lesson === 'floor' ? `<li>Every extra switch is another 4-way in the travelers. This one repeated the one-cable trick, starting from the chair box.</li>
    <li><b>Use parts made for floors.</b> A normal wall switch and cover aren't made to be stepped on, spilled on or mopped. The switch, box and cover all need a floor rating, and a 4-way version may be hard to find.</li>
    <li><b>Is the floor concrete?</b> Ordinary indoor cable can't be buried in a slab. You'd typically need conduit with wire rated for wet locations.</li>
    <li><b>Check the box size.</b> With 14-gauge wire, the chair box now needs about 22 cubic inches, or 24 with internal clamps. Try <b>Box fill</b> in the schematic.</li>
    <li><b>Is there an easier way?</b> A smart switch with a wireless button or foot pedal needs no floor box at all.</li>` : s.lesson === 'loop' ? `<li>The cable between the two 3-ways was never cut. The travelers just take a detour to the chair and back.</li>
    <li><b>Check the box size.</b> With 14-gauge wire, the bottom box now needs about 24 cubic inches, or 26 with internal clamps. Many single boxes are smaller, so you may need a two-gang box. Try <b>Box fill</b> in the schematic.</li>
    <li><b>Re-mark the white.</b> It is a traveler here, so tape it at both ends and use it on the way out.</li>
    <li><b>Ask about a neutral at the chair.</b> This cable has no wire left for one. Newer codes often want one at a light switch, with exceptions. Your inspector can tell you.</li>` : s.four ? `<li>A 4-way always goes between two 3-ways, in the travelers. Want a fourth switch? Add another 4-way in the same run.</li>
    <li>Each cable\'s black and red stay together on one pair of screws. Which cable gets which pair doesn\'t matter.</li>
    <li>Brands mark the pairs differently, by color or by IN and OUT. Read the sheet that comes with the switch.</li>
    <li>The new box has to go in the run between the two 3-way boxes, with 14-3 cable on both sides.</li>` : `<li>The black screw is the common. One switch gets the hot from the panel there, and the other gets the wire to the light.</li>
    <li>The brass screws are the travelers. They only connect the two switches to each other, and it doesn't matter which is which.</li>
    <li>Go by screw color, not position. The two switches here had the common in different places.</li>
    <li>Replacing an old switch? Tag the wire on its common screw before you take anything off.</li>`}</ul>
    <button class="primary" data-again="0">Again, without the guide</button>${{ 3: '<button data-lesson="4">Next: add a 4-way by the chair</button>', 4: '<button data-lesson="loop">Next: do it with one new cable</button>', loop: '<button data-lesson="floor">Next: add a floor switch</button>', floor: '' }[s.lesson]}<button data-close="1">Keep playing with it</button>`;
  if (!d.open) d.showModal();
}

// ---------- input ----------

function point(ev) {
  const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return { x: p.x, y: p.y };
}
const pxToUnits = (px) => px / svg.getScreenCTM().a;
const near = (list, p, reach) => list.map(([id, [x, y]]) => [id, Math.hypot(x - p.x, y - p.y)]).filter(([, d]) => d <= reach).sort((a, b) => a[1] - b[1])[0]?.[0];
const inBox = () => !!E.BOX_NAME[view];

const endNear = (p) => near(s.ends[view].map((e) => [e, endPos(s, { drag: null }, view, e)]), p, Math.max(26, pxToUnits(20)));
const termNear = (p) => near([...(s.placed[view] ? E.SCREWS[view] : []), ...E.nutsOf(s, view)].map((k) => [`${view}.${k}`, termPos(s, view, k)]), p, 62)
  // The wires already in a nut hang below it, so accept a drop there too.
  || near(E.nutsOf(s, view).map((k) => [`${view}.${k}`, [termPos(s, view, k)[0], termPos(s, view, k)[1] + 50]]), p, 55);

function boxUnder(p) {
  if (view === 'stairs') return near(s.boxes.map((b) => [b, SCENE_BOX[b]]), p, 85);
  return inBox() && p.x < 620 ? view : null;
}

function release(p) {
  say('');
  if (s.held === 'SW') {
    const box = boxUnder(p);
    return run(box ? E.placeSwitch(s, box) : E.drop(s));
  }
  const term = termNear(p);
  run(term ? E.attach(s, term) : E.drop(s));
}

let down = null; // { x, y, moved } in screen pixels
svg.addEventListener('pointerdown', (ev) => {
  if (ev.button) return;
  ev.preventDefault();
  const p = point(ev);
  if (s.held) return release(p); // second tap of tap-then-tap
  const el = ev.target.closest('.hit');
  if (el?.dataset.sw && tool === 'hand') run(E.grabSwitch(s));
  else if (inBox()) {
    const end = endNear(p);
    if (end) run(tool === 'tester' ? E.testWire(s, end) : E.grab(s, end));
    else return el && use(el.dataset);
  } else return el && use(el.dataset);
  if (s.held) {
    down = { x: ev.clientX, y: ev.clientY, moved: false };
    svg.setPointerCapture(ev.pointerId);
  }
});
svg.addEventListener('pointermove', (ev) => {
  if (!down) return;
  if (!down.moved && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) < 7) return;
  down.moved = true;
  drag = point(ev);
  render();
});
svg.addEventListener('pointerup', (ev) => {
  if (!down) return;
  const { moved } = down;
  down = null;
  drag = null;
  if (moved) release(point(ev));
  else say(s.held === 'SW' ? 'Got the switch. Now tap a box.' : 'Got the wire. Now tap where it goes.');
});
svg.addEventListener('pointercancel', () => { if (down) { down = drag = null; run(E.drop(s)); } });

// Buttons in the drawing, for a click or a key press.
function use(d) {
  if (d.view) return go(d.view);
  if (d.breaker) return run(E.flipBreaker(s, +d.breaker));
  if (d.main) return run(E.flipMain(s));
  if (d.flip && s.held !== 'SW') return run(E.flipSwitch(s, d.flip));
  if (d.sw) return tool === 'hand' ? run(E.grabSwitch(s)) : say('Switch back to Hands to pick that up.');
  if (d.end) return run(tool === 'tester' ? E.testWire(s, d.end) : s.held ? E.drop(s) : E.grab(s, d.end));
  if (d.term) {
    if (s.held) return run(E.attach(s, d.term));
    if (tool === 'tester') return say('Touch the tester to the end of a wire.');
  }
}
svg.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && s.held) return run(E.drop(s));
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  const d = ev.target.dataset;
  if (!d?.key) return;
  ev.preventDefault();
  if (s.held === 'SW' && d.view && d.view !== 'panel') return run(E.placeSwitch(s, d.view));
  if (s.held === 'SW' && inBox()) return run(E.placeSwitch(s, view));
  use(d);
});

function go(v) {
  if (s.held) E.drop(s);
  view = v;
  say('');
  render();
}
document.querySelectorAll('nav button').forEach((b) => { b.onclick = () => go(b.dataset.view); });
document.querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => { E.drop(s); tool = b.dataset.tool; render(); }; });
$('xray').onclick = () => { xray = !xray; render(); };
$('demo').onclick = toggleDemo;

// The schematic flips its own finished copy of the job, never the player's.
let sketch = null;
// Box fill turns each box into a tank, so an overfull one spills.
const BOX_SIZES = [[18, 'one-gang'], [22.5, 'deep one-gang'], [34, 'two-gang']];
let filling = false, clamps = false, sizes;
const planSvg = $('schematic').querySelector('svg');
function drawPlan() {
  const focus = document.activeElement?.dataset?.key;
  planSvg.setAttribute('viewBox', `0 0 ${planSize(sketch.lesson).join(' ')}`);
  const fills = Object.fromEntries(sketch.boxes.map((b) => [b, E.boxFill(sketch, b, clamps)]));
  planSvg.innerHTML = schematic(sketch, filling ? Object.fromEntries(sketch.boxes.map((b) => [b, fills[b].need / sizes[b]])) : null);
  $('schematic').classList.toggle('filling', filling);
  $('fill').classList.toggle('on', filling);
  $('fill').setAttribute('aria-pressed', filling);
  $('tanks').hidden = !filling;
  $('planNote').hidden = filling;
  $('planIntro').innerHTML = filling ? 'Each box is a tank. More wires, more water. <b>Red and spilling</b> means the box is too small.'
    : "Press <b>Flip</b> on any switch and watch the power move. This won't change your own wiring.";
  if (!filling) return;
  const id = document.activeElement?.id;
  $('tanks').innerHTML = sketch.boxes.map((b) => {
    const f = fills[b], ok = f.need <= sizes[b], name = E.BOX_NAME[b];
    return `<section><h3>${name[0].toUpperCase()}${name.slice(1)} box <span class="${ok ? 'fits' : 'over'}">${ok ? 'Fits' : 'Too full'}: ${f.need} of ${sizes[b]} cu in</span></h3>
      <p>${f.wires} wires + 1 for the grounds + 2 for the switch${clamps ? ' + 1 for clamps' : ''} = ${f.count} × 2 cu in</p>
      <select id="size${b}" data-size="${b}" aria-label="Size of the ${name} box">${BOX_SIZES.map(([v, label]) => `<option value="${v}"${v === sizes[b] ? ' selected' : ''}>${v} cu in, ${label}</option>`).join('')}</select></section>`;
  }).join('') + `<label class="clamps"><input type="checkbox" id="clamps"${clamps ? ' checked' : ''}> The boxes have clamps inside</label>
    <p>This is for 14-gauge wire. Wire nuts and the short bare pigtails don't count. These sizes are examples: go by the number stamped in your box, and your local code.</p>`;
  if (id) $(id)?.focus({ preventScroll: true });
  planSvg.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
}
function flipPlan(ev) {
  const box = ev.target.dataset?.flip;
  if (!box) return;
  ev.preventDefault();
  E.flipSwitch(sketch, box);
  sfx.click();
  drawPlan();
}
$('plan').onclick = () => {
  if (sketch?.lesson !== s.lesson) {
    sketch = E.solved(s.lesson);
    sizes = { B: 18, M: 18, D: 18, T: 18 };
  }
  filling = false;
  $('schematicTitle').textContent = PLAN_NAME[s.lesson];
  $('schematicNote').textContent = PLAN_NOTE[s.lesson];
  drawPlan();
  $('schematic').showModal();
};
$('fill').onclick = () => { filling = !filling; drawPlan(); };
$('tanks').onchange = (ev) => {
  if (ev.target.id === 'clamps') clamps = ev.target.checked;
  else sizes[ev.target.dataset.size] = +ev.target.value;
  drawPlan();
};
$('planClose').onclick = () => $('schematic').close();
$('schematic').onclick = (ev) => { if (ev.target === $('schematic')) $('schematic').close(); };
planSvg.onclick = flipPlan;
planSvg.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') flipPlan(ev); };
$('guide').onclick = () => { guide = !guide; render(); };
$('check').onclick = () => { showReview = !showReview; render(); };
$('mute').onclick = () => { setMuted(!muted); $('mute').textContent = `Sound: ${muted ? 'off' : 'on'}`; $('mute').setAttribute('aria-pressed', muted); };
document.addEventListener('click', (ev) => {
  if (ev.target.dataset?.again) { $('done').close(); reset(false); }
  if (ev.target.dataset?.lesson) { $('done').close(); openLesson(ev.target.dataset.lesson); }
  if (ev.target.dataset?.close) $('done').close();
});

openLesson({ '#4way': '4', '#one-cable': 'loop', '#floor': 'floor' }[location.hash] || '3');
