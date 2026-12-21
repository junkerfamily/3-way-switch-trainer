// The one-cable 4-way as a flat schematic, laid out like the staircase scene: bottom box
// lower left, chair box lower right, top box and light above. st is a finished game from
// Engine.solved('loop'), so the live wires and the light come from the same simulation.
function schematic(st) {
  const ink = '#17324d';
  const label = (x, y, str, size = 18, anchor = 'start', extra = '') => text(x, y, str, size, ink, anchor).replace('<text', `<text ${extra}`);
  const live = (end) => Engine.isHot(st, end);
  const line = (d, color, isLive) => ({ d, color, isLive });
  const wire = (end, d) => line(d, INK[Engine.WIRES[Engine.wireOf(end)].color], live(end));
  const at = {
    B: { COM: [110, 535], T1: [195, 515], T2: [195, 555] },
    M: { A1: [490, 490], A2: [555, 490], B1: [490, 430], B2: [555, 430] },
    T: { T1: [130, 195], T2: [200, 195], COM: [165, 140] },
  };
  const blade = (box, from, to) => line(`M${at[box][from]}L${at[box][to]}`, '#7b8794', live({ B: 'F.h@1', M: from === 'A1' ? 'X.h@1' : 'X.w@1', T: 'L.h@0' }[box]));
  const throwOf = (box) => (st.pos[box] === 'up' ? 'T1' : 'T2');
  const up = st.pos.M === 'up';
  const lines = [
    wire('F.n@0', 'M60 650V75H545V152H528'),
    wire('F.h@0', 'M85 650V535H110'),
    wire('X.h@0', 'M195 515H490V490'),
    wire('X.w@0', 'M195 555H555V490'),
    wire('X.r@0', 'M490 430V405H130'),
    wire('X.b@0', 'M555 430V375H200'),
    wire('R.h@0', 'M130 405V195'),
    wire('R.r@0', 'M200 375V195'),
    wire('L.h@0', 'M165 140V112H500V124'),
    blade('B', 'COM', throwOf('B')),
    blade('T', 'COM', throwOf('T')),
    blade('M', 'A1', up ? 'B1' : 'B2'),
    blade('M', 'A2', up ? 'B2' : 'B1'),
  ];
  const box = (x, y, w, h, name) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#eef4fa" stroke="${ink}" stroke-width="2.5"/>${label(x + w - 10, y + 22, name, 18, 'end', 'font-weight="700"')}`;
  const cable = (x, y, w, h, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${color}" stroke="${ink}" stroke-dasharray="7 5"/>`;
  const screw = ([x, y], fill) => `<circle cx="${x}" cy="${y}" r="7" fill="${fill}" stroke="${ink}" stroke-width="2"/>`;
  const nut = (x, y, fill = '#e8842a', edge = '#8a4a10') => `<circle cx="${x}" cy="${y}" r="9" fill="${fill}" stroke="${edge}" stroke-width="2"/>`;
  const tap = (b, x, y, w, h) => hot('rect', `data-flip="${b}"`, `flip-${b}`, `${Engine.BOX_NAME[b]} switch, ${st.pos[b]}. Flip it`, `x="${x}" y="${y}" width="${w}" height="${h}" rx="8"`);
  const on = Engine.lit(st);
  const brass = '#d9b04a', dark = '#33363c';
  return `<rect width="600" height="700" rx="6" fill="#c3d3e3"/>
    ${box(35, 45, 285, 180, 'TOP BOX')}${box(35, 335, 285, 250, '')}${box(425, 335, 160, 250, '')}
    ${cable(45, 238, 170, 84, SHEATH['14-3'])}${cable(333, 358, 80, 214, SHEATH['14-4'])}${cable(345, 60, 80, 66, SHEATH['14-2'])}${cable(45, 596, 55, 44, SHEATH['14-2'])}
    ${lines.filter((l) => l.isLive).map((l) => `<path d="${l.d}" fill="none" stroke="#ffcf0a" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
    ${lines.map((l) => `<path d="${l.d}" fill="none" stroke="${ink}" stroke-width="6.5" stroke-linejoin="round"/><path d="${l.d}" fill="none" stroke="${l.color}" stroke-width="4.5" stroke-linejoin="round"/>`).join('')}
    <path d="M222 555h16M532 555h16" stroke="#17181a" stroke-width="7"/>
    ${nut(130, 405)}${nut(200, 375)}${nut(60, 460, '#e6e2d4', ink)}${nut(60, 100, '#e6e2d4', ink)}
    ${screw(at.B.COM, dark)}${screw(at.B.T1, brass)}${screw(at.B.T2, brass)}
    ${screw(at.M.A1, dark)}${screw(at.M.A2, dark)}${screw(at.M.B1, brass)}${screw(at.M.B2, brass)}
    ${screw(at.T.T1, brass)}${screw(at.T.T2, brass)}${screw(at.T.COM, dark)}
    <circle cx="500" cy="152" r="28" fill="${on ? '#ffe36b' : '#8d98a5'}" stroke="${ink}" stroke-width="3"/><path d="M481 133L519 171M519 133L481 171" stroke="${ink}" stroke-width="2.5"/>
    ${label(500, 206, on ? 'LIGHT IS ON' : 'LIGHT IS OFF', 18, 'middle', 'font-weight="700"')}
    ${label(180, 145, 'common')}${label(214, 201, 'travelers')}
    ${label(226, 274, '14-3 up the stairs')}${label(226, 296, 'Already there. Not cut.')}
    ${label(212, 445, 'BOTTOM BOX', 18, 'middle', 'font-weight="700"')}${label(216, 398, 'wire nuts', 16)}
    ${label(100, 568, 'common')}${label(74, 466, 'neutral', 16)}${label(74, 106, 'neutral', 16)}
    ${label(150, 508, '3-way', 16, 'middle')}${label(136, 172, '3-way', 16, 'end')}${label(523, 541, '4-way', 16, 'middle')}
    ${label(435, 361, 'CHAIR BOX', 18, 'start', 'font-weight="700"')}
    ${label(373, 440, '← back', 18, 'middle')}${label(373, 466, '14-4', 20, 'middle', 'font-weight="700"')}${label(373, 492, 'out →', 18, 'middle')}
    ${label(385, 98, '14-2', 18, 'middle', 'font-weight="700"')}${label(110, 624, '14-2')}
    <rect x="35" y="650" width="130" height="40" rx="5" fill="#5d646e" stroke="${ink}" stroke-width="2.5"/>${text(100, 676, 'PANEL', 18, '#fff')}
    <path d="M190 670H226" stroke="#ffcf0a" stroke-width="15" stroke-linecap="round"/><path d="M190 670H226" stroke="#17181a" stroke-width="4.5"/>${label(244, 676, 'Yellow glow = live right now')}
    ${tap('B', 82, 492, 134, 86)}${tap('M', 468, 412, 110, 98)}${tap('T', 92, 122, 128, 92)}`;
}
