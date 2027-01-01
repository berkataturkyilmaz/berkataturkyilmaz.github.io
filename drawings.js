// Dimensions, levels and names drawn over the rendered plans, sections and views.
// Units are centimetres; 0,0 is the top left corner of the stand.
(() => {
  const line = (x1, y1, x2, y2, c = '') => `<path class="${c}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
  const text = (x, y, s, c = '', r = 0) => `<text class="${c}" transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''}">${say(s)}</text>`;

  // a chain of dimensions along the top (y < 0) or the left side
  function chain(parts, at, side, k = 1) {
    let out = '', p = 0;
    parts = parts.map(n => n * k);
    const tick = v => side ? line(at - 7, v + 7, at + 7, v - 7) : line(v - 7, at + 7, v + 7, at - 7);
    const total = parts.reduce((a, b) => a + b, 0);
    out += side ? line(at, 0, at, total) : line(0, at, total, at);
    out += tick(0);
    for (const n of parts) {
      const m = p + n / 2, label = Math.round(n / k * 10) / 10; p += n;
      out += tick(p);
      // the two 20 cm walls are too thin for their number, so it steps outwards
      out += side ? text(at - (n < 30 ? 25 : 9), m, label, n < 30 ? 'fine' : '', -90) : text(m, at - (n < 30 ? 27 : 9), label, n < 30 ? 'fine' : '');
    }
    return out;
  }
  const level = (x, y, s) => `${line(x - 34, y, x + 74, y)}<path class="solid" d="M${x} ${y - 2}l-9 -13h18z"/>${text(x + 14, y - 7, s, 'start')}`;
  const cutMark = (x, y, dx, dy, s) => `${line(x, y, x + dx * 60, y + dy * 60, 'dash')}${text(x + dx * -18, y + dy * -18 + 7, s, 'mark')}`;
  const spot = (x, y, s) => `<g class="on"><circle cx="${x}" cy="${y}" r="8"/>${line(x - 17, y, x + 17, y)}${line(x, y - 17, x, y + 17)}${text(x + 22, y - 6, s, 'start')}</g>`;
  const enter = (x, y, r) => `<path d="M-14 -18L0 0L-14 18" transform="translate(${x} ${y}) rotate(${r})"/>`;
  const arrow = (x1, x2, y, s) => `<g class="on">${line(x1, y, x2, y)}<path d="M${x2 + (x2 < x1 ? 12 : -12)} ${y - 8}L${x2} ${y}L${x2 + (x2 < x1 ? 12 : -12)} ${y + 8}"/>${text((x1 + x2) / 2, y - 10, s)}</g>`;

  // the hall floor: a thin slab over diagonal hatching that fades out, and a metre scale under the building
  function floor(name, span, y) {
    const k = span === 900 ? 3 : 1, big = k > 1 ? 1.5 : 1, step = 13 * big, h = 34 * big, slab = 4 * big, top = y + slab;
    let out = `<defs><pattern id="sl-${name}" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="translate(0 ${top}) rotate(45)"><rect width="${1.3 * big}" height="${step}" fill="#4a4a4a"/></pattern>
      <linearGradient id="fd-${name}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <mask id="mk-${name}" maskUnits="userSpaceOnUse" x="-5000" y="${top}" width="11000" height="${h}"><rect x="-5000" y="${top}" width="11000" height="${h}" fill="url(#fd-${name})"/></mask></defs>
      <rect x="-5000" y="${top}" width="11000" height="${h}" fill="url(#sl-${name})" mask="url(#mk-${name})"/><rect x="-5000" y="${y}" width="11000" height="${slab}" fill="#4a4a4a"/>`;
    for (let m = 0; m <= span / k / 100; m++) out += line(m * 100 * k, top, m * 100 * k, top + h, 'metre') + text(m * 100 * k, top + h + 26 * big, m === span / k / 100 ? `${m} m` : m, 'scale');
    return out;
  }
  const W = [150, 30, 20, 580, 20, 150, 200, 50], D = [100, 150, 150, 150, 50];
  const planDims = chain(W, -48) + chain([1200], -92) + chain(D, -48, true) + chain([600], -92, true);
  const cuts = cutMark(-150, 450, 1, 0, 'A') + cutMark(1300, 450, -1, 0, 'A') + cutMark(967, 700, 0, -1, 'B');
  const levels = x => level(x, 0, '+5.90') + level(x, 290, '+3.00') + level(x, 590, '0.00');

  // the kiosk is 3 m wide, drawn at three times the scale of the stand
  const KX = [8, 100, 8, 176, 8], KY = [8, 25, 100, 130, 29, 8];
  const kioskLevels = level(950, 0, '+3.00') + level(950, 876, '+0.08');
  const kiosk = { img: 1080, h: 1080, pad: 90, span: 900 };
  const phone = matchMedia('(max-width:800px)').matches;
  const kbox = (y, h, x = -150) => phone ? [x, y, 1140 - x, h] : [-420, y, 1740, h];
  const sheets = {
    plan_kiosk: { ...kiosk, box: kbox(-140, 1190), svg: chain(KX, -48, false, 3) + chain([300], -92, false, 3) + chain(KY, -48, true, 3) + chain([300], -92, true, 3) +
      text(610, 62, 'Shelves', 'on') + text(430, 250, 'Passage', 'on') + text(610, 600, 'Seating', 'on') + text(815, 600, 'Bench', 'on', -90) +
      enter(930, 250, 180) + text(985, 256, 'Entrance', 'start') + enter(185, 925, -90) + text(185, 975, 'Entrance') },
    section_ka: { ...kiosk, box: kbox(-125, 1145), svg: chain(KY, -48, false, 3) + kioskLevels },
    section_kb: { ...kiosk, box: kbox(-125, 1145), svg: chain(KX, -48, false, 3) + kioskLevels },
    ...Object.fromEntries(['front', 'left', 'back', 'right'].map(n => [`elev_k${n}`, { ...kiosk, img: 1500, box: kbox(-60, 1080, -310), svg: '' }])),
    plan_ground: { img: 1260, box: [-185, -140, 1525, 890], svg: planDims + cuts +
      text(70, 300, 'Seating', 'on', -90) + text(490, 60, 'Exhibition', 'on') + text(490, 200, 'Shelf system', 'on') + text(490, 440, 'Shelf system', 'on') +
      text(875, 330, 'Entrance hall', 'on', -90) + text(1070, 200, 'Screens', 'on') + spot(90, 160, '0.00') + spot(1000, 300, '+0.40') + arrow(785, 560, 311, 'Up') +
      enter(-14, 160, 0) + enter(875, 622, -90) + text(875, 660, 'Entrance') },
    plan_first: { img: 1260, box: [-185, -140, 1525, 890], svg: planDims + cuts +
      text(108, 430, 'Seating', 'on', -90) + text(490, 120, 'Open to the floor below', 'on') + text(490, 480, 'Gallery', 'on') + text(1175, 205, 'Bar', 'on') +
      text(1050, 140, 'Meeting area', 'on') + spot(860, 480, '+3.00') + arrow(215, 780, 311, 'Down') },
    section_aa: { img: 1260, box: [-130, -110, 1500, 800], svg: chain(W, -48) + levels(1255) },
    section_bb: { img: 660, box: [-480, -110, 1500, 800], svg: chain([...D].reverse(), -48) + levels(655) },
    elev_front: { img: 1500, box: [-165, -20, 1530, 710], svg: '' }, elev_back: { img: 1500, box: [-165, -20, 1530, 710], svg: '' },
    elev_left: { img: 900, box: [-165, -20, 930, 710], svg: '' }, elev_right: { img: 900, box: [-165, -20, 930, 710], svg: '' },
  };

  const colourSvg = (name, title) => {
    const s = sheets[name], span = s.span || (/_bb|left|right/.test(name) ? 600 : 1200), pad = s.pad || 30;
    return `<svg viewBox="${s.box.join(' ')}" role="img" aria-label="${say(title)}, ${say('in colour')}">
      <image href="img/dr-${name}.webp" x="${(span - s.img) / 2}" y="${-pad}" width="${s.img}" height="${s.h || 660}"/>
      ${/elev|section/.test(name) ? floor(name, span, span === 900 ? 900 : 600) : ''}${s.svg}</svg>`;
  };

  // technical drawings: vector lines cut from the model (lines.js), with the same dimensions in ink
  const H = [290, 20, 280, 10], KH = [8, 25, 4, 125, 4, 59, 4, 63, 8], rev = a => [...a].reverse();
  const tall = chain(H, -48, true) + chain([600], -92, true), kTall = chain(KH, -48, true, 3) + chain([300], -92, true, 3);
  const wideBox = [-185, -140, 1525, 850], sideBox = [-480, -140, 1500, 850], kioskBox = kbox(-140, 1180);
  const bar = (x, y, m) => [0, 1].map(i => `<path class="${i ? '' : 'solid'}" d="M${x + i * m} ${y}h${m}v7h${-m}z"/>`).join('') + [0, 1, 2].map(i => text(x + i * m, y + 27, i === 2 ? '2 m' : i, 'fine')).join('');
  const stand = (parts, box, x) => ({ box, svg: chain(parts, -48) + chain([box === wideBox ? 1200 : 600], -92) + tall + levels(x) });
  const kioskSide = parts => ({ box: kioskBox, svg: chain(parts, -48, false, 3) + chain([300], -92, false, 3) + kTall + kioskLevels });
  const tech = {
    plan_ground: ['Stand', 'Ground floor', 'Plan, ground floor', { box: sheets.plan_ground.box, svg: sheets.plan_ground.svg }],
    plan_first: ['Stand', 'Upper floor', 'Plan, upper floor', { box: sheets.plan_first.box, svg: sheets.plan_first.svg }],
    section_aa: ['Stand', 'Section A', 'Section A', stand(W, wideBox, 1255)],
    section_bb: ['Stand', 'Section B', 'Section B', stand(rev(D), sideBox, 655)],
    elev_front: ['Stand', 'Front', 'Front elevation', stand(W, wideBox, 1255)],
    elev_left: ['Stand', 'Left', 'Left elevation', stand(D, sideBox, 655)],
    elev_back: ['Stand', 'Back', 'Back elevation', stand(rev(W), wideBox, 1255)],
    elev_right: ['Stand', 'Right', 'Right elevation', stand(rev(D), sideBox, 655)],
    plan_kiosk: ['Kiosk', 'Plan', 'Plan', { box: kioskBox, svg: chain(KX, -48, false, 3) + chain([300], -92, false, 3) + chain(KY, -48, true, 3) + chain([300], -92, true, 3) +
      text(610, 85, 'Shelves', 'on') + text(480, 265, 'Passage', 'on') + text(540, 600, 'Seating', 'on') + text(815, 600, 'Bench', 'on', -90) +
      enter(930, 250, 180) + text(985, 256, 'Entrance', 'start') + enter(250, 925, -90) + text(275, 940, 'Entrance', 'start') +
      cutMark(165, 1000, 0, -1, 'A') + cutMark(1010, 630, -1, 0, 'B') }],
    section_ka: ['Kiosk', 'Section A', 'Section A', kioskSide(KY)],
    section_kb: ['Kiosk', 'Section B', 'Section B', kioskSide(KX)],
    elev_kfront: ['Kiosk', 'Front', 'Front elevation', kioskSide(KX)],
    elev_kleft: ['Kiosk', 'Left', 'Left elevation', kioskSide(KY)],
    elev_kback: ['Kiosk', 'Back', 'Back elevation', kioskSide(rev(KX))],
    elev_kright: ['Kiosk', 'Right', 'Right elevation', kioskSide(rev(KY))],
  };
  // Serin: 12.5 by 10 metres on two floors, the garden side at the top of the plans
  const SY = [380, 270, 350], SH = [20, 260, 240, 20, 10], sLevels = (x, wide) => [[20, '+5.30'], [280, '+2.70'], [520, '+0.30'], [540, '+0.10']].map(([y, s], i) => level(x, i === 3 ? y + 10 : y, i === 3 ? '0.00' : s)).join('');
  const sPlan = [-185, -125, 1810, 1255], sWide = [-185, -140, 1900, 790], sCuts = cutMark(-155, 727, 1, 0, 'A') + cutMark(1595, 727, -1, 0, 'A') + cutMark(1026, 1100, 0, -1, 'B');
  const sSide = (parts, w, x, box) => ({ box, svg: chain(parts, -48) + chain([w], -92) + chain([280, 270], -48, true) + chain([550], -92, true) + sLevels(x) });
  const serin = {
    s_ground: ['Unit', 'Ground floor', 'Plan, ground floor', { box: sPlan, svg: chain([250, 500, 250, 250], -48) + chain([1250], -92) + chain(SY, -48, true) + chain([1000], -92, true) + sCuts +
      text(500, 460, 'Middle garden', 'on') + text(500, 706, 'Entrance hall', 'on') + text(978, 500, 'Workspace', 'on', -90) + text(838, 706, 'Seating', 'on') + text(1092, 706, 'Kitchen', 'on') +
      text(105, 880, 'Laundry', 'on', -90) + text(210, 900, 'WC', 'on') + text(64, 336, 'Up', 'on') + text(1165, 618, 'Bicycles', 'on') + spot(45, 690, '+0.10') + spot(1118, 770, '+0.30') +
      enter(585, 1058, -90) + text(612, 1066, 'Entrance', 'start') }],
    s_first: ['Unit', 'First floor', 'Plan, first floor', { box: sPlan, svg: chain([250, 333, 333, 334], -48) + chain([1250], -92) + chain([400, 100, 250, 250], -48, true) + chain([1000], -92, true) + sCuts +
      [325, 658, 991].map(x => text(x, 230, 'Bedroom', 'on', -90)).join('') + text(620, 460, 'Corridor', 'on') + text(1025, 620, 'Bathroom', 'on', -90) + text(130, 760, 'Terrace', 'on') + text(190, 336, 'Down', 'on') + spot(90, 460, '+2.70') }],
    s_aa: ['Unit', 'Section A', 'Section A', sSide([250, 500, 500], 1250, 1610, sWide)],
    s_bb: ['Unit', 'Section B', 'Section B', sSide([400, 100, 250, 250], 1000, 1070, [-455, -140, 1900, 790])],
    s_front: ['Unit', 'Front', 'Front elevation', sSide([250, 500, 500], 1250, 1610, sWide)],
    s_bikes: ['Unit', 'Bicycle side', 'Elevation, bicycle side', sSide([250, 250, 100, 400], 1000, 1070, [-455, -140, 1900, 790])],
    s_garden: ['Unit', 'Garden side', 'Elevation, garden side', { box: [-465, -140, 1900, 790], svg: chain([500, 500, 250], -48) + chain([1250], -92) + sLevels(1310) }],
    s_stair: ['Unit', 'Stair side', 'Elevation, stair side', sSide([400, 100, 250, 250], 1000, 1070, [-455, -140, 1900, 790])],
  };

  // Tracce Elevate: drawn on the axes of the exam board; T is one step of the board tracing in centimetres
  const T = 2.1326, AX = [397, 510, 604, 717, 812, 904, 998, 1124, 1218, 1302], AY = [408, 521, 614, 708, 802, 897, 975, 1084, 1225], AXD = [240, 200, 240, 200, 200, 200, 270, 200, 180], AYD = [240, 200, 200, 200, 200, 165, 235, 300];
  const move = (x, y, s) => `<g transform="translate(${x} ${y})">${s}</g>`;
  const bubble = (x, y, s) => `<circle cx="${x}" cy="${y}" r="17"/>${text(x, y + 6.5, s)}`;
  const row = (parts, x, y, k, side) => move(side ? 0 : x, side ? y : 0, chain(parts, side ? x : y, side, k));
  const axis = (x1, y1, x2, y2) => line(x1, y1, x2, y2, 'dash l-axis');
  const letters = (k, y, to) => AX.map((v, i) => axis(v * T * k, y + 17, v * T * k, to) + bubble(v * T * k, y, 'abcdefghij'[i])).join('') + row(AXD, AX[0] * T * k, y + 52, k);
  const numbers = (k, x, to) => AY.map((v, i) => axis(x + 17, v * T * k, to, v * T * k) + bubble(x, v * T * k, i + 1)).join('') + row(AYD, x + 52, AY[0] * T * k, k, true);
  const ladder = (x, k, list) => list.map(([z, s]) => level(x, (307.1 - z) * k, s)).join('');
  const heights = [[302, '+3.82'], [0, '+0.80']], tk = 1 / 3, tx = v => v * T * tk, planBox = [-125, -100, 1690, 1255];
  const tracce = {
    t_plan: ['Tracce', 'Deck', 'Plan of the deck', { scale: 150, box: planBox, svg: letters(tk, -70, 1050) + numbers(tk, -90, 1010) +
      cutMark(18, tx(885), 1, 0, 'A') + cutMark(1440, tx(885), -1, 0, 'A') + cutMark(tx(1068), 1112, 0, -1, 'B') + cutMark(tx(1068), 36, 0, 1, 'B') +
      text(tx(1000), tx(952), 'Restrooms', 'on') + text(tx(1070), tx(1153), 'Shaded seats', 'on') + text(tx(488), tx(903), 'Shaded seats', 'on', -90) + text(tx(1080), tx(600), 'Planted passage', 'on') + text(tx(1545), tx(800), 'Walkway', 'on', 80) +
      text(tx(250), tx(1236), 'Main entrance', 'on') + text(tx(1530), tx(150), 'Entrance', 'on', 80) + text(tx(735), tx(465), 'Fresco view', 'on') + text(tx(1750), tx(1370), 'Fresco view', 'on', 80) + text(tx(1097), tx(270), 'Store room', 'on') + text(tx(1052), tx(1372), 'Tank', 'on') + spot(tx(740), tx(1160), '+0.80') }],
    t_frame: ['Tracce', 'Structure', 'Structure, supports and beams', { scale: 150, box: planBox, svg: letters(tk, -70, 1050) + numbers(tk, -90, 1010) }],
    t_long: ['Tracce', 'Section A', 'Section A, through the restrooms', { scale: 100, box: [180, -165, 1970, 560], svg: letters(.5, -120, 240) + ladder(2030, .5, heights) }],
    t_cross: ['Tracce', 'Section B', 'Section B, shaded seats, restrooms and planters', { scale: 100, box: [270, -165, 1470, 560], svg: AY.map((v, i) => axis(v * T * .5, -103, v * T * .5, 240) + bubble(v * T * .5, -120, i + 1)).join('') + row(AYD, AY[0] * T * .5, -68, .5) + ladder(1590, .5, heights) }],
    t_ramp: ['Tracce', 'Entrance ramp', 'Section through the entrance ramp', { scale: 100, box: [-120, -165, 1970, 560], svg: letters(.5, -120, 240) + ladder(1700, .5, heights) + text(240, 262, 'Main entrance') }],
    t_shade: ['Tracce', 'Shade and seats', 'Shade frame with rope seats', { scale: 50, box: [330, -110, 1130, 640], svg: row([300], (1530 - 1225) * T, -60, 1) + ladder(1290, 1, [[302, '+3.82'], [84, '+1.64'], [0, '+0.80']]) + row([302], 420, 5, 1, true) }],
    t_wcplan: ['Tracce', 'Restrooms', 'Restrooms, plan', { scale: 25, box: [3700, 3210, 1780, 800], svg: row([120, 120, 230, 120, 120], 903 * T * 2, 3290, 2) + row([710], 903 * T * 2, 3245, 2) + row([245], 3780, 787 * T * 2, 2, true) +
      [930, 986, 1150, 1206].map(v => text(v * T * 2, 845 * T * 2, 'WC', 'on')).join('') + text(1068 * T * 2, 845 * T * 2, 'Wash area', 'on') }],
    t_wc: ['Tracce', 'Restrooms', 'Restrooms, section', { scale: 25, box: [3640, -100, 1920, 1050], svg: row([120, 120, 230, 120, 120], 903 * T * 2, -50, 2) + ladder(5390, 2, [[296, '+3.76'], [0, '+0.80']]) + row([296], 3760, 22, 2, true) }],
  };
  const tracceSvg = name => {
    const [, , title, s] = tracce[name], d = window.TRACCE[name], m = 5000 / s.scale, one = m < 60 ? 2 : m < 150 ? 1 : .5, u = one * m, [x, y, , h] = s.box;
    const rule = [0, 1].map(i => `<path class="${i ? '' : 'solid'}" d="M${x + 20 + i * u} ${y + h - 45}h${u}v7h${-u}z"/>`).join('') + [0, 1, 2].map(i => text(x + 20 + i * u, y + h - 12, i === 2 ? `${2 * one} m` : i * one, 'fine')).join('');
    return `<svg viewBox="${s.box.join(' ')}" role="img" aria-label="${say(title)}, ${say('line drawing with dimensions')}">
      <path class="l-stone" fill-rule="evenodd" d="${d.stone}"/><path class="l-glass" d="${d.glass}"/><path class="l-thin" d="${d.thin}"/><path class="l-fill" d="${d.fill}"/><path class="l-cut" d="${d.cut}"/><path class="l-ground" d="${d.soil}"/>${rule}${s.svg}</svg>`;
  };

  // Aquilonia: 18 by 8 metres on a grid of three by four; one metre is 66.667 units on every sheet, so all nine share one scale
  const ak = 200 / 3 / 100, ax = m => m * 100 * ak, ay = m => (8 - m) * 100 * ak, az = m => (6.3 - m) * 100 * ak;
  const aBox = [-225, -165, 1650, 940], aSide = [-558, -165, 1650, 700], aWide = [-195, -165, 1650, 700];
  const aCols = (from, to) => [0, 3, 6, 9, 12, 15, 18].map((m, i) => axis(ax(m), -98, ax(m), to) + bubble(ax(m), -115, 'abcdefg'[i])).join('') + row(Array(6).fill(300), 0, -55, ak);
  const aPlan = aCols(0, 560) + [0, 4, 8].map((m, i) => axis(-93, ay(m), 1225, ay(m)) + bubble(-110, ay(m), 3 - i)).join('') + row([400, 400], -55, 0, ak, true);
  const aLevels = x => [[6.3, '+6.30'], [3.03, '+3.00'], [0, '0.00']].map(([m, s]) => level(x, az(m), s)).join('');
  const aAcross = flip => [0, 4, 8].map((m, i) => axis(ax(m), -98, ax(m), 440) + bubble(ax(m), -115, flip ? i + 1 : 3 - i)).join('') + row([400, 400], 0, -55, ak);
  const aCuts = cutMark(-172, ay(2.3), 1, 0, 'A') + cutMark(1290, ay(2.3), -1, 0, 'A') + cutMark(ax(5), 720, 0, -1, 'B') + cutMark(ax(5), -128, 0, 1, 'B');
  const aquilonia = {
    aq_ground: ['Pavilion', 'Ground floor', 'Plan, ground floor', { scale: 75, box: aBox, svg: aPlan + aCuts +
      text(ax(8), ay(2.6), 'Garden', 'on') + text(ax(6.5), ay(6.95), 'Exhibition ramp', 'on') + text(ax(1.05), ay(3), 'Exhibition ramp', 'on', -90) + text(ax(5.6), ay(-.95), 'Entrance ramp', 'on') + text(ax(16.3), ay(3.2), 'Bar', 'on') + text(ax(12.2), ay(6.1), 'Service', 'on') + text(ax(14.7), ay(6.1), 'Service', 'on') + text(ax(10.4), ay(.6), 'Entrance') +
      spot(ax(9.6), ay(3.3), '0.00') + spot(ax(.8), ay(-.7), '+0.70') + spot(ax(.8), ay(6.6), '+1.60') }],
    aq_upper: ['Pavilion', 'Upper floor', 'Plan, upper floor', { scale: 75, box: aBox, svg: aPlan + aCuts +
      text(ax(13.5), ay(3.85), 'Workshop', 'on') + text(ax(7), ay(6.95), 'Exhibition ramp', 'on') + text(ax(8), ay(2.6), 'Open to the garden', 'on') + spot(ax(12.7), ay(4.6), '+3.00') + spot(ax(.8), ay(6.6), '+1.60') }],
    aq_found: ['Pavilion', 'Foundations', 'Plan of pads, beams and joists', { scale: 75, box: aBox, svg: aPlan }],
    aq_long: ['Pavilion', 'Section A', 'Section A, through the garden, the bar and the workshop', { scale: 75, box: aWide, svg: aCols(0, 440) + aLevels(1265) +
      text(ax(14.3), az(1.9), 'Bar', 'on') + text(ax(14.3), az(4.75), 'Workshop', 'on') }],
    aq_cross: ['Pavilion', 'Section B', 'Section B, through the garden and the ramp', { scale: 75, box: aSide, svg: aAcross(true) + aLevels(690) }],
    aq_front: ['Pavilion', 'Front', 'Front elevation', { scale: 75, box: aWide, svg: aCols(0, 440) + aLevels(1265) }],
    aq_right: ['Pavilion', 'Street side', 'Elevation, bar and workshop end', { scale: 75, box: aSide, svg: aAcross(false) + aLevels(620) }],
    aq_back: ['Pavilion', 'Back', 'Back elevation', { scale: 75, box: aWide, svg: aCols(0, 440).replace(/>([a-g])</g, (_, c) => `>${'gfedcba'['abcdefg'.indexOf(c)]}<`) + aLevels(1265) }],
    aq_left: ['Pavilion', 'Ramp side', 'Elevation, ramp end', { scale: 75, box: aSide, svg: aAcross(true) + aLevels(690) }],
  };
  const aqSvg = name => {
    const [, , title, s] = aquilonia[name], d = window.AQUILONIA[name], plan = /ground|upper|found/.test(name), [x, y, , h] = s.box, m = 100 * ak;
    const rule = [0, 1].map(i => `<path class="${i ? '' : 'solid'}" d="M${x + 20 + i * m} ${y + h - 45}h${m}v7h${-m}z"/>`).join('') + [0, 1, 2].map(i => text(x + 20 + i * m, y + h - 12, i === 2 ? '2 m' : i, 'fine')).join('');
    return `<svg viewBox="${s.box.join(' ')}" role="img" aria-label="${say(title)}, ${say('line drawing with dimensions')}"><path class="l-thin" d="${d.thin}"/><path class="l-fill" d="${d.fill}"/><path class="l-cut" d="${d.cut}"/>${plan ? '' : line(x + 20, az(-.04), s.box === aSide ? 860 : 1390, az(-.04), 'l-ground')}${rule}${s.svg}</svg>`;
  };
  // 'NU SPOT: three lengths of the same kit, 125 units are one metre on every sheet (nuspot3d/scripts/lines.py)
  const nk = 1.25, nm = 125, nuspot = {};
  [[1, '5.60 m', [120, 120, 200, 120], .6], [2, '8.40 m', [200, 120, 200, 120, 200], 1], [3, '8.80 m', [200, 120, 120, 120, 200, 120], 1]].forEach(([c, group, parts, room]) => {
    const long = parts.reduce((a, b) => a + b, 0) / 100, e = { 1: 2.4, 2: 3.2, 3: 5.6 }[c], f = e + 2, x = m => m * nm, y = m => (2 - m) * nm, z = m => (5.02 - m) * nm;
    const box = (w, top, h) => [-(1525 - x(w)) / 2, top, 1525, h], dims = (p, w) => chain(p, -48, false, nk) + chain([w * 100], -92, false, nk);
    const plan = dims(parts, long) + chain([120, 80], -48, true, nk) + chain([200], -92, true, nk) + cutMark(-186, y(1), 1, 0, 'A') + cutMark(x(long) + 186, y(1), -1, 0, 'A') + cutMark(x(room), 390, 0, -1, 'B');
    const side = (p, w) => ({ scale: 40, box: box(w, -140, 895), svg: dims(p, w) + chain([237, 240, 25], -48, true, nk) + chain([502], -92, true, nk) + [[5.02, '+5.02'], [2.65, '+2.65'], [.25, '+0.25']].map(([m, s]) => level(x(w) + 60, z(m), s)).join('') + level(x(w) + 60, z(0) + 8, '0.00') });
    const way = (m, s) => enter(x(m), 268, -90) + text(x(m) + 24, 279, s, 'start'), on = (px, py, s) => text(x(px), y(py), s, 'on'), n = `n${c}_`;
    const low = { 1: on(1.2, 1.55, 'Information') + spot(x(.35), y(1.1), '+0.25') + way(1.8, 'Entrance'), 2: on(1, 1.45, 'Seating') + spot(x(2.35), y(1.35), '+0.25') + on(7.4, 1.45, 'Seating') + spot(x(7.1), y(.6), '+0.85') + way(2.6, 'Entrance'), 3: on(1, 1.45, 'Seating') + on(3.8, 1.55, 'Information') + spot(x(2.35), y(1.1), '+0.25') + way(5, 'Entrance') }[c];
    const top = { 1: on(1.2, 1.45, 'Seating') + spot(x(.35), y(.45), '+2.65'), 2: on(1.6, 1.45, 'Seating') + spot(x(.5), y(.45), '+2.65') + on(7.4, 1.45, 'Seating') + spot(x(7.1), y(.6), '+0.85'), 3: on(2.6, 1.45, 'Seating') + spot(x(1.4), y(.45), '+2.65') }[c];
    nuspot[n + 'ground'] = [group, 'Ground floor', 'Plan, ground floor', { scale: 40, box: box(long, -140, 560), svg: plan + low + way(f + .6, 'Stair') + arrow(x(f + 1), x(f - .7), y(1.35), 'Up') }];
    nuspot[n + 'upper'] = [group, 'Upper floor', 'Plan, upper floor', { scale: 40, box: box(long, -140, 560), svg: plan + top + arrow(x(e + .2), x(f + .5), y(1.35), 'Down') }];
    nuspot[n + 'long'] = [group, 'Section A', 'Section A, through the rooms and the stair', side(parts, long)];
    nuspot[n + 'cross'] = [group, 'Section B', 'Section B, through both levels', side([120, 80], 2)];
    nuspot[n + 'front'] = [group, 'Front', 'Front elevation, from the pavement', side(parts, long)];
    nuspot[n + 'left'] = [group, 'Left', 'Left elevation', side([120, 80], 2)];
    nuspot[n + 'back'] = [group, 'Back', 'Back elevation, from the street', side(rev(parts), long)];
    nuspot[n + 'right'] = [group, 'Right', 'Right elevation', side([80, 120], 2)];
  });
  const ruler = ([x, y, , h], m) => [0, 1].map(i => `<path class="${i ? '' : 'solid'}" d="M${x + 20 + i * m} ${y + h - 45}h${m}v7h${-m}z"/>`).join('') + [0, 1, 2].map(i => text(x + 20 + i * m, y + h - 12, i === 2 ? '2 m' : i, 'fine')).join('');
  const nuGround = name => /ground|upper/.test(name) ? '' : line(-60, 5.02 * nm + 2, (/long|front|back/.test(name) ? [0, 700, 1050, 1100][name[1]] : 250) + 60, 5.02 * nm + 2, 'l-ground');
  const nuSvg = name => {
    const [group, , title, s] = nuspot[name], d = window.NUSPOT[name];
    return `<svg viewBox="${s.box.join(' ')}" role="img" aria-label="${say('{name}, {length} long', { name: '’NU SPOT', length: say(group) })}, ${low(say(title))}, ${say('line drawing with dimensions')}"><path class="l-thin" d="${d.thin}"/><path class="l-glass" d="${d.fine}"/><path class="l-fill" d="${d.fill}"/><path class="l-cut" d="${d.cut}"/>${nuGround(name)}${ruler(s.box, nm)}${s.svg}</svg>`;
  };

  // the joint of 'NU SPOT, redrawn from the sheet of the presentation: millimetres, two units each
  const jointSvg = () => {
    const c = 1 / 2.2, g = (s, tx = 0, ty = 0, sx = 1, sy = 1) => { let i = 0, h = 0; return s.replace(/([A-Z])|(-?[\d.]+)/g, (m, cmd, n) => { if (cmd) { h = cmd === 'V' ? 1 : 0; i = 0; return cmd; } const across = !(h || i++ % 2); return `${Math.round((across ? tx + sx * n : ty + sy * n) * c * 10) / 10} `; }); };
    const draw = (s, k = '') => `<path class="${k}" d="${s}"/>`, quarter = 'M0 271.5H370Q386 271.5 386 256V228.5H148M192 228.5V262Q192 271.5 182 271.5M296 228.5L335 144.5V137.5H126L102 228.5H79V115Q79 87.5 96 87.5H350Q383 87.5 383 55V0M148 228.5L167 144.5V137.5M158 137.5V126Q158 90 192 87.5M182 87.5Q192 80 192 55V0M56 0V271.5';
    const fork = 'M315 220H847V226L812 298V305H893L931 220H971V305Q971 349 929 349H812Q771 349 771 391V475Q771 517 812 517H929Q971 517 971 560V649H931L893 563H812V570L847 643V649H315ZM732 220V649M877 305L919 220M877 563L919 649';
    const plan = 'M315 1079H732L972 1169Q952 1210 965 1249L709 1296H315V1277H709V1095H315ZM847 1123Q820 1195 833 1273', at = (x, y) => `${(x * c).toFixed(1)} ${(y * c).toFixed(1)}`, R = v => (v * c).toFixed(1);
    const dash = (x, y1, y2) => line(x * c, y1 * c, x * c, y2 * c, 'dash l-axis'), px = v => v * c;
    return `<svg viewBox="55 0 985 715" role="img" aria-label="${say('The joint in elevation and plan: a fork 150 mm long and a collar 170 mm wide and 120 mm high that clips around a 50 mm post')}">
      ${draw(g(fork))}<circle cx="${px(523)}" cy="${px(433)}" r="${px(43)}"/>${draw(g(plan))}${[315, 732, 971].map(x => dash(x, 655, x === 971 ? 1165 : 1075)).join('')}
      ${[1, -1].map(a => [1, -1].map(b => draw(g(quarter, 1661, 434.5, a, b))).join('')).join('')}${[1276, 2047].map(x => dash(x, 712, 1190)).join('')}
      ${draw(`M${at(1469, 1526)}A${R(386)} ${R(386)} 0 1 1 ${at(1853, 1526)}L${at(1718, 1290)}A${R(114)} ${R(114)} 0 1 0 ${at(1605, 1290)}Z`)}
      ${move(px(315), 0, chain([90], 62, false, px(4.633)) + move(px(417), 0, chain([60], 62, false, px(3.983))) + chain([150], 26, false, px(4.373)))}${move(px(1276), 0, chain([170], 26, false, px(4.535)))}${move(0, px(163), chain([120], px(2130), true, px(4.525)))}
      ${draw(`M${at(523, 433)}L${at(455, 365)}H${R(150)}`, 'l-thin')}${text(px(150), px(365) - 7, 'Ø 20', 'start')}${draw(`M${at(1661, 1191)}L${at(1725, 1127)}H${R(2230)}`, 'l-thin')}${text(px(2130), px(1127) - 7, 'Ø 50', 'start')}
      ${text(px(643), px(1400), 'Fork')}${text(px(1661), px(1470), 'Collar')}</svg>`;
  };
  document.querySelectorAll('[data-joint]').forEach(b => { b.innerHTML = jointSvg(); });

  // the same sheets in the materials of the renders: a picture of the model cut open (nuspot3d/scripts/cutshot.py) under the cut lines
  const NB = name => { const w = /ground|upper|long|front|back/.test(name) ? [0, 700, 1050, 1100][name[1]] : 250; return [-37.5, -37.5, w + 75, /ground|upper/.test(name) ? 325 : 667.5]; };
  const AB = name => /ground|upper|found/.test(name) ? [-1, -1, 20, 11].map(v => v * 100 * ak) : /long|front|back/.test(name) ? [-1, -1, 20, 7.4].map(v => v * 100 * ak) : [-3, -1, 14, 7.4].map(v => v * 100 * ak);
  const TB = { t_long: [268.7, -165, 1727.4, 560], t_ramp: [-38.4, -165, 1631.4, 560], t_cross: [383.9, -165, 1036.4, 560], t_shade: [403.1, -110, 671.8, 640], t_wcplan: [3742.7, 3210, 1633.6, 800], t_wc: [3665.9, -100, 1787.1, 1050] };      // the parts of the Tracce sheets that are drawn
  const paint = name => {
    const nu = /^n\d_/.test(name), aq = name.startsWith('aq_'), [, , title, s] = (nu ? nuspot : aq ? aquilonia : tracce)[name], d = (nu ? window.NUSPOT : aq ? window.AQUILONIA : window.TRACCE)[name], b = nu ? NB(name) : aq ? AB(name) : TB[name] || s.box, m = nu ? nm : aq ? 100 * ak : 5000 / s.scale;
    const ground = nu ? nuGround(name) : aq && !/ground|upper|found/.test(name) ? line(s.box[0] + 20, az(-.04), s.box === aSide ? 860 : 1390, az(-.04), 'l-ground') : '';
    return `<svg class="painted" viewBox="${s.box.join(' ')}" role="img" aria-label="${say(title)}, ${say('in colour')}"><image href="img/dc-${name}.webp" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}"/><path class="l-fill" d="${d.fill}"/><path class="l-cut" d="${d.cut}"/>${d.soil ? `<path class="l-ground" d="${d.soil}"/>` : ''}${ground}${name.startsWith('t_') ? '' : ruler(s.box, m)}${s.svg}</svg>`;
  };

  // Serin, presentation drawings: the model cut open in its garden, in the materials of the renders (serin3d/scripts/present.py), under the cut lines.
  // Every box is 1800 wide, so all four share one scale
  const name = (x, y, s, r) => text(x, y, s, 'v-name on', r);
  const sView = (x, y) => [[20, '+5.30'], [280, '+2.70'], [520, '+0.30']].map(([v, s]) => level(x, v, s)).join('');
  const views = {
    v_ground: ['s_ground', 'Ground floor plan', [-130, -120, 1800, 1240],
      name(64, 318, 'Stair') + name(560, 420, 'Middle garden') + name(345, 697, 'Entrance hall') + name(880, 618, 'Workspace') + name(862, 755, 'Sunken seating') + name(1085, 745, 'Kitchen') + name(100, 880, 'Laundry', -90) + name(205, 890, 'WC') + name(1190, 200, 'Bicycles') + name(560, 905, 'Entrance')],
    v_first: ['s_first', 'First floor plan', [-130, -120, 1800, 1240],
      [325, 658, 991].map(x => name(x + 15, 330, 'Bedroom')).join('') + name(620, 458, 'Corridor') + name(1025, 705, 'Bathrooms') + name(125, 200, 'Stair') + name(125, 755, 'Terrace') + name(1392, 520, 'Timber canopy')],
    v_aa: ['s_aa', 'Section A', [-130, -190, 1800, 840], sView(1580)],
    v_bb: ['s_bb', 'Section B', [-400, -190, 1800, 840], sView(1250)],
    v_front: ['s_front', 'Front', [-130, -190, 1800, 840], sView(1580)],
    v_bikes: ['s_bikes', 'Bicycle side', [-400, -190, 1800, 840], sView(1250)],
    v_garden: ['s_garden', 'Garden side', [-420, -190, 1800, 840], sView(1290)],
    v_stair: ['s_stair', 'Stair side', [-400, -190, 1800, 840], sView(1250)],
  };
  const serinChains = key => ({ ground: chain([250, 500, 250, 250], -48) + chain([1250], -92) + chain(SY, -48, true) + chain([1000], -92, true), first: chain([250, 333, 333, 334], -48) + chain([1250], -92) + chain([400, 100, 250, 250], -48, true) + chain([1000], -92, true),
    aa: chain([250, 500, 500], -48) + chain([1250], -92), front: chain([250, 500, 500], -48) + chain([1250], -92), garden: chain([500, 500, 250], -48) + chain([1250], -92), bikes: chain([250, 250, 100, 400], -48) + chain([1000], -92) })[key.slice(2)] || chain([400, 100, 250, 250], -48) + chain([1000], -92);
  const viewSvg = (key, dims = true) => {
    const [src, title, b, over] = views[key], d = window.SERIN[src], flat = /ground|first/.test(key), cut = /aa|bb/.test(key);
    return `<svg class="view" viewBox="${b.join(' ')}" role="img" aria-label="Serin, ${low(say(title))}, ${say('in colour')}"><image href="img/sv-${key.slice(2)}.webp?3" x="${b[0]}" y="${b[1]}" width="1800" height="${b[3]}"/>
      ${cut || flat ? `<path class="l-fill" d="${d.fill}"/><path class="l-cut" d="${d.cut}"/>` : ''}${flat ? '' : line(b[0], 550, b[0] + b[2], 550, 'l-ground')}${dims ? serinChains(key) : ''}${over}</svg>`;
  };
  const techSvg = name => {
    if (/^n\d_/.test(name)) return nuSvg(name);
    if (name.startsWith('v_')) return viewSvg(name, false);      // the printed portfolio shows them without dimensions
    if (name.startsWith('t_')) return tracceSvg(name);
    if (name.startsWith('aq_')) return aqSvg(name);
    const own = name.startsWith('s_') ? [serin, window.SERIN] : [tech, window.LINES];
    const [group, , title, s] = own[0][name], d = own[1][name], small = group === 'Kiosk', unit = group === 'Unit', plan = /^plan|ground|first/.test(name), y = unit ? 550 : small ? 900 : 600;
    const width = unit ? (/aa|front|garden/.test(name) ? 1250 : 1000) : small ? 900 : s.box !== sideBox ? 1200 : 600;
    const from = name === 's_garden' ? -300 : -30, to = /s_aa|s_front/.test(name) ? 1560 : width + 30;
    const base = plan ? '' : line(from, y + 2, to, y + 2, 'l-ground');
    return `<svg viewBox="${s.box.join(' ')}" role="img" aria-label="${say(group)}, ${low(say(title))}, ${say('line drawing with dimensions')}">
      <path class="l-glass" d="${d.glass}"/><path class="l-thin" d="${d.thin}"/><path class="l-fill" d="${d.fill}"/><path class="l-thin" d="${d.cutglass}"/><path class="l-cut" d="${d.cut}"/>
      ${base}${bar(small ? 550 : 0, plan ? (unit ? 1060 : small ? 985 : 690) : y + (small ? 60 : 45), small ? 300 : 100)}${s.svg}</svg>`;
  };
  window.TECH = { list: tech, serin, tracce, aquilonia, nuspot, svg: techSvg };

  // a board draws its sheets when it comes near: one file of lines for each project
  document.querySelectorAll('.technical').forEach(box => {
    const [list, file, ready, named] = { nuspot: [nuspot, 'nuspot-lines.js', () => window.NUSPOT, '’NU SPOT'], serin: [serin, 'serin-lines.js', () => window.SERIN, 'Serin, one unit'], tracce: [tracce, 'tracce-lines.js', () => window.TRACCE, 'Tracce Elevate'], aquilonia: [aquilonia, 'aquilonia-lines.js', () => window.AQUILONIA, 'Aquilonia, the pavilion'] }[box.dataset.set] || [tech, 'lines.js', () => window.LINES];
    const sheet = box.querySelector('.sheet'), info = box.querySelector('.titles'), names = Object.keys(list), buttons = [];
    let current = box.dataset.first || names[0], asked = false, colour = false, detail = null;
    const looks = [...box.querySelectorAll('[data-look]')], parts = [...box.querySelectorAll('[data-part]')];
    const kit = box.querySelector('.bench') && window.DETAILS?.[box.dataset.set], refresh = kit ? kit.mount(box, n => { current = n; load(); draw(); }) : null;
    const kinds = [], kindOf = n => /^plan|_plan|_frame|_wcplan|ground|first|_upper|_found/.test(n) ? 'Plans' : /^section|_aa|_bb|^t_|_long|_cross/.test(n) ? 'Sections' : 'Elevations';
    // on a phone a sheet is first seen whole; a close look is as wide as on a desk and slides sideways
    const fit = document.createElement('div'); fit.className = 'tabs fit'; fit.setAttribute('role', 'group'); fit.setAttribute('aria-label', say('Choose how close'));
    const near = on => { box.classList.toggle('near', on); [...fit.children].forEach((b, i) => b.setAttribute('aria-pressed', !!i === on)); if (on) sheet.scrollLeft = (sheet.scrollWidth - sheet.clientWidth) / 2; sheet.dispatchEvent(new Event('scroll')); };
    ['Whole drawing', 'Close up'].forEach((text, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = say(text); b.addEventListener('click', () => near(!!i)); fit.append(b); });
    box.querySelector('.picker').after(fit); near(false);
    const sync = () => {
      fit.hidden = !!detail || list[current][0] === 'Kiosk';
      const [group] = list[current], kind = kindOf(current), own = names.filter(n => list[n][0] === group && kindOf(n) === kind);
      kinds.forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === (detail ? 'Details' : kind)));
      parts.forEach(b => b.setAttribute('aria-pressed', b.dataset.part === group));
      buttons.forEach(b => { b.hidden = !own.includes(b.dataset.name); b.setAttribute('aria-pressed', b.dataset.name === current); });
      box.querySelector('.names').hidden = !!detail || own.length < 2;
      if (refresh) box.querySelector('.numbers').hidden = !detail;
    };
    const draw = () => {
      const [group, , title, s] = list[current], kiosk = group === 'Kiosk';
      sync();
      info.innerHTML = [['Project', list === nuspot ? say('{name}, {length} long', { name: named, length: say(group) }) : say(named || `Rimadesio ${group.toLowerCase()}`)], ['Drawing', say(title)], ['Scale', say('1:{n} on A3', { n: s.scale || (kiosk ? 20 : 50) })], ['Units', say('Dimensions in centimetres, levels in metres')]].map(([a, b]) => `<div><dt>${say(a)}</dt><dd>${b}</dd></div>`).join('');
      sheet.classList.toggle('small', kiosk); sheet.classList.toggle('lines', !colour || list !== tech);
      looks.forEach(b => b.setAttribute('aria-pressed', (b.dataset.look === 'colour') === colour));
      if (colour && list === tech) { sheet.innerHTML = colourSvg(current, title); return; }
      if (ready()) { sheet.innerHTML = !colour ? techSvg(current) : list === serin ? viewSvg(current.replace('s_', 'v_')) : paint(current); refresh?.(current); }
      sheet.querySelector('.painted image, .view image')?.addEventListener('error', e => { if (!e.target.isConnected) return; sheet.innerHTML = techSvg(current); refresh?.(current); });      // a picture that does not load never leaves a broken sheet
    };
    const load = () => {
      if (asked) return; asked = true;
      const s = document.createElement('script'); s.src = file; s.onload = draw;
      s.onerror = () => { sheet.textContent = say('The drawing did not load. Reload the page to try again.'); }; document.head.append(s);
    };
    // two short lines: the kinds of drawing, and the drawings of that kind
    const make = (text, row, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = say(text); b.dataset.kind = text; b.addEventListener('click', act); row.append(b); return b; };
    names.forEach(n => { const b = make(list[n][1], box.querySelector('.names'), () => { current = n; load(); draw(); }); b.dataset.name = n; buttons.push(b); });
    for (const k of [...new Set(names.map(kindOf)), ...(refresh ? ['Details'] : [])]) kinds.push(make(k, box.querySelector('.kinds'), () => {
      if (k === 'Details') { load(); if (!detail) refresh.pick('1'); return; }
      if (detail) refresh.close();
      if (kindOf(current) !== k) current = names.find(n => list[n][0] === list[current][0] && kindOf(n) === k);
      load(); draw();
    }));
    box.addEventListener('detail', e => { detail = e.detail; if (detail && colour) { colour = false; draw(); } else sync(); });      // a detail belongs to the line drawing
    looks.forEach(b => b.addEventListener('click', () => { const on = b.dataset.look === 'colour'; if (on && detail) refresh.close(); colour = on; draw(); }));
    // from the stand to the kiosk and back: the same kind of drawing stays open, or else the first plan
    parts.forEach(b => b.addEventListener('click', () => {
      const own = names.filter(n => list[n][0] === b.dataset.part);
      current = own.find(n => list[n][1] === list[current][1]) || own.find(n => kindOf(n) === kindOf(current)); load(); draw();
    }));
    box.addEventListener('part', e => parts[e.detail]?.click());
    draw();
    new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { load(); o.disconnect(); } }, { rootMargin: '1200px' }).observe(box);
  });
})();
