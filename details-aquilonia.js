// Aquilonia: six construction details in millimetres, after the sheets of the technology course, drawn like those of Tracce Elevate.
(() => {
  const { p, line, rect, K, cut, steel, zig, zag, axis, screw, hatch, dimH, dimV, many } = DETAILS.tools;
  const both = make => make(-1) + make(1), box = (s, x, y, w, h) => [s > 0 ? x : -x - w, y, w, h], far = (s, a) => s > 0 ? a : { l: 'r', r: 'l' }[a] || a;
  const plate = (...r) => rect(...r, 'k-white k-line');

  // ---- sections; y points down
  const foot = f => K(1, cut('concrete', -400, 0, 800, 100)) + K(3, cut('long', -100, -640, 200, 550, 't')) + K(2, steel([-100, -10, 200, 10], [-100, -90, 200, 10], [-5, -250, 10, 160], [-5, -80, 10, 70])) + K(4, both(s => rect(s * 55 - 12, -20, 24, 10, 'k-steel') + axis(s * 55, -34, s * 55, 60))) +
    both(s => K(5, cut('long', ...box(s, 100, -200, 460, 100), far(s, 'r'))) + K(6, plate(...box(s, 55, -184, 110, 60)), ...[80, 135].flatMap(x => [-168, -141].map(y => `<circle class="k-steel" cx="${s * x}" cy="${y}" r="6"/>`))) +
      K(7, cut('ply', ...box(s, 100, -250, 460, 50), far(s, 'r'))) + K(8, cut('wool', ...box(s, 100, -262, 460, 12), far(s, 'r')), cut('wool', ...box(s, 100, -640, 12, 378), 't')) + K(9, cut('', ...box(s, 118, -268, 442, 6), far(s, 'r')), cut('', ...box(s, 112, -640, 6, 378), 't')) + zag(-290, -80, s * 560)) + zig(-140, 140, -640) +
    dimH(f, 165, [-400, -100, 100, 400], [], -30) + dimV(f, -610, [-250, -200, -100, 0, 100], [], 30);

  const floor = f => both(s => { const v = s, Y = (y, h) => v < 0 ? -y - h : y; // upper half, lower half
      return K(1, cut('long', -100, Y(72, 450), 200, 450, v < 0 ? 't' : 'b')) + zig(-140, 140, v * 522) + both(q =>
        K(5, cut('ply', ...box(q, 100, Y(80, 50), 560, 50), far(q, 'r'))) + K(8, cut('wool', ...box(q, 100, Y(130, 12), 560, 12), far(q, 'r')), cut('wool', ...box(q, 100, Y(130, 392), 12, 392), v < 0 ? 't' : 'b')) + K(9, cut('', ...box(q, 118, Y(142, 6), 542, 6), far(q, 'r')), cut('', ...box(q, 112, Y(142, 380), 6, 380), v < 0 ? 't' : 'b'))); }) +
    both(q => K(6, cut('long', ...box(q, 100, -80, 560, 160), far(q, 'r'))) + K(7, cut('end', ...box(q, 440, -80, 150, 160))) + zag(-175, 175, q * 660)) +
    K(2, steel([-100, -72, 200, 14], [-100, 58, 200, 14], [-5, -58, 10, 116])) + K(3, p('M-75 -72V-140H75V-72M-75 72V140H75V72', 'k-dash')) + K(4, ...[-58, 48].flatMap(y => [-64, 44].map(x => rect(x, y, 20, 10, 'k-white k-line')))) +
    dimH(f, 575, [-100, 100], [], -26) + dimV(f, -712, [-130, -80, 80, 130], [], 30);

  const eaves = f => K(1, cut('end', 0, 0, 200, 150)) + K(2, cut('long', 0, 150, 200, 850, 'b')) + K(4, ...many(150, 150, 6, y => cut('end', -75, y, 75, 20))) + K(3, ...many(150, 100, 9, y => cut('', -105, y, 30, 100, y > 900 ? 'b' : ''))) + p('M-105 1000V950M-75 1000V950', 'k-see') +
    K(8, cut('long', 200, 191, 730, 150, 'r')) + K(7, `<g transform="translate(359 39) rotate(-14)">${cut('long', 0, 0, 606, 150, 'r')}</g>`) + K(9, cut('wool', 200, 341, 730, 12, 'r'), cut('wool', 200, 353, 12, 647, 'b')) + K(10, cut('', 212, 353, 718, 6, 'r'), cut('', 212, 359, 6, 641, 'b')) +
    K(6, p('M247 118V209L200 256M303 118V233L200 336', 'k-line'), p('M200 256L-10 466M200 336L-10 546', 'k-dash'), p('M-10 466L-66 522V1000H-14V550L-10 546z', 'k-white'), p('M-10 466L-66 522V1000M-14 1000V550L-10 546', 'k-line')) + K(5, p('M195 39A82 82 0 0 0 359 39', 'k-white'), p('M199 39A78 78 0 0 0 355 39', 'k-sheet')) +
    zig(-125, 235, 1000) + zag(160, 380, 930) + dimH(f, 1062, [-105, -75, 0, 200], [], -30) + dimV(f, -165, [0, 150], [], 34);

  const batten = f => K(8, cut('long', -230, -100, 460, 100, 'lrt'), cut('long', -230, 900, 460, 100, 'lrb')) + K(1, steel([-55, 0, 110, 10]), ...[-40, 40].map(x => p(`M${x} 6V-52`, 'k-screw'))) + K(2, plate(-20, 10, 40, 24), plate(-7, -40, 14, 100), p([...Array(7)].map((_, i) => `M-7 ${-34 + i * 6}l14 -4`).join(''), 'k-fine')) +
    K(3, cut('long', -50, 34, 100, 280, 'b'), cut('long', -50, 364, 100, 170, 'tb'), cut('long', -50, 584, 100, 290, 't')) + p('M-26 34V145H26V34', 'k-dash') + K(5, `<circle class="k-white k-line" cx="0" cy="449" r="16"/>`) + K(4, `<circle class="k-steel" cx="0" cy="449" r="7"/>`) +
    K(6, plate(-22, 874, 44, 16), p('M-26 874V832H26V874', 'k-dash'), p('M0 836V960', 'k-screw')) + K(7, steel([-55, 890, 110, 10])) + [314, 364, 534, 584].map(y => zig(-76, 76, y)).join('') + dimH(f, 1048, [-50, 50], [], -26);

  // ---- solids: [x, y, z, dx, dy, dz], seen from +x +y above
  const cols = (z, h, slot) => [[-100, -100, z, 95, 200, slot], [5, -100, z, 95, 200, slot], [-100, -100, z + slot, 200, 200, h - slot]];
  const beam = 460, gap = 330, up = 620;
  const axo = {
    1: { axes: [[0, 0]], parts: [
      { k: 1, box: [[-400, -400, -100, 800, 800, 100]] },
      { k: 2, go: [0, 0, 150], tone: 1, box: [[-100, -100, 0, 200, 200, 10], [-60, -100, 10, 10, 200, 60], [50, -100, 10, 10, 200, 60], [-100, -100, 70, 200, 200, 10], [-5, -100, 80, 10, 200, 160]] },
      { k: 4, go: [0, 0, 330], rod: [-80, 80].flatMap(x => [-80, 80].map(y => [x, y, 10, 11, 14])) },
      { k: 3, go: [0, 0, up], box: cols(80, 560, 160) },
      ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ k: 5, go: [a * gap, b * gap, up], box: [a ? [a > 0 ? 100 : -100 - beam, -50, 100, beam, 100, 100] : [-50, b > 0 ? 100 : -100 - beam, 100, 100, beam, 100]] })),
      { k: 6, go: [190, 190, up], tone: 1, box: [[100, 50, 112, 6, 50, 76], [106, 50, 112, 104, 6, 76], [50, 100, 112, 50, 6, 76], [50, 106, 112, 6, 104, 76]] }],
      at: [[1, -1, -100, 400, -50], [2, -1, -80, 100, 75], [4, 1, 80, 80, 24], [3, 1, 100, 0, 520], [5, 1, 480, 50, 150], [6, 1, 180, 56, 150]] },
    2: { axes: [[0, 0]], parts: [
      { k: 1, box: [[-100, -100, -560, 200, 200, 412], [-100, -100, -148, 95, 200, 76], [5, -100, -148, 95, 200, 76]] },
      { k: 3, go: [0, 0, 230], tone: 1, box: [[-5, -75, -132, 10, 150, 60]] },
      { k: 2, go: [0, 0, 230], tone: 1, box: [[-100, -100, -72, 200, 200, 14], [-5, -100, -58, 10, 200, 116], [-100, -100, 58, 200, 200, 14]] },
      { k: 3, go: [0, 0, 230], tone: 1, box: [[-5, -75, 72, 10, 150, 60]] },
      { k: 4, go: [0, 0, 230], rod: [55, -55].flatMap(x => [-60, 60].map(y => [x, y, -58, 11, 12])) },
      { k: 1, go: [0, 0, 460], box: [[-100, -100, 72, 95, 200, 76], [5, -100, 72, 95, 200, 76], [-100, -100, 148, 200, 200, 412]] }],
      at: [[1, 1, 100, 0, -350], [2, -1, -60, 100, 65], [3, 1, 5, 20, 120], [4, 1, 55, 60, -46]] },
    4: { axes: [], parts: [
      { k: 7, box: [[-60, -20, -10, 860, 40, 10]] }, { k: 6, go: [0, 0, 60], rod: many(30, 160, 5, x => [x, 0, 0, 13, 22]) },
      { k: 3, go: [0, 0, 170], box: many(0, 160, 5, x => [x, -50, 22, 60, 100, 1100]) },
      { k: 5, go: [0, 260, 170], box: many(60, 160, 4, x => [x, -13, 560, 100, 26, 26]) }, { k: 4, go: [0, 0, 170], tone: 1, box: [[-90, -6, 567, 90, 12, 12], [700, -6, 567, 90, 12, 12]] },
      { k: 2, go: [0, 0, 290], rod: many(30, 160, 5, x => [x, 0, 1122, 8, 30]) }, { k: 1, go: [0, 0, 420], tone: 1, box: [[-60, -20, 1152, 860, 40, 10]] }],
      at: [[1, 1, 780, 0, 1162], [2, 1, 670, 0, 1145], [3, 1, 700, 0, 800], [4, 1, 770, 0, 575], [5, -1, 100, 13, 575], [6, -1, 30, 8, 12], [7, -1, -40, 20, -5]] },
    5: { axes: [], parts: [
      { k: 1, box: [[0, 0, -1000, 200, 200, 600], [0, 0, -400, 200, 70, 400], [0, 130, -400, 200, 70, 200], [0, 70, -400, 60, 60, 400], [0, 130, -200, 70, 70, 200], [130, 130, -200, 70, 70, 200]] },
      { k: 2, go: [420, 0, 0], box: [[60, 70, -200, 140, 60, 200], [200, 0, -200, 720, 200, 200]] },
      { k: 3, go: [420, 0, 0], box: [[60, 70, -380, 140, 60, 140], [200, 30, -380, 720, 140, 140]] },
      { k: 4, go: [0, 420, 0], box: [[70, 130, -200, 60, 70, 200], [0, 200, -200, 200, 720, 200]] },
      { k: 5, go: [0, 330, 0], out: () => [-1e9, -1e9, 199], rod: [], box: [[120, 0, -345, 20, 204, 20], [120, 0, -285, 20, 204, 20]] }],
      at: [[1, -1, 40, 200, -700], [2, 1, 700, 100, 0], [3, 1, 760, 170, -310], [4, -1, 100, 700, 0], [5, -1, 130, 204, -335]] },
    6: { axes: [[0, 0], [3000, 0], [0, 4000], [3000, 4000]], parts: [
      { k: 5, box: [0, 3000].flatMap(x => [0, 4000].map(y => [x - 400, y - 400, -200, 800, 800, 100])) },
      { k: 4, go: [0, 0, 260], tone: 1, box: [0, 3000].flatMap(x => [0, 4000].flatMap(y => [[x - 100, y - 100, -100, 200, 200, 20], [x - 60, y - 60, -80, 120, 120, 60], [x - 100, y - 100, -20, 200, 200, 20]])) },
      { k: 3, go: [0, 0, 700], box: [[-50, -700, 0, 100, 5400, 100], [2950, -700, 0, 100, 5400, 100], ...[0, 4000].flatMap(y => [[-700, y - 50, 0, 650, 100, 100], [50, y - 50, 0, 2900, 100, 100], [3050, y - 50, 0, 650, 100, 100]])] },
      { k: 2, go: [0, 0, 1150], box: many(750, 750, 3, x => [x - 25, 50, 0, 50, 3900, 100]) },
      { k: 1, go: [0, 0, 1900], box: [[0, 0, 100, 3000, 4000, 50]] }],
      at: [[1, 1, 3000, 1500, 125], [2, 1, 2275, 3700, 50], [3, 1, 3600, 4050, 50], [4, -1, 0, 4100, -50], [5, -1, -200, 4400, -150]] },
  };

  const list = {
    1: { title: 'Column foot', note: 'The column stands on a steel foot that is bolted to a concrete pad. A blade slides into a slot in the timber, so the joint can be opened again.', scale: 10, box: [-770, -720, 1540, 950], draw: foot,
      parts: { 1: 'Concrete pad, 800 × 800 mm', 2: 'Steel foot with blade', 3: 'Column, 200 × 200 mm', 4: 'Anchor bolt', 5: 'Floor beam, 100 mm deep', 6: 'Steel angle', 7: 'Floor panel, 50 mm', 8: 'Insulation layer', 9: 'Lining' },
      at: [[1, 1, 330, 50], [2, -1, -80, -86], [3, 1, 40, -480], [4, 1, 60, -15], [5, 1, 330, -140], [6, -1, -110, -150], [7, -1, -400, -225], [8, -1, -106, -420], [9, 1, 420, -265]] },
    2: { title: 'Floor and column joint', note: 'Between two columns sits a short steel piece as deep as the floor. It ties the lower column, the floor panels and the upper column together.', scale: 10, box: [-880, -620, 1760, 1250], draw: floor,
      parts: { 1: 'Column, 200 × 200 mm', 2: 'Steel joint piece', 3: 'Blade in the column', 4: 'Bolt', 5: 'Floor and ceiling board, 50 mm', 6: 'Panel core, 160 mm', 7: 'Timber joist, 150 mm', 8: 'Insulation layer', 9: 'Lining' },
      at: [[1, 1, 40, -400], [2, 1, 90, 65], [3, -1, -75, -110], [4, -1, -54, 53], [5, -1, -300, -105], [6, 1, 300, 10], [7, 1, 515, 30], [8, -1, -106, 330], [9, 1, 115, 420]] },
    3: { title: 'Roof edge and gutter', note: 'The gutter sits behind the edge beam. The pipe turns through the wall and runs down behind the boards, so the front stays plain timber.', scale: 10, box: [-370, -200, 1500, 1330], draw: eaves,
      parts: { 1: 'Edge beam, 200 × 150 mm', 2: 'Wall panel, 200 mm', 3: 'Timber boards', 4: 'Battens with air gap', 5: 'Half-round gutter', 6: 'Rainwater pipe', 7: 'Roof panel, about 14° in the detail', 8: 'Ceiling panel, 150 mm', 9: 'Insulation layer', 10: 'Lining' },
      at: [[1, -1, 60, 40], [2, 1, 150, 800], [3, -1, -90, 300], [4, -1, -40, 460], [5, 1, 230, 100], [6, -1, -40, 760], [7, 1, 700, 40], [8, 1, 700, 260], [9, 1, 500, 347], [10, 1, 215, 560]] },
    4: { title: 'Sun slats', note: 'Each batten is held between two steel tracks. A threaded rod halfway up, with a sleeve in every gap, keeps the distance equal.', scale: 5, box: [-420, -140, 840, 1240], draw: batten,
      parts: { 1: 'Steel top track', 2: 'Threaded pin', 3: 'Timber batten, 100 × 60 mm', 4: 'Threaded rod', 5: 'Spacer sleeve', 6: 'Tenon', 7: 'Steel base track', 8: 'Beam' },
      at: [[1, 1, 50, 5], [2, -1, -14, 22], [3, 1, 30, 240], [4, -1, 0, 449], [5, 1, 14, 449], [6, -1, -18, 882], [7, 1, 50, 895], [8, -1, -170, -50]] },
    5: { title: 'Pegged corner', note: 'At the corners the beams end in tenons. They slide into the head of the column, and timber pegs lock them without any steel.', scale: 0, parts: { 1: 'Column, 200 × 200 mm', 2: 'Edge beam', 3: 'Lower beam', 4: 'Cross beam', 5: 'Timber peg, 20 mm' } },
    6: { title: 'One floor bay', note: 'Every bay measures three by four metres: four pads, a frame, three joists and one panel. Sixteen panels make the two floors.', scale: 0, parts: { 1: 'Floor panel, 3 × 4 m', 2: 'Joist', 3: 'Floor beam', 4: 'Steel foot', 5: 'Concrete pad, 80 × 80 cm' } },
  };

  // where each detail sits on each drawing
  const pins = {
    aq_ground: { 1: [800, 267], 4: [1100, 533], 6: [700, 345] }, aq_upper: { 2: [1000, 267], 3: [800, 5], 4: [1200, 400] }, aq_found: { 1: [200, 267], 6: [500, 400] },
    aq_long: { 1: [1000, 423], 2: [1000, 227], 3: [800, 40], 4: [500, 140], 5: [200, 125], 6: [650, 423] }, aq_cross: { 1: [533, 423], 2: [267, 227], 4: [400, 140], 5: [267, 110], 6: [400, 423] },
    aq_front: { 1: [1000, 423], 4: [900, 320], 5: [200, 125] }, aq_right: { 1: [267, 423], 2: [267, 227], 4: [133, 320] }, aq_back: { 1: [200, 423], 3: [400, 45] }, aq_left: { 1: [267, 423], 4: [400, 180] },
  };
  DETAILS.aquilonia = DETAILS.kit(list, axo, pins, Object.fromEntries(Object.keys(pins).map(k => [k, 330])), 'aq_long');
})();
