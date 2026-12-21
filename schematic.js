// Each lesson's finished wiring as a flat schematic, laid out like the staircase scene:
// bottom box lower left, chair box lower right, top box and light above. st is a finished
// game from Engine.solved(), so the live wires and the light come from the same simulation.
const PLAN_NAME = { 3: '3-way switches', 4: '4-way in the middle of the run', loop: '4-way on one cable', floor: 'A second 4-way, in the floor' };
const planSize = (lesson) => (lesson === 'floor' ? [700, 880] : [600, 700]);
const PLAN_NOTE = {
  3: '',
  4: ' The 4-way only touches the travelers. The neutral passes through the chair box in a wire nut.',
  loop: " The white in the 14-4 has black tape because it's a traveler, not a neutral.",
  floor: " The whites in both 14-4 cables have black tape because they're travelers, not neutrals.",
};

// tanks: how full each box is, as need / size, or null to leave the boxes empty.
function schematic(st, tanks = null) {
  const ink = '#17324d', brass = '#d9b04a', dark = '#33363c';
  const label = (x, y, str, size = 18, anchor = 'start', extra = '') => text(x, y, str, size, ink, anchor).replace('<text', `<text ${extra}`);
  const bold = (x, y, str, anchor = 'middle', size = 18) => label(x, y, str, size, anchor, 'font-weight="700"');
  const water = (full, x, y, w, h) => {
    const over = full > 1;
    const step = w / 8, level = over ? y - 6 : y + h * (1 - full * 0.97);
    const waves = Array.from({ length: 4 }, () => `q${step / 2} -8 ${step} 0t${step} 0`).join('');
    const drops = over ? [[x - 7, y + 14, 5], [x - 9, y + 38, 3.5], [x + w + 7, y + 22, 5], [x + w + 9, y + 46, 3.5]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="#e8604c"/>`).join('') : '';
    return `<path class="water" d="M${x} ${level}${waves}V${y + h - 8}a8 8 0 0 1 -8 8H${x + 8}a8 8 0 0 1 -8 -8Z" fill="${over ? '#f0998b' : '#8fc7f2'}"/>${drops}`;
  };
  const box = (id, x, y, w, h) => {
    const edge = (fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${ink}" stroke-width="2.5"/>`;
    return edge('#eef4fa') + (tanks ? water(tanks[id], x, y, w, h) + edge('none') : '');
  };
  const cable = (type, x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${SHEATH[type]}" stroke="${ink}" stroke-dasharray="7 5"/>`;
  const nut = (x, y, fill = '#e8842a', edge = '#8a4a10') => `<circle cx="${x}" cy="${y}" r="9" fill="${fill}" stroke="${edge}" stroke-width="2"/>`;
  const neutral = (x, y) => nut(x, y, '#e6e2d4', ink);

  const side = { COM: [110, 535], T1: [195, 515], T2: [195, 555] };
  const chairSw = { A1: [490, 490], A2: [555, 490], B1: [490, 430], B2: [555, 430] };
  const top = { T1: [130, 195], T2: [200, 195], COM: [165, 140] };
  const feed = { 'F.h@0': 'M85 650V535H110' };
  // at: the screws. wires: one end of each wire, and its path. nuts and marks sit on top of
  // the wires. tap: the switch itself, which flips
  // when clicked. flip: where its Flip button goes.
  const L = {
    3: {
      at: { B: { COM: [165, 490], T1: [130, 430], T2: [200, 430] }, T: top },
      wires: { 'F.n@0': 'M60 650V75H545V152H528', 'F.h@0': 'M85 650V535H165V490', 'R.h@0': 'M130 430V195', 'R.r@0': 'M200 430V195' },
      under: box('B', 35, 335, 285, 250) + cable('14-3', 45, 238, 170, 84),
      over: neutral(60, 380)
        + label(226, 274, '14-3 up the stairs') + label(226, 296, 'Black and red are the travelers')
        + bold(310, 357, 'BOTTOM BOX', 'end') + label(180, 502, 'common') + label(214, 436, 'travelers') + label(134, 472, '3-way', 16, 'end')
        + label(345, 420, 'One traveler is live at a time.') + label(345, 446, 'The light is on when both') + label(345, 470, 'switches pick the live one.'),
      tap: { B: [92, 414, 128, 92] },
      flip: { B: [236, 449] },
    },
    4: {
      at: { B: side, M: chairSw, T: top },
      wires: {
        'F.n@0': 'M60 650V460H445V310H60V75H545V152H528', ...feed,
        'R.h@0': 'M195 515H490V490', 'R.r@0': 'M195 555H555V490',
        'U.h@0': 'M490 430V290H130V195', 'U.r@0': 'M555 430V270H200V195',
      },
      under: box('B', 35, 335, 285, 250) + box('M', 425, 335, 160, 295) + cable('14-3', 333, 435, 80, 136) + cable('14-3', 240, 234, 170, 88),
      over: neutral(60, 460) + neutral(445, 460)
        + bold(178, 390, 'BOTTOM BOX') + bold(505, 620, 'CHAIR BOX') + bold(373, 494, '14-3', 'middle', 20) + bold(325, 254, '14-3')
        + label(100, 568, 'common') + label(150, 508, '3-way', 16, 'middle') + label(523, 541, '4-way', 16, 'middle'),
      tap: { B: [82, 492, 134, 86], M: [468, 412, 110, 98] },
      flip: { B: [236, 469], M: [487, 566] },
    },
    loop: {
      at: { B: side, M: chairSw, T: top },
      wires: {
        'F.n@0': 'M60 650V75H545V152H528', ...feed,
        'X.h@0': 'M195 515H490V490', 'X.w@0': 'M195 555H555V490', 'X.r@0': 'M490 430V405H130', 'X.b@0': 'M555 430V375H200',
        'R.h@0': 'M130 405V195', 'R.r@0': 'M200 375V195',
      },
      under: box('B', 35, 335, 285, 250) + box('M', 425, 335, 160, 272) + cable('14-3', 45, 238, 170, 84) + cable('14-4', 333, 358, 80, 214),
      over: '<path d="M222 555h16M532 555h16" stroke="#17181a" stroke-width="7"/>' + nut(130, 405) + nut(200, 375) + neutral(60, 460)
        + label(226, 274, '14-3 up the stairs') + label(226, 296, 'Already there. Not cut.')
        + bold(212, 445, 'BOTTOM BOX') + bold(435, 361, 'CHAIR BOX', 'start') + label(216, 398, 'wire nuts', 16)
        + label(373, 440, '← back', 18, 'middle') + bold(373, 466, '14-4', 'middle', 20) + label(373, 492, 'out →', 18, 'middle')
        + label(100, 568, 'common') + label(150, 508, '3-way', 16, 'middle') + label(523, 541, '4-way', 16, 'middle'),
      tap: { B: [82, 492, 134, 86], M: [468, 412, 110, 98] },
      flip: { B: [236, 469], M: [487, 566] },
    },
    floor: {
      at: {
        B: side, T: top,
        M: { A1: [465, 515], A2: [465, 555], B1: [530, 515], B2: [530, 555] },
        D: { A1: [575, 740], A2: [530, 740], B1: [575, 800], B2: [530, 800] },
      },
      wires: {
        'F.n@0': 'M60 650V75H545V152H528', ...feed,
        'X.h@0': 'M195 515H465', 'X.w@0': 'M195 555H465', 'X.r@0': 'M620 405H130', 'X.b@0': 'M660 375H200',
        'Y.h@0': 'M530 515H575V740', 'Y.w@0': 'M530 555V740', 'Y.r@0': 'M620 405V826H575V800', 'Y.b@0': 'M660 375V850H530V800',
        'R.h@0': 'M130 405V195', 'R.r@0': 'M200 375V195',
      },
      under: box('B', 35, 335, 285, 250) + box('M', 425, 335, 260, 260) + box('D', 425, 676, 260, 190)
        + cable('14-3', 45, 238, 170, 84) + cable('14-4', 333, 358, 80, 214) + cable('14-4', 512, 606, 166, 58),
      over: '<path d="M222 555h16M430 555h16M530 572v16M530 700v16" stroke="#17181a" stroke-width="7"/>'
        + nut(130, 405) + nut(200, 375) + nut(620, 405) + nut(660, 375) + neutral(60, 460)
        + label(226, 274, '14-3 up the stairs') + label(226, 296, 'Still not cut')
        + bold(212, 445, 'BOTTOM BOX') + bold(435, 361, 'CHAIR BOX', 'start') + bold(435, 704, 'FLOOR', 'start')
        + label(373, 440, '← back', 18, 'middle') + bold(373, 466, '14-4', 'middle', 20) + label(373, 492, 'out →', 18, 'middle')
        + bold(500, 641, '14-4', 'end', 20)
        + label(100, 568, 'common') + label(150, 508, '3-way', 16, 'middle') + label(497, 502, '4-way', 16, 'middle') + label(516, 776, '4-way', 16, 'end'),
      tap: { B: [82, 492, 134, 86], M: [448, 484, 98, 90], D: [476, 724, 116, 92] },
      flip: { B: [236, 469], M: [462, 430], D: [436, 824] },
    },
  }[st.lesson];

  const lines = Object.entries({ ...L.wires, 'L.h@0': 'M165 140V112H500V124' })
    .map(([end, d]) => ({ d, color: INK[Engine.WIRES[Engine.wireOf(end)].color], live: Engine.isHot(st, end) }));
  const blade = (b, from, to) => lines.push({ d: `M${L.at[b][from]}L${L.at[b][to]}`, color: '#7b8794', live: Engine.isHot(st, `${b}.${from}`) });
  for (const b of ['B', 'T']) blade(b, 'COM', st.pos[b] === 'up' ? 'T1' : 'T2');
  for (const b of ['M', 'D']) if (L.at[b]) {
    blade(b, 'A1', st.pos[b] === 'up' ? 'B1' : 'B2');
    blade(b, 'A2', st.pos[b] === 'up' ? 'B2' : 'B1');
  }
  const screws = Object.values(L.at).flatMap((sw) => Object.entries(sw))
    .map(([k, [x, y]]) => `<circle cx="${x}" cy="${y}" r="7" fill="${k === 'COM' || k[0] === 'A' ? dark : brass}" stroke="${ink}" stroke-width="2"/>`).join('');
  const taps = Object.entries({ ...L.tap, T: [92, 122, 128, 92] })
    .map(([b, [x, y, w, h]]) => `<rect class="tap" data-flip="${b}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`).join('')
    + Object.entries({ ...L.flip, T: [244, 126] }).map(([b, [x, y]]) => {
      const pill = `x="${x}" y="${y}" width="70" height="32" rx="16"`;
      return `<rect ${pill} fill="#1f5f99" stroke="${ink}" stroke-width="2"/>${text(x + 35, y + 22, 'Flip', 18, '#fff')}${hot('rect', `data-flip="${b}"`, `flip-${b}`, `Flip the ${Engine.BOX_NAME[b]} switch, now ${st.pos[b]}`, pill)}`;
    }).join('');
  const on = Engine.lit(st);
  return `<rect width="${planSize(st.lesson)[0]}" height="${planSize(st.lesson)[1]}" rx="6" fill="#c3d3e3"/>
    ${box('T', 35, 45, 285, 180)}${L.under}${cable('14-2', 345, 60, 80, 66)}${cable('14-2', 45, 596, 55, 44)}
    ${lines.filter((l) => l.live).map((l) => `<path d="${l.d}" fill="none" stroke="#ffcf0a" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
    ${lines.map((l) => `<path d="${l.d}" fill="none" stroke="${ink}" stroke-width="6.5" stroke-linejoin="round"/><path d="${l.d}" fill="none" stroke="${l.color}" stroke-width="4.5" stroke-linejoin="round"/>`).join('')}
    ${neutral(60, 100)}${L.over}${screws}
    <circle cx="500" cy="152" r="28" fill="${on ? '#ffe36b' : '#8d98a5'}" stroke="${ink}" stroke-width="3"/><path d="M481 133L519 171M519 133L481 171" stroke="${ink}" stroke-width="2.5"/>
    ${bold(500, 206, on ? 'LIGHT IS ON' : 'LIGHT IS OFF')}
    ${bold(310, 67, 'TOP BOX', 'end')}${label(180, 145, 'common')}${label(214, 201, 'travelers')}${label(136, 172, '3-way', 16, 'end')}
    ${label(74, 106, 'neutral', 16)}${label(74, { 3: 386, 4: 448, loop: 466, floor: 466 }[st.lesson], 'neutral', 16)}
    ${bold(385, 98, '14-2')}${label(110, 624, '14-2')}
    <rect x="35" y="650" width="130" height="40" rx="5" fill="#5d646e" stroke="${ink}" stroke-width="2.5"/>${text(100, 676, 'PANEL', 18, '#fff')}
    <path d="M190 670H226" stroke="#ffcf0a" stroke-width="15" stroke-linecap="round"/><path d="M190 670H226" stroke="#17181a" stroke-width="4.5"/>${label(244, 676, st.lesson === 'floor' ? 'Yellow glow = live' : 'Yellow glow = live right now')}
    ${taps}`;
}
