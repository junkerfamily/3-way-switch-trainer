const $ = (id) => document.getElementById(id);
const svg = $('scene');
const E = Engine;

let s, view, tool, guide = true, xray, drag, showReview, finished;

function reset(guided) {
  s = E.newGame();
  guide = guided;
  view = 'stairs';
  tool = 'hand';
  xray = showReview = finished = false;
  drag = null;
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
  if (!finished && Object.keys(s.tests).length === 4 && E.works(s) && !E.review(s).length) {
    finished = true;
    render();
    setTimeout(showDone, 900);
  }
}

// ---------- the lesson ----------

const STEPS = [
  ['off', 'Turn off the Basement Lights breaker'],
  ['prove', 'Prove the wires are dead'],
  ['place', 'Put a switch in each box'],
  ['B', 'Wire the bottom switch'],
  ['T', 'Wire the top switch'],
  ['on', 'Turn the breaker back on'],
  ['test', 'Test all four switch positions'],
];

const boxDone = (b) => (guide ? s.placed[b] && !E.nextMove(s, b) : E.attached(s, b));
const tested = () => Object.keys(s.tests).length === 4;

function step() {
  if (finished) return 'done';
  const wired = boxDone('B') && boxDone('T');
  if (wired && s.breakers[2].tripped) return 'tripped';
  if (wired && !E.powered(s) && (s.shortSeen || tested())) return 'repair';
  if (wired) return !E.powered(s) ? 'on' : tested() ? 'fix' : 'test';
  if (E.powered(s) || (s.breakers[2].on && !s.breakers[2].tripped)) return 'off';
  if (!s.proved) return 'prove';
  if (!s.placed.B || !s.placed.T) return 'place';
  return boxDone('B') ? 'T' : 'B';
}

const TRAVELER = 'The two brass screws are the travelers. The black screw is the common.';
function lesson() {
  const st = step();
  const other = st === 'B' ? 'bottom' : 'top';
  switch (st) {
    case 'off': return { target: view === 'panel' ? 'breaker' : 'panel', go: 'panel', html: '<p>There is live power in the bottom box. Go to the power panel and turn off <b>Basement Lights</b>.</p>' };
    case 'prove': return { target: 'B', go: 'B', tool: 'tester', end: 'F.h@1', html: '<p>Labels in panels are often wrong, so check. Pick up the <b>voltage tester</b> and touch the <b>black wire from the panel</b> in the bottom box.</p><p>With a real tester, try it on something you know is live first, so you know it works.</p>' };
    case 'place': return { target: view === 'stairs' ? 'boxes' : 'tray', tool: 'hand', go: view === 'stairs' || (E.BOX_NAME[view] && !s.placed[view]) ? null : 'stairs', html: '<p>Drag a 3-way switch into each box. A 3-way has <b>three screws plus a green one</b>, and no ON or OFF printed on the handle.</p>' };
    case 'B': case 'T': {
      if (!guide) return { go: st, tool: 'hand', html: `<p>Wire the ${other} box. Drag every wire end to a screw or a wire nut.</p><p>${TRAVELER}</p>` };
      const m = E.nextMove(s, st);
      const kinds = m.want === 'TRV' ? ['T1', 'T2'] : [m.want];
      const holder = (k) => (E.SCREWS.includes(k) ? Object.keys(s.at).find((e) => s.at[e] === `${st}.${k}` && e !== m.end) : null);
      const free = kinds.filter((k) => !holder(k));
      if (!free.length) {
        // Someone else is on that screw: the one that doesn't belong there has to come off.
        const squatter = kinds.map(holder).find((e) => !E.PLAN[st].some(([x, want]) => x === e && want === m.want));
        return { target: st, go: st, tool: 'hand', end: squatter, html: '<p>The highlighted wire is on the wrong screw. Drag it off into an empty part of the box.</p>' };
      }
      return { target: st, go: st, tool: 'hand', end: m.end, terms: free, html: `<p>${m.why}</p>` };
    }
    case 'on': return { target: view === 'panel' ? 'breaker' : 'panel', go: 'panel', html: '<p>Every wire is connected. In a real house you would now fold the wires in and screw on the cover plates.</p><p>Go turn <b>Basement Lights</b> back on.</p>' };
    case 'test': return { go: 'stairs', html: '<p>Flip the switches at the top and bottom until all four positions are filled in. The light should change on <b>every</b> flip.</p><p>Turn on <b>See the wires in the wall</b> to watch the power switch from one traveler to the other.</p>' };
    case 'tripped': return { go: 'panel', html: '<p>The breaker tripped. The hot wire is touching a neutral or a ground.</p><p>Reset the breaker to OFF, then find the mistake.</p>' };
    case 'repair': return { html: `<p>${s.shortSeen ? 'There is still a short: the hot wire is touching a neutral or a ground.' : 'The wiring still needs a fix.'}</p><p>${s.proved ? 'The wires are proved dead. Use <b>Check my wiring</b> to see what to move.' : 'Before you touch anything, use the <b>voltage tester</b> on the black wire from the panel in the bottom box.'}</p>` };
    case 'fix': return { html: `<p>${E.works(s)
      ? 'The light works, but the wiring isn\'t right yet, and that can be dangerous.'
      : 'That isn\'t working as a 3-way: some flips don\'t change the light. The usual cause is a <b>traveler and the common swapped</b>.'}</p><p>Turn the breaker off, prove it dead, and use <b>Check my wiring</b>.</p>` };
    default: return { html: '<p><b>Done.</b> Flip the switches as much as you like, or practice again.</p>', again: true };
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
    b.classList.toggle('on', b.dataset.view === view);
    b.classList.toggle('next', guide && l.go === b.dataset.view);
  });
  document.querySelectorAll('[data-tool]').forEach((b) => {
    b.classList.toggle('on', b.dataset.tool === tool);
    b.classList.toggle('next', guide && l.tool === b.dataset.tool);
  });
  $('xray').hidden = view !== 'stairs' || !(E.attached(s, 'B') && E.attached(s, 'T'));
  $('xray').classList.toggle('on', xray);
  $('xray').setAttribute('aria-pressed', xray);
  $('guide').textContent = `Guide: ${guide ? 'on' : 'off'}`;
  $('guide').setAttribute('aria-pressed', guide);

  const idx = { tripped: 5, repair: 5, fix: 6, done: 7 }[st] ?? STEPS.findIndex(([k]) => k === st);
  $('steps').innerHTML = STEPS.map(([, name], i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}">${name}</li>`).join('');
  const html = l.html + (l.again ? '<button data-again="0" class="primary">Again, without the guide</button>' : '');
  if ($('coach').dataset.html !== html) { $('coach').innerHTML = html; $('coach').dataset.html = html; }

  $('results').hidden = !['test', 'fix', 'repair', 'done'].includes(st) || (st === 'repair' && s.shortSeen);
  $('results').innerHTML = `<table><caption>Switch test</caption><tr><th>Bottom</th><th>Top</th><th>Light</th></tr>${
    [['down', 'down'], ['up', 'down'], ['up', 'up'], ['down', 'up']].map(([b, t]) => {
      const r = s.tests[b + t];
      return `<tr class="${s.pos.B === b && s.pos.T === t ? 'here' : ''}"><td>${b}</td><td>${t}</td><td>${r === undefined ? 'not tested' : r ? 'ON' : 'off'}</td></tr>`;
    }).join('')}</table>`;
  $('check').hidden = finished || !s.placed.B || !s.placed.T;
  $('review').hidden = !showReview;
  $('review').innerHTML = wrong.length ? wrong.map((r) => `<li>${r.text}</li>`).join('') : '<li>Every wire is in the right place.</li>';
}

function showDone() {
  const d = $('done');
  sfx.win();
  d.innerHTML = `<h2>It works from both ends</h2>
    <p>The light changes on every flip, from the bottom and the top. ${s.zaps ? `You were zapped ${s.zaps === 1 ? 'once' : `${s.zaps} times`}, so watch that breaker.` : 'No zaps.'} ${s.trips ? `The breaker tripped ${s.trips === 1 ? 'once' : `${s.trips} times`}.` : ''}</p>
    <h3>Take this to the real job</h3>
    <ul><li>The black screw is the common. One switch gets the hot from the panel there, and the other gets the wire to the light.</li>
    <li>The brass screws are the travelers. They only connect the two switches to each other, and it doesn't matter which is which.</li>
    <li>Go by screw color, not position. The two switches here had the common in different places.</li>
    <li>Replacing an old switch? Tag the wire on its common screw before you take anything off.</li></ul>
    <button class="primary" data-again="0">Again, without the guide</button><button data-close="1">Keep playing with it</button>`;
  if (!d.open) d.showModal();
}

// ---------- input ----------

function point(ev) {
  const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return { x: p.x, y: p.y };
}
const pxToUnits = (px) => px / svg.getScreenCTM().a;
const near = (list, p, reach) => list.map(([id, [x, y]]) => [id, Math.hypot(x - p.x, y - p.y)]).filter(([, d]) => d <= reach).sort((a, b) => a[1] - b[1])[0]?.[0];
const inBox = () => view === 'B' || view === 'T';

const endNear = (p) => near(E.ENDS[view].map((e) => [e, endPos(s, { drag: null }, view, e)]), p, Math.max(26, pxToUnits(20)));
const termNear = (p) => near([...(s.placed[view] ? E.SCREWS : []), ...E.NUTS].map((k) => [`${view}.${k}`, termPos(view, k)]), p, 62)
  // The wires already in a nut hang below it, so accept a drop there too.
  || near(E.NUTS.map((k) => [`${view}.${k}`, [termPos(view, k)[0], termPos(view, k)[1] + 50]]), p, 55);

function boxUnder(p) {
  if (view === 'stairs') return near(['B', 'T'].map((b) => [b, SCENE_BOX[b]]), p, 85);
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
$('guide').onclick = () => { guide = !guide; render(); };
$('check').onclick = () => { showReview = !showReview; render(); };
$('mute').onclick = () => { setMuted(!muted); $('mute').textContent = `Sound: ${muted ? 'off' : 'on'}`; $('mute').setAttribute('aria-pressed', muted); };
document.addEventListener('click', (ev) => {
  if (ev.target.dataset?.again) { $('done').close(); reset(false); }
  if (ev.target.dataset?.close) $('done').close();
});

reset(true);
