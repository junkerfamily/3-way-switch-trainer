// SVG drawings, built as strings from the game state.
const INK = { black: '#17181a', white: '#f3f0e4', red: '#d5342b', bare: '#d08a45', blue: '#1b3bb0' };
const SHEATH = { '14-2': '#f3f0e4', '14-3': '#8cc4ee', '14-4': '#cfaef0' };
const typeOf = (cable) => ({ R: '14-3', U: '14-3', X: '14-4', Y: '14-4' }[cable] || '14-2');
const VIEWBOX = { stairs: '0 0 1000 640', panel: '100 0 640 640', B: '0 0 760 640', M: '0 0 760 640', D: '0 0 760 640', T: '0 0 760 640' };

const text = (x, y, str, size = 16, fill = '#d9dce1', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${fill}">${str}</text>`;
const hot = (shape, attrs, key, aria, geo) => `<${shape} class="hit" tabindex="0" role="button" data-key="${key}" aria-label="${aria}" ${attrs} ${geo}/>`;

// Black tape on a white wire that carries a traveler. bands is a dash pattern, in percent of the wire.
const tape = (d, width, bands) => `<path d="${d}" pathLength="100" fill="none" stroke="${INK.black}" stroke-width="${width}" stroke-dasharray="${bands}"/>`;

// A switch drawn around 0,0. layout says where each screw sits: brands differ.
const SWITCH = {
  B: { T1: [-85, -80], T2: [85, -80], COM: [-85, 50], GRN: [85, 110] },
  M: { B1: [-85, -80], B2: [85, -80], A1: [-85, 50], A2: [85, 50], GRN: [85, 110] },
  T: { COM: [-85, -80], T1: [85, -80], T2: [85, 10], GRN: [85, 110] },
};
SWITCH.D = SWITCH.M;
const SCREW_INK = { COM: '#2b2a2c', T1: '#d9b04a', T2: '#d9b04a', GRN: '#3f9e5b', A1: '#2b2a2c', A2: '#2b2a2c', B1: '#d9b04a', B2: '#d9b04a' };
const SCREW_NAME = { COM: 'black common screw', T1: 'brass traveler screw', T2: 'brass traveler screw', GRN: 'green ground screw', A1: 'dark traveler screw', A2: 'dark traveler screw', B1: 'brass traveler screw', B2: 'brass traveler screw' };
// Printed on the switch body, so a wire on the screw never hides what it is.
const SCREW_MARK = { COM: ['COM'], T1: ['TRAV'], T2: ['TRAV'], GRN: ['GND'], A1: ['PAIR', '1'], A2: ['PAIR', '1'], B1: ['PAIR', '2'], B2: ['PAIR', '2'] };

function switchArt(box, pos = 'down') {
  const screws = Object.entries(SWITCH[box]).map(([k, [x, y]]) =>
    `<rect x="${x < 0 ? x - 23 : x - 32}" y="${y - 23}" width="55" height="46" rx="4" fill="${SCREW_INK[k]}" stroke="#0b1a28" stroke-width="2"/>
     <circle cx="${x}" cy="${y}" r="17" fill="${SCREW_INK[k]}" stroke="#e9ebee" stroke-width="2"/><path d="M${x - 9} ${y + 6}L${x + 9} ${y - 6}" stroke="${SCREW_INK[k] === '#2b2a2c' ? '#8b8f96' : '#23252a'}" stroke-width="4"/>`).join('');
  return `<rect x="-34" y="-180" width="68" height="360" rx="8" fill="#a7adb5" stroke="#4c5057" stroke-width="2"/>
    <circle cx="0" cy="-160" r="7" fill="#4c5057"/><circle cx="0" cy="160" r="7" fill="#4c5057"/>
    ${screws}<rect x="-62" y="-130" width="124" height="260" rx="8" fill="#ece7d8" stroke="#8e8a7c" stroke-width="2"/>
    <g font-weight="700">${Object.entries(SWITCH[box]).map(([k, [x, y]]) => SCREW_MARK[k].map((line, i, all) => text(x < 0 ? -42 : 42, y + 5 + (i - (all.length - 1) / 2) * 15, line, 14, '#2b2a2c')).join('')).join('')}</g>
    <rect x="-22" y="-52" width="44" height="104" rx="5" fill="#cfc9b8" stroke="#8e8a7c" stroke-width="2"/>
    <rect x="-14" y="${pos === 'up' ? -62 : -2}" width="28" height="64" rx="6" fill="#fffdf4" stroke="#6d6a5f" stroke-width="2"/>`;
}

const miniSwitch = (x, y, pos) => `<rect x="${x - 26}" y="${y - 40}" width="52" height="80" rx="5" fill="#f3efe2" stroke="#77736a" stroke-width="2"/>
  <rect x="${x - 8}" y="${y - 20}" width="16" height="40" rx="2" fill="#cfc9b8"/><rect x="${x - 6}" y="${pos === 'up' ? y - 24 : y}" width="12" height="24" rx="3" fill="#fff" stroke="#6d6a5f" stroke-width="1.5"/>`;

// ---------- stairs ----------
const SCENE_BOX = { B: [255, 400], M: [728, 462], D: [895, 460], T: [860, 130] };

function stairs(s, ui) {
  const on = Engine.lit(s);
  const wall = on ? '#cdb98e' : '#4a4b50', wallLow = on ? '#b7a47d' : '#3c3d42';
  const wood = on ? '#9b6a3c' : '#4a3a2c', edge = on ? '#c18d58' : '#66503b', under = on ? '#7d6a4c' : '#2c2d31';
  let steps = 'M330 580';
  for (let i = 0; i < 10; i++) steps += `V${552 - i * 28}H${374 + i * 44}`;
  const treads = Array.from({ length: 10 }, (_, i) => `<rect x="${324 + i * 44}" y="${548 - i * 28}" width="54" height="9" rx="2" fill="${edge}"/>`).join('');
  const box = (b) => {
    const [x, y] = SCENE_BOX[b];
    const name = { B: 'BOTTOM', M: 'CHAIR', D: 'FLOOR', T: 'TOP' }[b];
    if (!s.placed[b]) return `<rect x="${x - 28}" y="${y - 42}" width="56" height="84" rx="5" fill="#2f6ca3" stroke="#18395a" stroke-width="4"/>
      <path d="M${x - 12} ${y - 38}q-4 30 4 40M${x + 4} ${y - 38}q8 26 0 44" fill="none" stroke="#17181a" stroke-width="4"/><path d="M${x - 3} ${y + 38}q-6-20 2-30" fill="none" stroke="#f3f0e4" stroke-width="4"/>
      ${text(x, y - 54, `${name} BOX`, 17, on ? '#2b2008' : '#fff')}${hot('rect', `data-view="${b}"`, `v${b}`, `Open the ${name.toLowerCase()} box`, `x="${x - 40}" y="${y - 70}" width="80" height="124"`)}`;
    return `${miniSwitch(x, y, s.pos[b])}${text(x, y - 52, name, 17, on ? '#2b2008' : '#fff')}
      ${hot('rect', `data-flip="${b}"`, `f${b}`, `Flip the ${name.toLowerCase()} switch, now ${s.pos[b]}`, `x="${x - 40}" y="${y - 50}" width="80" height="94"`)}
      <rect x="${x - 40}" y="${y + 50}" width="80" height="30" rx="4" fill="#17181c" stroke="#8d9097"/>${text(x, y + 71, 'Open box', 17)}
      ${hot('rect', `data-view="${b}"`, `v${b}`, `Open the ${name.toLowerCase()} box`, `x="${x - 44}" y="${y + 46}" width="88" height="40"`)}`;
  };
  const left = s.boxes.filter((b) => !s.placed[b]).length;
  // The floor box takes the toolbox's usual spot, so there it goes on the wall instead.
  const tools = left ? `<g${s.lesson === 'floor' ? ' transform="translate(-730 -345)"' : ''}><rect x="815" y="400" width="165" height="200" rx="6" fill="#6b2620" stroke="#2f0f0c" stroke-width="4"/><path d="M860 400v-18h75v18" fill="none" stroke="#2f0f0c" stroke-width="8"/>
    ${text(897, 428, 'TOOLBOX', 17, '#fff')}${Array.from({ length: left }, (_, i) => miniSwitch(left === 1 ? 897 : 862 + i * 70, 488, 'down')).join('')}
    ${text(897, 560, s.four ? '4-way switch' : left === 2 ? '3-way switches' : '3-way switch', 17, '#fff')}${text(897, 582, s.four ? `Drag it to the ${s.lesson === 'floor' ? 'floor' : 'chair'} box` : 'Drag one to each box', 15, '#fff')}
    ${hot('rect', 'data-sw="1"', 'sw', `Pick up a ${s.four ? 4 : 3}-way switch`, 'x="815" y="395" width="165" height="205"')}</g>` : '';
  const pick = ui.target === 'boxes' ? s.boxes.filter((b) => !s.placed[b]).map((b) => `<rect class="pulse" x="${SCENE_BOX[b][0] - 36}" y="${SCENE_BOX[b][1] - 50}" width="72" height="100" rx="8"/>`).join('') : '';
  return `<defs><radialGradient id="glow"><stop offset="0" stop-color="#fff3c4" stop-opacity=".95"/><stop offset=".25" stop-color="#ffe9a3" stop-opacity=".45"/><stop offset="1" stop-color="#ffe9a3" stop-opacity="0"/></radialGradient></defs>
    <rect width="1000" height="640" fill="${wall}"/><path d="M0 470H300L760 200H1000V640H0Z" fill="${wallLow}" opacity=".5"/>
    <rect width="1000" height="22" fill="${under}"/>
    <path d="${steps}V640H330Z" fill="${wood}"/><path d="M770 300H1000V640H770Z" fill="${under}"/>
    <rect y="580" width="1000" height="60" fill="${under}"/><path d="M0 580H330" stroke="${edge}" stroke-width="6"/>${treads}<rect x="764" y="296" width="236" height="12" fill="${edge}"/>
    <path d="M330 440L770 160" stroke="${edge}" stroke-width="12" stroke-linecap="round"/><path d="M340 434V552M550 300V414M758 168V300" stroke="${edge}" stroke-width="7"/>
    ${s.lesson === 'floor' ? floorSpot(on, wallLow, edge) : ''}${s.four ? chair(on, wallLow, edge) : ''}
    ${on ? '<circle cx="560" cy="82" r="330" fill="url(#glow)"/>' : ''}
    ${wallRun(s, ui)}
    <path d="M560 22V52" stroke="#1d1e22" stroke-width="6"/><path d="M528 74Q560 32 592 74Z" fill="#2b2c31"/><circle cx="560" cy="84" r="20" fill="${on ? '#fff8d8' : '#77797f'}" stroke="#2b2c31" stroke-width="2"/>
    ${text(560, 134, on ? 'LIGHT IS ON' : 'LIGHT IS OFF', 18, on ? '#2b2008' : '#fff')}
    <rect x="50" y="330" width="110" height="170" rx="5" fill="#5b6068" stroke="#2a2d32" stroke-width="5"/>${text(105, 420, 'PANEL', 18, '#fff')}
    ${hot('rect', 'data-view="panel"', 'vp', 'Open the power panel', 'x="50" y="330" width="110" height="170"')}
    ${ui.target === 'panel' ? '<rect class="pulse" x="42" y="322" width="126" height="186" rx="8"/>' : ''}
    ${s.boxes.map(box).join('')}${tools}${pick}
    ${SCENE_BOX[ui.target] ? `<rect class="pulse" x="${SCENE_BOX[ui.target][0] - 46}" y="${SCENE_BOX[ui.target][1] + (s.placed[ui.target] ? 44 : -74)}" width="92" height="${s.placed[ui.target] ? 44 : 130}" rx="8"/>` : ''}
    ${ui.drag ? miniSwitch(ui.drag.x, ui.drag.y, 'down') : ''}`;
}

// The floor box is flat on the floor, so its switch is shown lifted out, seen from above.
function floorSpot(on, wall, edge) {
  return `<path d="M769 308H1000V580H769Z" fill="${wall}"/>
    <path d="M845 556L868 576H922L945 556Z" fill="${on ? '#8d7a57' : '#2c2d31'}"/><rect x="826" y="350" width="138" height="206" rx="10" fill="${on ? '#8d7a57' : '#2c2d31'}" stroke="${edge}" stroke-width="2" stroke-dasharray="7 5"/>
    ${text(895, 377, 'seen from above', 16, '#fff')}
    <rect x="866" y="575" width="58" height="9" rx="3" fill="#f3efe2" stroke="#77736a" stroke-width="2"/>`;
}

// The nook under the stairs, with somewhere to sit.
function chair(on, wall, edge) {
  const seat = on ? '#3f7d78' : '#2c4d4b', dark = on ? '#2f625e' : '#213b39';
  return `<path d="M401 580L770 345V580Z" fill="${wall}"/><path d="M401 580L770 345" stroke="${edge}" stroke-width="5"/>
    <path d="M588 566v14M668 566v14" stroke="${edge}" stroke-width="9"/>
    <path d="M572 500q0-14 15-14h14q14 0 14 14v66h-43z" fill="${dark}"/><rect x="584" y="528" width="98" height="24" rx="9" fill="${seat}"/>
    <rect x="576" y="546" width="108" height="24" rx="6" fill="${dark}"/><rect x="600" y="512" width="80" height="13" rx="6" fill="${dark}"/><path d="M668 522v28" stroke="${dark}" stroke-width="11"/>`;
}

// The cables inside the wall: dashed lines with their type, or, with the wall
// "opened", every conductor, where the live ones glow.
function wallRun(s, ui) {
  const fourteen4 = (c) => [[`${c}.h`, -20], [`${c}.r`, -10], [`${c}.b`, 0], [`${c}.w`, 10], [`${c}.g`, 20]];
  const run = {
    F: [['F.h', -9], ['F.n', 0], ['F.g', 9]],
    R: [['R.h', -17], ['R.r', -6], ['R.n', 5], ['R.g', 16]],
    ...(s.loop ? { X: fourteen4('X') } : {}),
    ...(s.lesson === 'floor' ? { Y: fourteen4('Y') } : {}),
    ...(s.lesson === '4' ? { U: [['U.h', -17], ['U.r', -6], ['U.n', 5], ['U.g', 16]] } : {}),
    L: [['L.h', -9], ['L.n', 0], ['L.g', 9]],
  };
  const path = {
    F: (o) => `M160 ${400 + o}H229`,
    U: (o) => `M754 ${462 + o}H${790 + o}V${130 + o}H834`,
    X: (o) => `M281 ${436 + o}H${322 - o}V${464 + o}H702`,
    Y: (o) => `M754 ${462 + o}H${796 - o}V${610 + o}H${895 + o}V586`,
    R: (o) => s.loop ? `M281 ${384 + o}H305L706 ${145 + o}H834` : s.four ? `M281 ${400 + o}H${310 - o}V${462 + o}H702` : `M281 ${400 + o}H305L706 ${145 + o}H834`,
    L: (o) => `M886 ${130 + o}H${945 - o}V${42 - o}H560`,
  };
  const type = typeOf;
  const tagAt = { F: [194, 400], X: [450, 464], Y: [846, 610], R: s.lesson === '4' ? [450, 462] : [505, 268], U: [790, 250], L: [730, 42] };
  const tags = Object.keys(run).map((c) => {
    const [x, y] = tagAt[c];
    return `<rect x="${x - 25}" y="${y - 13}" width="50" height="26" rx="4" fill="#17181c" stroke="${SHEATH[type(c)]}" stroke-width="2"/>${text(x, y + 6, type(c), 18, SHEATH[type(c)])}`;
  }).join('');
  const legend = (body) => `<g${s.lesson === 'floor' ? ' transform="translate(-40)"' : ''}><rect x="180" y="592" width="610" height="36" rx="4" fill="#17181c"/>${body}</g>`;

  if (!ui.xray) {
    return Object.keys(run).map((c) => `<path d="${path[c](0)}" fill="none" stroke="#17181c" stroke-opacity=".55" stroke-width="11" stroke-dasharray="16 9"/><path d="${path[c](0)}" fill="none" stroke="${SHEATH[type(c)]}" stroke-width="6" stroke-dasharray="16 9"/>`).join('') + tags
      + legend(`<path d="M194 610H235" stroke="#fff" stroke-width="6" stroke-dasharray="16 9"/>${text(248, 616, s.loop ? 'In the wall:  14-2 = black, white, bare.  14-3 adds red.  14-4 adds red and blue.' : 'Cable in the wall.  14-2 = black, white, bare.  14-3 = the same plus red.', 18, '#fff', 'start')}`);
  }
  // Glows first, so one wire's glow never covers its neighbor.
  const wires = Object.entries(run).flatMap(([c, list]) => list.map(([w, o]) => ({ d: path[c](o), color: INK[Engine.WIRES[w].color], taped: Engine.WIRES[w].taped, live: Engine.isHot(s, `${w}@0`) })));
  return wires.filter((w) => w.live).map((w) => `<path d="${w.d}" fill="none" stroke="#ffd21f" stroke-width="12" stroke-linejoin="round"/>`).join('')
    + wires.map((w) => `${w.live ? '' : `<path d="${w.d}" fill="none" stroke="#777b83" stroke-width="6"/>`}<path d="${w.d}" fill="none" stroke="${w.color}" stroke-width="4"/>${w.taped ? tape(w.d, 5, '0 3 4 86 4 100') : ''}`).join('') + tags
    + legend(`<path d="M194 610H235" stroke="#ffd21f" stroke-width="11"/><path d="M194 610H235" stroke="#17181a" stroke-width="4"/>${text(248, 616, 'Yellow glow = this wire is live right now', 18, '#fff', 'start')}`);
}

// ---------- power panel, from Dead Circuit, with its cover left on ----------
function breaker(n, b) {
  const y = 170 + (n - 1) * 100;
  const x = b.tripped ? 507 : b.on ? 544 : 470;
  return `<rect x="225" y="${y + 18}" width="180" height="54" rx="3" fill="#f0ecdc"/>${text(315, y + 51, b.name, 18, '#17181a')}
    <rect x="420" y="${y}" width="190" height="90" rx="6" fill="#141518" stroke="#44474d"/><rect x="426" y="${y + 6}" width="178" height="78" rx="5" fill="#26282d"/>
    <rect x="465" y="${y + 26}" width="120" height="38" rx="4" fill="#0c0d0f"/><rect x="${x - 3}" y="${y + 22}" width="40" height="46" rx="5" fill="${b.tripped ? '#ff8066' : '#d9dce1'}" stroke="#000"/>
    ${text(525, y + 20, b.rating, 16)}${text(445, y + 51, 'OFF', 15)}${text(594, y + 51, 'ON', 14)}${b.tripped ? text(525, y + 80, 'TRIPPED', 14, '#ff8066') : ''}
    ${hot('rect', `data-breaker="${n}"`, `br${n}`, `${b.name} breaker, ${b.tripped ? 'tripped' : b.on ? 'on' : 'off'}`, `x="420" y="${y}" width="190" height="90"`)}`;
}
function panel(s, ui) {
  return `<rect width="1000" height="640" fill="#3a3b40"/><path d="M420 0V30M460 0V30" stroke="#111" stroke-width="22"/>
    <rect x="190" y="18" width="460" height="600" rx="10" fill="#5b6068" stroke="#2d3035" stroke-width="10"/><rect x="208" y="36" width="424" height="564" fill="#6b7078"/>
    ${text(315, 125, 'MAIN', 20, '#fff')}<rect x="450" y="85" width="140" height="62" rx="6" fill="#1b1c20"/><rect x="${s.main ? 538 : 468}" y="93" width="34" height="46" rx="5" fill="#c9352c"/>
    ${text(520, 122, '100', 18)}${text(520, 76, s.main ? 'ON' : 'OFF', 17, '#fff')}
    ${hot('rect', 'data-main="1"', 'main', `Main breaker, ${s.main ? 'on' : 'off'}`, 'x="450" y="85" width="140" height="62"')}
    ${[1, 2, 3].map((n) => breaker(n, s.breakers[n])).join('')}
    ${text(420, 530, 'Leave this cover on.', 20, '#fff')}${text(420, 556, 'The wires behind it stay live even with the main off.', 17, '#fff')}
    ${ui.target === 'breaker' ? '<rect class="pulse" x="414" y="264" width="202" height="102" rx="9"/>' : ''}`;
}

// ---------- a switch box, close up ----------
const MID = [330, 330];
const NUT_POS = { NN: [120, 330], GN: [540, 330] };
// The one-cable lesson needs two more splices in the bottom box.
const NUT_POS_LOOP = { S1: [112, 235], S2: [548, 235], NN: [112, 400], GN: [548, 400] };
const isNut = (kind) => kind in NUT_POS_LOOP;
const crowded = (s, box) => s.loop && (box === 'B' || (box === 'M' && s.lesson === 'floor')); // two cables at the bottom
const nutPos = (s, box, kind) => (crowded(s, box) ? NUT_POS_LOOP : NUT_POS)[kind];
const NUT_LAND = [[-30, 50], [30, 50], [0, 64], [-30, 84], [30, 84], [0, 98], [-58, 66], [58, 66]];
// Where each loose end hangs, by cable position and color.
const REST = {
  top: { black: [140, 150], red: [230, 128], white: [430, 128], bare: [525, 150] },
  bottom: { black: [140, 520], red: [230, 545], white: [430, 545], bare: [530, 535], blue: [280, 530] },
  feed: { black: [90, 525], white: [155, 550], bare: [220, 530] },
  loopLeft: { black: [82, 525], red: [124, 550], blue: [166, 526], white: [208, 550], bare: [250, 526] },
  loop: { black: [290, 535], red: [350, 550], blue: [410, 530], white: [475, 550], bare: [560, 540] },
};
// Where each cable comes through the box wall.
const cableX = (s, box, cable) => (crowded(s, box) ? (box === 'M' ? { X: 190, Y: 430 } : { F: 190, X: 430 })[cable] : null) ?? 330;
const restKey = (s, box, cable) => (crowded(s, box) ? (box === 'M' ? { X: 'loopLeft', Y: 'loop' } : { F: 'feed', X: 'loop' })[cable] : null) ?? cableSide(s, box, cable);
const cableSide = (s, box, cable) => ({
  B: { F: 'bottom', X: 'bottom', R: 'top' },
  D: { Y: 'bottom' },
  M: { X: 'bottom', Y: 'bottom', R: 'bottom', U: 'top' },
  T: { [s.lesson === '4' ? 'U' : 'R']: 'bottom', L: 'top' },
}[box][cable]);
const cableLabel = (s, box, cable) => {
  if (cable === 'Y') return box === 'M' ? '14-4 to the floor box' : '14-4 cable, from the chair box';
  if (cable === 'X' && crowded(s, box) && box === 'M') return '14-4 from the bottom';
  if (cable === 'X') return box === 'B' ? '14-4 to the chair box' : '14-4 cable, from the bottom box';
  if (crowded(s, box) && cable === 'F') return '14-2 from the panel';
  if (cable === 'F') return '14-2 cable from the panel';
  if (cable === 'L') return '14-2 cable to the light';
  return `14-3 cable, ${{ B: s.lesson === '4' ? 'to the chair box' : 'to the top box', M: cable === 'R' ? 'from the bottom box' : 'to the top box', T: s.lesson === '4' ? 'from the chair box' : 'from the bottom box' }[box]}`;
};

function termPos(s, box, kind) {
  if (isNut(kind)) return nutPos(s, box, kind);
  const [x, y] = SWITCH[box][kind];
  return [MID[0] + x, MID[1] + y];
}
// Where a wire end is drawn right now.
function endPos(s, ui, box, end) {
  if (ui.drag && s.held === end) return [ui.drag.x, ui.drag.y];
  const term = s.at[end];
  if (term) {
    const kind = term.slice(2);
    const [x, y] = termPos(s, box, kind);
    if (!isNut(kind)) return [x, y];
    const n = s.ends[box].filter((e) => s.at[e] === term).indexOf(end);
    return [x + NUT_LAND[n][0], y + NUT_LAND[n][1]];
  }
  const w = Engine.WIRES[Engine.wireOf(end)];
  return w.cable === 'P' ? (crowded(s, box) ? [585, 490] : [575, 455]) : REST[restKey(s, box, w.cable)][w.color];
}

function boxView(box) {
  return (s, ui) => {
    let lines = '', tips = '';
    for (const end of s.ends[box]) {
      const w = Engine.WIRES[Engine.wireOf(end)];
      const [x, y] = endPos(s, ui, box, end);
      const kind = s.at[end]?.slice(2);
      const top = cableSide(s, box, w.cable) === 'top';
      let d;
      if (w.cable === 'P') {
        const [gx, gy] = nutPos(s, box, 'GN');
        d = `M${gx} ${gy + 42}C${gx} ${Math.max(y, gy + 70)} ${(x + gx) / 2} ${y + 30} ${x} ${y}`;
      }
      else {
        const ex = cableX(s, box, w.cable) + { black: -15, red: -7, blue: 0, white: 7, bare: 15 }[w.color], ey = top ? 74 : 586;
        const c2 = !kind ? [x, y + (top ? -40 : 40)] : isNut(kind) ? [x + (x < 330 ? -30 : 30), y + 70] : [x + (x < 330 ? -80 : 80), y];
        d = `M${ex} ${ey}C${ex + (x - ex) * 0.5} ${top ? ey + 45 : ey - 45} ${c2[0]} ${c2[1]} ${x} ${y}`;
      }
      lines += `<path d="${d}" fill="none" stroke="${w.color === 'blue' ? '#e4ecff' : '#0b1a28'}" stroke-opacity=".6" stroke-width="13"/><path d="${d}" fill="none" stroke="${INK[w.color]}" stroke-width="8"/>${w.taped ? tape(d, 10, '0 24 11 31 11 100') : ''}`;
      const held = s.held === end;
      const wrong = ui.wrong.includes(end);
      tips += `<circle cx="${x}" cy="${y}" r="13" fill="${INK[w.color]}" stroke="${held ? '#ffd21f' : w.taped ? '#17181a' : w.color === 'black' || w.color === 'blue' ? '#cfd6de' : '#0b1a28'}" stroke-width="${held || w.taped ? 5 : 2}"/><circle cx="${x}" cy="${y}" r="5.5" fill="#d08a45" stroke="#0b1a28"/>
        ${wrong ? `<circle cx="${x}" cy="${y}" r="23" fill="none" stroke="#ff8066" stroke-width="5" stroke-dasharray="7 5"/>` : ''}
        ${ui.pulseEnd === end || held ? `<circle class="pulse" cx="${x}" cy="${y}" r="22"/>` : ''}
        ${hot('circle', `data-end="${end}"`, end, `${Engine.colorOf(end)} wire, ${w.cable === 'P' ? 'ground pigtail' : cableLabel(s, box, w.cable)}${kind ? ', connected' : ', loose'}`, `cx="${x}" cy="${y}" r="26"`)}`;
    }
    const nut = (k) => {
      const [x, y] = nutPos(s, box, k);
      const [fill, ridge, name, aria] = { GN: ['#3f9e5b', '#266b3a', 'Ground nut', 'Ground wire nut'], NN: ['#e6e2d4', '#a5a193', 'Wire nut', 'Wire nut for neutrals'] }[k] || ['#e8842a', '#9c5212', 'Traveler nut', 'Orange wire nut for a traveler'];
      return `<path d="M${x - 26} ${y + 38}L${x - 15} ${y - 28}Q${x} ${y - 40} ${x + 15} ${y - 28}L${x + 26} ${y + 38}Z" fill="${fill}" stroke="${ridge}" stroke-width="2"/><path d="M${x - 8} ${y - 25}L${x - 13} ${y + 33}M${x + 8} ${y - 25}L${x + 13} ${y + 33}" stroke="${ridge}" stroke-width="3"/>
        ${text(x, y - 50, name, 18, '#fff')}
        ${hot('rect', `data-term="${box}.${k}"`, k, aria, `x="${x - 42}" y="${y - 45}" width="84" height="90"`)}`;
    };
    const screwHits = s.placed[box] ? Object.keys(SWITCH[box]).map((k) => {
      const [x, y] = termPos(s, box, k);
      return hot('circle', `data-term="${box}.${k}"`, k, SCREW_NAME[k], `cx="${x}" cy="${y}" r="28"`);
    }).join('') : '';
    const cable = (c, top) => `<rect x="${cableX(s, box, c) - 22}" y="${top ? 0 : 585}" width="44" height="${top ? 76 : 55}" fill="${SHEATH[typeOf(c)]}" stroke="#23252a" stroke-width="2"/>${text(cableX(s, box, c) + 36, top ? 32 : 630, cableLabel(s, box, c), 19, '#fff', 'start')}`;
    const cables = [...new Set(s.ends[box].map((e) => Engine.WIRES[Engine.wireOf(e)].cable))].filter((c) => c !== 'P');
    const fourWay = !!SWITCH[box].A1;
    const legend = (fourWay ? [['A1', 'Pair 1'], ['B1', 'Pair 2'], ['GRN', 'Ground']] : [['COM', 'Common'], ['T1', 'Traveler'], ['GRN', 'Ground']]).map(([k, name], i) => `<rect x="668" y="${198 + i * 85}" width="44" height="44" rx="4" fill="${SCREW_INK[k]}" stroke="#0b1a28" stroke-width="2"/><circle cx="690" cy="${220 + i * 85}" r="15" fill="${SCREW_INK[k]}" stroke="#e9ebee" stroke-width="2"/>${text(690, 262 + i * 85, name, 18)}`).join('');
    const side = s.placed[box] ? `${text(690, 180, 'SCREWS', 18, '#a9adb5')}${legend}`
      : `<g transform="translate(690 330) scale(.62)">${switchArt(box)}</g>${text(690, 178, 'Drag me into', 17, '#fff')}${text(690, 198, 'the box', 17, '#fff')}${hot('rect', 'data-sw="1"', 'sw', `Pick up the ${fourWay ? 4 : 3}-way switch`, 'x="630" y="160" width="125" height="300"')}${ui.target === 'tray' ? '<rect class="pulse" x="628" y="158" width="126" height="302" rx="8"/>' : ''}`;
    const targets = ui.pulseTerms.map((k) => { const [x, y] = termPos(s, box, k); return isNut(k) ? `<rect class="pulse" x="${x - 34}" y="${y - 45}" width="68" height="90" rx="10"/>` : `<circle class="pulse" cx="${x}" cy="${y}" r="26"/>`; }).join('');
    return `<rect width="760" height="640" fill="#3a3b40"/>
      <rect x="40" y="55" width="580" height="550" rx="16" fill="#2f6ca3" stroke="#18395a" stroke-width="12"/><rect x="62" y="77" width="536" height="506" rx="8" fill="#4d86b8"/>
      ${s.placed[box] ? '' : `<rect x="245" y="155" width="170" height="350" rx="10" fill="none" stroke="#dbe9f5" stroke-width="3" stroke-dasharray="10 9"/>${text(330, 335, 'Switch goes here', 19, '#fff')}`}
      ${cables.map((c) => cable(c, cableSide(s, box, c) === 'top')).join('')}
      <g pointer-events="none">${lines}</g>
      ${s.placed[box] ? `<g transform="translate(${MID})">${switchArt(box, s.pos[box])}</g>${hot('rect', `data-flip="${box}"`, 'flip', `Flip this switch, now ${s.pos[box]}`, 'x="268" y="200" width="124" height="260"')}` : ''}
      ${Engine.nutsOf(s, box).map(nut).join('')}${screwHits}${targets}${tips}${side}
      ${ui.drag && s.held === 'SW' ? `<g transform="translate(${ui.drag.x} ${ui.drag.y}) scale(.8)" opacity=".9">${switchArt(box)}</g>` : ''}`;
  };
}

const VIEWS = { stairs, panel, B: boxView('B'), M: boxView('M'), D: boxView('D'), T: boxView('T') };
