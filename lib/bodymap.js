// Body figure for the speech bubble: an ordinary person who turns see-through (or X-ray)
// to show the organs a question is about. Coordinates: viewBox 0 0 260 600, feet at y = 548.
(function () {
  const C = 130;
  const SKIN = '#D9A07E', SKIN_LINE = '#B98463', HAIR = '#2A1A15';
  const mirror = (inner) => `<g transform="translate(260 0) scale(-1 1)">${inner}</g>`;

  function figure(g) {
    const f = g === 'female';
    const sh = f ? 50 : 58, ch = f ? 50 : 56, wa = f ? 34 : 42, hi = f ? 52 : 48;
    const ax = C - sh;
    return {
      ax,
      torso: `M${C - 12} 100 C${C - 30} 103 ${C - sh + 6} 106 ${C - sh} 116 C${C - sh - 6} 126 ${C - ch - 2} 140 ${C - ch} 160 C${C - ch + 4} 196 ${C - wa - 2} 222 ${C - wa} 246 C${C - wa - 2} 268 ${C - hi} 282 ${C - hi} 304 L${C + hi} 304 C${C + hi} 282 ${C + wa + 2} 268 ${C + wa} 246 C${C + wa + 2} 222 ${C + ch - 4} 196 ${C + ch} 160 C${C + ch + 2} 140 ${C + sh + 6} 126 ${C + sh} 116 C${C + sh - 6} 106 ${C + 30} 103 ${C + 12} 100 Z`,
      arm: `M${ax + 8} 110 C${ax - 8} 112 ${ax - 16} 126 ${ax - 16} 146 L${ax - 24} 222 C${ax - 27} 252 ${ax - 30} 284 ${ax - 30} 316 L${ax - 14} 316 C${ax - 12} 284 ${ax - 10} 254 ${ax - 6} 230 L${ax + 2} 172 Z`,
      hand: `M${ax - 30} 312 C${ax - 34} 330 ${ax - 32} 350 ${ax - 24} 358 C${ax - 16} 362 ${ax - 10} 350 ${ax - 12} 334 L${ax - 14} 312 Z`,
      leg: `M${C - hi + 2} 296 C${C - hi} 340 ${C - hi + 6} 380 ${C - hi + 10} 420 C${C - hi + 12} 452 ${C - hi + 16} 490 ${C - hi + 20} 526 L${C - 10} 526 C${C - 10} 490 ${C - 12} 452 ${C - 10} 420 C${C - 8} 380 ${C - 4} 346 ${C - 2} 318 Z`,
      foot: `M${C - hi + 18} 522 L${C - 8} 522 C${C - 6} 536 ${C - 8} 546 ${C - 18} 548 L${C - hi + 12} 548 C${C - hi + 4} 548 ${C - hi + 4} 540 ${C - hi + 12} 534 Z`,
      sleeve: `M${ax + 8} 110 C${ax - 8} 112 ${ax - 16} 126 ${ax - 17} 150 L${ax - 19} 174 L${ax + 3} 176 Z`,
      shirt: `M${C - 12} 100 C${C - 30} 103 ${C - sh + 6} 106 ${C - sh} 116 C${C - sh - 6} 126 ${C - ch - 2} 140 ${C - ch} 160 C${C - ch + 4} 196 ${C - wa - 2} 222 ${C - wa - 1} 262 L${C + wa + 1} 262 C${C + wa + 2} 222 ${C + ch - 4} 196 ${C + ch} 160 C${C + ch + 2} 140 ${C + sh + 6} 126 ${C + sh} 116 C${C + sh - 6} 106 ${C + 30} 103 ${C + 12} 100 Q${C} 112 ${C - 12} 100 Z`,
      shorts: `M${C - hi + 2} 258 L${C + hi - 2} 258 C${C + hi + 2} 290 ${C + hi + 2} 330 ${C + hi} 360 L${C + 6} 360 L${C} 330 L${C - 6} 360 L${C - hi} 360 C${C - hi - 2} 330 ${C - hi - 2} 290 ${C - hi + 2} 258 Z`,
    };
  }

  // One silhouette, drawn as a thick outline under a fill so overlapping parts merge cleanly.
  function silhouette(fg, fill, line, lw) {
    const parts = (attrs) => `<g ${attrs}>
      <ellipse cx="${C}" cy="46" rx="29" ry="35"/><ellipse cx="${C - 29}" cy="50" rx="5" ry="9"/><ellipse cx="${C + 29}" cy="50" rx="5" ry="9"/>
      <rect x="${C - 12}" y="74" width="24" height="34"/><path d="${fg.torso}"/>
      <path d="${fg.arm}"/><path d="${fg.hand}"/><path d="${fg.leg}"/><path d="${fg.foot}"/>
      ${mirror(`<path d="${fg.arm}"/><path d="${fg.hand}"/><path d="${fg.leg}"/><path d="${fg.foot}"/>`)}</g>`;
    return parts(`fill="${line}" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"`) + parts(`fill="${fill}"`);
  }

  function person(fg, g) {
    const f = g === 'female';
    const shirt = f ? '#C91429' : '#3E5C8A';
    const hairBack = f ? `<path d="M100 44 C98 14 116 6 130 6 C146 6 162 14 160 44 C162 70 164 96 160 112 L100 112 C96 96 98 70 100 44 Z" fill="${HAIR}"/>` : '';
    const hairTop = f
      ? `<path d="M101 46 C98 18 116 8 130 8 C148 8 162 20 159 46 C154 30 144 22 132 24 C122 26 110 30 101 46 Z" fill="${HAIR}"/>`
      : `<path d="M101 42 C100 18 114 9 130 9 C148 9 162 20 159 42 C155 32 147 26 135 26 C123 26 111 31 101 42 Z" fill="${HAIR}"/>`;
    return `${hairBack}${silhouette(fg, SKIN, SKIN_LINE, 3)}
      <path d="${fg.shirt}" fill="${shirt}"/><path d="${fg.sleeve}" fill="${shirt}"/>${mirror(`<path d="${fg.sleeve}" fill="${shirt}"/>`)}
      <path d="${fg.shorts}" fill="#34405A"/>
      ${hairTop}
      <g fill="${HAIR}"><ellipse cx="119" cy="49" rx="2.8" ry="3.3"/><ellipse cx="141" cy="49" rx="2.8" ry="3.3"/></g>
      <path d="M112 41 Q119 37 125 40 M135 40 Q141 37 148 41" stroke="${HAIR}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M129 52 Q126 59 129 61" stroke="${SKIN_LINE}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M122 67 Q130 73 138 67" stroke="#8E3A33" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  }

  // Organs: svg, halo spots [x, y, r] (also the pulse centre), and whether they show faintly for context.
  function organs(fg, g) {
    const ax = fg.ax, f = g === 'female';
    const vert = []; for (let y = 96; y <= 300; y += 11) vert.push(`<rect x="126" y="${y}" width="8" height="8" rx="2.5"/>`);
    const ribs = []; for (let i = 0; i < 7; i++) { const y = 126 + i * 12; ribs.push(`<path d="M128 ${y} C112 ${y - 4} 94 ${y + 2} 90 ${y + 14}"/><path d="M132 ${y} C148 ${y - 4} 166 ${y + 2} 170 ${y + 14}"/>`); }
    const joints = [[ax + 4, 120], [ax - 20, 222], [ax - 22, 316], [C - 32, 300], [C - 26, 420], [C - 18, 524]];
    const ring = ([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#E5525F" opacity=".35"/><circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#C91429" stroke-width="2.5"/>`;
    const brainPath = 'M106 32 C104 18 116 12 130 12 C144 12 156 18 154 32 C155 44 146 50 130 50 C114 50 105 44 106 32 Z';
    const brainFolds = '<path d="M130 14 C126 24 134 34 130 48 M114 22 C120 26 118 34 110 38 M146 22 C140 26 142 34 150 38 M118 44 C124 40 128 43 126 49 M142 44 C136 40 132 43 134 49" stroke="#D9707E" stroke-width="2" fill="none" stroke-linecap="round"/>';
    const star = (x, y, r) => `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z" fill="#F2A900"/>`;
    const list = {
      spine: { ctx: true, h: [], svg: `<g fill="#F3E6CF" stroke="#C9B48C" stroke-width="1">${vert.join('')}</g>` },
      vessels: { h: [], svg: `<g fill="none" stroke-linecap="round" stroke-width="2.6">
        <path stroke="#3D6FD8" d="M135 300 L135 156 M135 300 C146 316 154 340 155 420 C156 470 154 500 152 526 M135 300 C126 316 120 340 119 420 C118 470 116 500 116 526 M137 146 C154 140 ${262 - ax - 6} 136 ${262 - ax + 8} 152 C${262 - ax + 18} 196 ${262 - ax + 24} 254 ${262 - ax + 28} 316 M123 146 C106 140 ${ax + 4} 136 ${ax - 10} 152 C${ax - 20} 196 ${ax - 26} 254 ${ax - 30} 316 M136 144 L139 84"/>
        <path stroke="#E0303F" d="M134 156 C130 142 126 142 127 150 L127 300 M127 300 C118 316 112 340 111 420 C110 470 110 500 112 526 M127 300 C138 316 146 340 147 420 C148 470 148 500 146 526 M127 146 C110 138 ${ax + 10} 132 ${ax - 4} 146 C${ax - 14} 190 ${ax - 20} 250 ${ax - 24} 316 M133 146 C150 138 ${260 - ax - 10} 132 ${260 - ax + 4} 146 C${260 - ax + 14} 190 ${260 - ax + 20} 250 ${260 - ax + 24} 316 M126 144 L122 82"/></g>` },
      kidneys: { h: [[107, 256, 14], [153, 256, 14]], svg: `<path d="M110 238 C100 238 96 248 97 258 C98 268 104 274 112 272 C117 271 117 265 114 261 C112 257 113 252 116 249 C119 244 116 238 110 238 Z" fill="#B84A4A"/>${mirror('<path d="M110 238 C100 238 96 248 97 258 C98 268 104 274 112 272 C117 271 117 265 114 261 C112 257 113 252 116 249 C119 244 116 238 110 238 Z" fill="#B84A4A"/>')}
        <path d="M114 262 C120 276 124 290 127 302 M146 262 C140 276 136 290 133 302" stroke="#E7A3A3" stroke-width="2.5" fill="none"/>` },
      lungs: { ctx: true, h: [[106, 166, 26], [154, 166, 26]], svg: `<path d="M124 124 C112 118 92 130 88 158 C84 186 90 206 106 206 C118 206 124 196 124 182 Z" fill="#F28B95"/>
        <path d="M136 124 C148 118 168 130 172 158 C176 186 170 206 154 206 C142 206 136 196 136 182 Z" fill="#F28B95"/>
        <path d="M130 108 V128 M130 128 L118 142 M130 128 L142 142 M118 142 L108 160 M142 142 L152 160" stroke="#E5525F" stroke-width="3" fill="none" stroke-linecap="round"/>` },
      heart: { ctx: true, h: [[140, 170, 18]], svg: `<path d="M134 154 C132 144 140 140 146 146" stroke="#9E0F20" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M140 190 C126 180 119 171 120 162 C121 154 129 150 135 154 C138 156 140 159 140 161 C141 157 145 153 150 153 C157 154 161 161 158 169 C155 177 149 183 140 190 Z" fill="#C91429"/>` },
      liver: { ctx: true, h: [[114, 218, 22]], svg: '<path d="M88 210 C92 198 118 196 138 200 C146 204 142 214 134 220 C120 232 102 238 94 234 C86 228 84 218 88 210 Z" fill="#A33A2E"/>' },
      gallbladder: { h: [[112, 234, 9]], svg: '<ellipse cx="112" cy="234" rx="5" ry="7" fill="#6FA34F"/>' },
      stomach: { ctx: true, h: [[148, 224, 20]], svg: `<path d="M132 186 C134 194 138 198 141 205" stroke="#F28B95" stroke-width="5" fill="none"/>
        <path d="M140 204 C152 196 168 204 166 222 C164 238 150 248 136 246 C126 244 124 236 132 232 C142 228 146 222 140 214 Z" fill="#F28B95"/>` },
      pancreas: { h: [[136, 249, 16]], svg: '<path d="M110 248 C122 242 144 244 160 240 C166 244 162 252 156 253 C140 256 122 256 110 254 Z" fill="#F5C48A"/>' },
      intestines: { ctx: true, h: [[130, 282, 28]], svg: `<path d="M106 300 L106 260 Q106 254 112 254 L148 254 Q154 254 154 260 L154 296 Q154 306 142 306 L134 306 L131 316" stroke="#D98A6A" stroke-width="9" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
        <path d="M116 264 C124 260 136 268 146 264 C150 272 138 276 128 274 C118 272 112 278 116 284 C126 288 138 282 146 288 C148 296 134 298 124 296" stroke="#F0A58E" stroke-width="6" fill="none" stroke-linecap="round"/>` },
      rectum: { h: [[131, 316, 9]], svg: '<circle cx="131" cy="316" r="5" fill="#C9584A"/>' },
      bladder: { h: [[130, 306, 13]], svg: '<ellipse cx="130" cy="306" rx="12" ry="9" fill="#F5D36B"/>' },
      brain: { ctx: true, h: [[130, 32, 26]], svg: `<path d="${brainPath}" fill="#F4A7AE"/>${brainFolds}` },
      mind: { h: [[130, 32, 28]], svg: `<path d="${brainPath}" fill="#B79BE0"/>${brainFolds.replace('#D9707E', '#8C6CC8')}${star(100, 18, 7)}${star(162, 24, 6)}${star(150, 2, 5)}` },
      eyes: { h: [[119, 50, 9], [141, 50, 9]], svg: '<g fill="#fff" stroke="#2E5E99" stroke-width="1.5"><ellipse cx="119" cy="50" rx="6.5" ry="4.8"/><ellipse cx="141" cy="50" rx="6.5" ry="4.8"/></g><circle cx="119" cy="50" r="2.7" fill="#3D6FD8"/><circle cx="141" cy="50" r="2.7" fill="#3D6FD8"/>' },
      ears: { h: [[100, 51, 10], [160, 51, 10]], svg: `<path d="M102 42 C95 41 93 50 95 56 C97 61 101 61 103 58" fill="#F28B95" stroke="#C91429" stroke-width="2"/>${mirror('<path d="M102 42 C95 41 93 50 95 56 C97 61 101 61 103 58" fill="#F28B95" stroke="#C91429" stroke-width="2"/>')}` },
      nose: { h: [[130, 59, 9]], svg: '<path d="M130 50 L124 63 Q130 67 136 63 Z" fill="#F28B95" stroke="#C91429" stroke-width="1.5"/>' },
      mouth: { h: [[130, 70, 11]], svg: '<rect x="121" y="66" width="18" height="8" rx="4" fill="#fff" stroke="#C91429" stroke-width="2"/><path d="M127 66 V74 M133 66 V74" stroke="#E0C8C8" stroke-width="1"/>' },
      throat: { h: [[130, 96, 14]], svg: `<rect x="125" y="80" width="10" height="40" rx="5" fill="#F7C1C7"/>
        <path d="M130 96 C126 88 118 88 117 95 C116 103 122 106 127 103 L130 100 L133 103 C138 106 144 103 143 95 C142 88 134 88 130 96 Z" fill="#C91429"/>` },
      legVeins: { h: [[103, 476, 14], [157, 476, 14]], svg: `<path d="M104 436 C98 452 110 462 102 478 C96 492 106 502 104 516" stroke="#5B4FC0" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="102" cy="478" r="3.5" fill="#7C6AD6"/>
        ${mirror('<path d="M104 436 C98 452 110 462 102 478 C96 492 106 502 104 516" stroke="#5B4FC0" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="102" cy="478" r="3.5" fill="#7C6AD6"/>')}` },
      nerves: { h: [], svg: `<g stroke="#E2A400" fill="none" stroke-linecap="round"><path d="M130 50 V300" stroke-width="3"/>
        <path d="M130 120 C112 124 ${ax + 2} 130 ${ax - 10} 160 L${ax - 22} 316 M130 120 C148 124 ${258 - ax} 130 ${270 - ax} 160 L${282 - ax} 316 M130 300 C118 330 112 380 112 526 M130 300 C142 330 148 380 148 526 M130 160 L100 172 M130 160 L160 172 M130 200 L104 210 M130 200 L156 210 M130 240 L106 250 M130 240 L154 250" stroke-width="1.6"/></g>` },
      joints: { h: [], svg: joints.map(ring).join('') + mirror(joints.map(ring).join('')) },
    };
    if (f) {
      list.uterus = { h: [[130, 298, 16]], svg: `<path d="M120 288 C112 284 108 288 106 292 M140 288 C148 284 152 288 154 292" stroke="#E58FB0" stroke-width="2.5" fill="none"/>
        <circle cx="105" cy="294" r="4" fill="#F2B6CC"/><circle cx="155" cy="294" r="4" fill="#F2B6CC"/>
        <path d="M119 286 C119 300 125 310 130 316 C135 310 141 300 141 286 C136 290 124 290 119 286 Z" fill="#E58FB0"/>` };
      list.breasts = { h: [[112, 162, 16], [148, 162, 16]], svg: '<g fill="none" stroke="#E58FB0" stroke-width="3"><circle cx="112" cy="162" r="13"/><circle cx="148" cy="162" r="13"/></g><circle cx="152" cy="157" r="3.2" fill="#C91429"/>' };
      list.baby = { h: [[130, 282, 34]], svg: `<ellipse cx="130" cy="282" rx="27" ry="32" fill="#F9D3DF" stroke="#E58FB0" stroke-width="3"/>
        <path d="M130 276 C118 280 116 298 128 304 C138 308 148 300 146 290" stroke="#E8A9BE" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="137" cy="270" r="9" fill="#E8A9BE"/>` };
    } else {
      list.prostate = { h: [[130, 318, 8]], svg: '<ellipse cx="130" cy="318" rx="6" ry="4.5" fill="#C77DB5"/>' };
      list.groin = { h: [[130, 334, 14]], svg: '<ellipse cx="130" cy="334" rx="13" ry="9" fill="none" stroke="#C77DB5" stroke-width="3" stroke-dasharray="4 3"/>' };
    }
    const skeleton = `<g fill="none" stroke="#E6F1FF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="130" cy="40" rx="24" ry="28"/><path d="M112 58 C116 76 144 76 148 58"/><circle cx="120" cy="44" r="5"/><circle cx="140" cy="44" r="5"/>
      <path d="M130 70 V300" stroke-dasharray="7 3"/><path d="M128 110 C112 106 ${ax + 18} 108 ${ax + 4} 116 M132 110 C148 106 ${242 - ax} 108 ${256 - ax} 116"/>
      ${ribs.join('')}<path d="M130 116 V194"/>
      <path d="M98 282 C100 302 118 314 130 314 C142 314 160 302 162 282 C152 292 142 294 130 294 C118 294 108 292 98 282 Z"/>
      <path d="M${ax + 4} 120 L${ax - 20} 222 L${ax - 22} 312"/><path d="M${256 - ax} 120 L${280 - ax} 222 L${282 - ax} 312"/>
      <path d="M106 306 L104 420 L110 522"/><path d="M154 306 L156 420 L150 522"/><circle cx="104" cy="420" r="5"/><circle cx="156" cy="420" r="5"/></g>`;
    return { list, skeleton };
  }

  const ORDER = ['spine', 'vessels', 'kidneys', 'lungs', 'heart', 'liver', 'gallbladder', 'stomach', 'pancreas', 'intestines', 'rectum', 'bladder',
    'prostate', 'groin', 'uterus', 'baby', 'breasts', 'legVeins', 'nerves', 'brain', 'mind', 'eyes', 'ears', 'nose', 'mouth', 'throat', 'joints'];
  const MODES = ['person', 'scan', 'xray', 'height', 'weight'];
  const HEAD = ['brain', 'mind', 'eyes', 'ears', 'nose', 'mouth', 'throat'];
  const FULL_VIEW = [0, 0, 260, 600], HEAD_VIEW = [78, -2, 104, 240];   // same aspect ratio
  // Phones (BodyMap.tight): the view hugs the figure so it is drawn larger; it widens again when the height ruler or
  // the scale is showing, so those are never cut off.
  const TIGHT_VIEW = [34, 0, 192, 554];

  // Target state for a body spec such as ['heart', 'vessels'] or ['xray', 'joints'].
  function state(spec) {
    const s = { glass: 0, xray: 0, scan: 0, height: 0, weight: 0, skel: 0 };
    const list = spec || ['person'];
    const organsOn = list.filter((x) => !MODES.includes(x));
    if (list.includes('xray')) { s.xray = 1; s.skel = 1; }
    if (organsOn.length || list.includes('scan') || list.includes('xray')) s.glass = 1;
    if (list.includes('scan')) s.scan = 1;
    if (list.includes('height')) s.height = 1;
    if (list.includes('weight')) s.weight = 1;
    for (const id of ORDER) s['o_' + id] = organsOn.includes(id) ? 1 : 0;
    s.context = s.glass && !s.xray ? 1 : 0;
    s.zoom = organsOn.length && organsOn.every((id) => HEAD.includes(id)) ? 1 : 0;   // close-up on the head
    return s;
  }
  const blend = (a, b, u) => { const o = {}; for (const k in b) o[k] = (a[k] || 0) + (b[k] - (a[k] || 0)) * u; return o; };

  function create(host, gender) {
    const g = gender === 'female' ? 'female' : 'male';
    const fg = figure(g);
    const { list, skeleton } = organs(fg, g);
    const ids = ORDER.filter((id) => list[id]);
    host.innerHTML = `<svg viewBox="0 0 260 600" xmlns="http://www.w3.org/2000/svg" class="bodymap">
      <defs>
        <linearGradient id="bmGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEF6FF"/><stop offset="1" stop-color="#D3E6F8"/></linearGradient>
        <linearGradient id="bmScan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#39C6F4" stop-opacity="0"/><stop offset="1" stop-color="#39C6F4" stop-opacity=".55"/></linearGradient>
        <filter id="bmGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <g class="bm-glass">${silhouette(fg, 'url(#bmGlass)', '#7FA9D6', 3)}</g>
      <g class="bm-xray">${silhouette(fg, '#16243A', '#5D86B8', 3)}</g>
      <g class="bm-skel">${skeleton}</g>
      <g class="bm-halos">${ids.map((id) => `<g data-h="${id}">${list[id].h.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 1.5}" fill="#E5525F" opacity=".22"/>`).join('')}</g>`).join('')}</g>
      <g class="bm-organs">${ids.map((id) => `<g data-o="${id}">${list[id].svg}</g>`).join('')}</g>
      <g class="bm-person">${person(fg, g)}</g>
      <g class="bm-height"><path d="M232 10 V548" stroke="#C91429" stroke-width="3"/><path d="M224 20 L232 8 L240 20 M224 538 L232 550 L240 538" stroke="#C91429" stroke-width="3" fill="none" stroke-linejoin="round"/>
        <path d="M196 8 H244 M196 550 H244" stroke="#C91429" stroke-width="2" stroke-dasharray="5 4"/>
        <text x="250" y="280" transform="rotate(-90 250 280)" text-anchor="middle" font-size="17" font-weight="700" fill="#C91429" font-family="Avenir Next, Segoe UI, Arial">HEIGHT</text></g>
      <g class="bm-weight"><rect x="62" y="550" width="136" height="24" rx="9" fill="#34405A"/><rect x="110" y="555" width="40" height="14" rx="4" fill="#fff"/>
        <text x="130" y="566" text-anchor="middle" font-size="11" font-weight="700" fill="#34405A" font-family="Avenir Next, Segoe UI, Arial">kg</text></g>
      <g class="bm-scan"><rect x="8" y="-30" width="244" height="30" fill="url(#bmScan)"/><rect x="8" y="0" width="244" height="3.5" rx="1.5" fill="#39C6F4"/></g>
    </svg>`;
    const q = (sel) => host.querySelector(sel);
    const svgEl = q('svg');
    let lastView = '';
    const els = {
      glass: q('.bm-glass'), xray: q('.bm-xray'), skel: q('.bm-skel'), person: q('.bm-person'), height: q('.bm-height'), weight: q('.bm-weight'), scan: q('.bm-scan'),
      organs: ids.map((id) => ({ id, el: q(`[data-o="${id}"]`), halo: q(`[data-h="${id}"]`), ctx: !!list[id].ctx, c: list[id].h.length ? avg(list[id].h) : null, glow: false })),
    };
    return {
      gender: g,
      apply(s, t) {
        const op = (el, v) => { el.style.opacity = v.toFixed(3); el.style.display = v < 0.005 ? 'none' : ''; };
        const wide = Math.max(s.height || 0, s.weight || 0);
        const base = window.BodyMap.tight ? TIGHT_VIEW.map((v, i) => v + (FULL_VIEW[i] - v) * wide) : FULL_VIEW;
        const view = base.map((v, i) => (v + (HEAD_VIEW[i] - v) * s.zoom).toFixed(2)).join(' ');
        if (view !== lastView) { svgEl.setAttribute('viewBox', view); lastView = view; }
        op(els.person, 1 - s.glass);
        op(els.glass, s.glass * (1 - s.xray));
        op(els.xray, s.xray);
        op(els.skel, s.skel);
        op(els.height, s.height);
        op(els.weight, s.weight);
        op(els.scan, s.scan * s.glass);
        if (s.scan > 0.005) els.scan.setAttribute('transform', `translate(0 ${10 + 540 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 3.2))})`);
        for (const o of els.organs) {
          const on = s['o_' + o.id] || 0;
          const v = Math.max(on, (o.ctx ? 0.13 : 0) * s.context * (1 - 0.6 * s.zoom)) * s.glass;
          op(o.el, v);
          op(o.halo, on * s.glass * (0.65 + 0.35 * Math.sin(t * Math.PI * 2 * 1.2)));
          if (o.c) {
            const k = 1 + 0.05 * on * Math.sin(t * Math.PI * 2 * 1.2);
            o.el.setAttribute('transform', `translate(${o.c[0]} ${o.c[1]}) scale(${k.toFixed(4)}) translate(${-o.c[0]} ${-o.c[1]})`);
          }
          const glow = on > 0.5;
          if (glow !== o.glow) { glow ? o.el.setAttribute('filter', 'url(#bmGlow)') : o.el.removeAttribute('filter'); o.glow = glow; }
        }
      },
    };
  }
  const avg = (pts) => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];

  window.BodyMap = { create, state, blend, tight: false };
})();
