// Shared stage: background, top bar, speech bubble (text + body figure) and the animated presenter.
// The video (scene/scene.js) and the interactive app (app/app.js) both drive it with their own clocks.
(function () {
  const SK = '#C98B67', HO = '#9A5F40';
  const DUR = 0.5;                       // gesture transition time
  // Per layout: canvas size, speech bubble box [x0, y0, x1, y1], where its pointer meets the presenter,
  // the presenter's position and size [x, y, scale], and the floor line.
  const LAYOUT = {
    video: { w: 1920, h: 1080, bubble: [810, 140, 1860, 812], tail: { side: 'left', tip: [622, 304], base: [262, 352] }, char: [440, 150, 1], floor: 1012 },
    app: { w: 1920, h: 1080, bubble: [810, 140, 1860, 676], tail: { side: 'left', tip: [672, 382], base: [338, 428] }, char: [585, 305, 0.82], floor: 1012 },
    vertical: { w: 1080, h: 1920, bubble: [40, 180, 1040, 1080], tail: { side: 'bottom', tip: [262, 1112], base: [210, 320] }, char: [265, 1124, 0.66], floor: 1712 },
    // Phones: no fixed canvas. The page is laid out with CSS, and the presenter is drawn in her own tile from the
    // head to mid-thigh, with room on the right for her gestures (this box is that tile's view).
    mobile: { w: 680, h: 650, char: [260, 46, 1] },
  };

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (u) => u * u * (3 - 2 * u);
  const easeOutBack = (u) => { const c = 1.6; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const lerpAng = (a, b, u) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * u; };
  const rad = (d) => d * Math.PI / 180;

  // A value that eases from wherever it was towards each new target. Events must be added in time order.
  class Track {
    constructor(initial, blend, dur = DUR) { this.blend = blend; this.dur = dur; this.ev = [{ t: -1e9, start: initial, target: initial }]; }
    set(t, target) { this.ev.push({ t, start: this.at(t), target }); }
    at(t) {
      let i = this.ev.length - 1;
      while (i > 0 && this.ev[i].t > t) i--;
      const e = this.ev[i];
      return this.blend(e.start, e.target, ease(clamp((t - e.t) / this.dur)));
    }
  }

  // ---------- Presenter poses ----------
  // Character-local coordinates: x = 0 is her centre line, y = 0 the top of her head, feet at y = 860.
  // A = arm on the left of the screen, B = arm nearer the bubble. e = elbow, w = wrist, ha = hand direction (deg).
  const SH = { A: [-92, 214], B: [92, 214] };
  const RA = { e: [-112, 352], w: [-122, 482], ha: 95, h: 'relax' };
  const RB = { e: [112, 352], w: [122, 482], ha: 85, h: 'relax' };
  const POSES = {
    rest: { A: RA, B: RB },
    clasp: { A: { e: [-120, 345], w: [-30, 408], ha: -4, h: 'clasp' }, B: { e: [120, 345], w: [30, 408], ha: 184, h: 'clasp' }, tilt: 4, nod: 1 },
    namaste: { A: { e: [-140, 332], w: [-13, 306], ha: -84, h: 'flat' }, B: { e: [140, 332], w: [13, 306], ha: -96, h: 'flat' }, tilt: -2 },
    wave: { A: RA, B: { e: [205, 236], w: [222, 104], ha: -82, h: 'open' }, osc: 1, tilt: -3 },
    pointBubble: { A: RA, B: { e: [210, 262], w: [318, 222], ha: -6, h: 'point' }, look: [1, -0.2], tilt: -2, beat: 1 },
    present: { A: RA, B: { e: [196, 336], w: [300, 312], ha: -28, h: 'open' }, look: [1, 0], tilt: -2, beat: 1 },
    shrug: { A: { e: [-178, 332], w: [-246, 294], ha: -150, h: 'open' }, B: { e: [178, 332], w: [246, 294], ha: -30, h: 'open' }, tilt: 3, brow: 1, beat: 0.5 },
    height: { A: RA, B: { e: [150, 80], w: [70, -24], ha: 180, h: 'flat' }, look: [0.2, -1] },
    eye: { A: RA, B: { e: [150, 290], w: [104, 128], ha: -148, h: 'point' } },
    nose: { A: RA, B: { e: [150, 296], w: [82, 140], ha: -160, h: 'point' } },
    ear: { A: RA, B: { e: [186, 240], w: [142, 100], ha: 178, h: 'point' }, tilt: -3 },
    throat: { A: RA, B: { e: [160, 310], w: [80, 188], ha: -168, h: 'point' }, tilt: -4, look: [0, -0.3] },
    mouth: { A: RA, B: { e: [152, 296], w: [94, 150], ha: -163, h: 'point' } },
    temple: { A: RA, B: { e: [190, 232], w: [124, 104], ha: -140, h: 'point' }, tilt: 2 },
    heart: { A: RA, B: { e: [160, 362], w: [96, 300], ha: 172, h: 'flat' } },
    chest: { A: { e: [-160, 362], w: [-96, 296], ha: 8, h: 'flat' }, B: { e: [160, 362], w: [96, 296], ha: 172, h: 'flat' } },
    stomach: { A: RA, B: { e: [148, 346], w: [96, 386], ha: 178, h: 'flat' } },
    belly: { A: { e: [-140, 382], w: [-90, 432], ha: 6, h: 'flat' }, B: { e: [150, 330], w: [94, 372], ha: 176, h: 'flat' }, look: [0, 0.6], tilt: 3 },
    flanks: { A: { e: [-178, 318], w: [-104, 392], ha: 110, h: 'flat' }, B: { e: [178, 318], w: [104, 392], ha: 70, h: 'flat' } },
    legs: { A: RA, B: { e: [150, 350], w: [150, 480], ha: 118, h: 'point' }, look: [0.3, 1], tilt: 4 },
  };

  function armPolar(side, p) {
    const S = SH[side];
    const t1 = Math.atan2(p.e[1] - S[1], p.e[0] - S[0]), l1 = Math.hypot(p.e[0] - S[0], p.e[1] - S[1]);
    const t2 = Math.atan2(p.w[1] - p.e[1], p.w[0] - p.e[0]), l2 = Math.hypot(p.w[0] - p.e[0], p.w[1] - p.e[1]);
    return { t1, l1, t2, l2, ha: rad(p.ha), h: p.h };
  }
  const P = {};
  for (const [k, p] of Object.entries(POSES)) {
    P[k] = { A: armPolar('A', p.A), B: armPolar('B', p.B), lx: (p.look || [0, 0])[0], ly: (p.look || [0, 0])[1],
      tilt: p.tilt || 0, nod: p.nod || 0, osc: p.osc || 0, brow: p.brow || 0, beat: p.beat || 0 };
  }
  const blendArm = (a, b, u) => ({ t1: lerpAng(a.t1, b.t1, u), l1: lerp(a.l1, b.l1, u), t2: lerpAng(a.t2, b.t2, u), l2: lerp(a.l2, b.l2, u),
    ha: lerpAng(a.ha, b.ha, u), h: u < 0.5 ? a.h : b.h });
  const blendPose = (a, b, u) => ({ A: blendArm(a.A, b.A, u), B: blendArm(a.B, b.B, u),
    lx: lerp(a.lx, b.lx, u), ly: lerp(a.ly, b.ly, u), tilt: lerp(a.tilt, b.tilt, u), nod: lerp(a.nod, b.nod, u),
    osc: lerp(a.osc, b.osc, u), brow: lerp(a.brow, b.brow, u), beat: lerp(a.beat, b.beat, u) });

  // ---------- Markup ----------
  const BG = ({ w, h, char, floor }) => `<svg class="layer" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="bgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".72" stop-color="#FBF4F2"/><stop offset="1" stop-color="#F5EAE7"/></linearGradient>
      <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FCE8EA" stop-opacity="1"/><stop offset=".7" stop-color="#FCE8EA" stop-opacity=".6"/><stop offset="1" stop-color="#FCE8EA" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bgG)"/>
    <circle cx="${char[0]}" cy="${char[1] + 460 * char[2]}" r="${440 * char[2]}" fill="url(#glow)"/>
    <rect y="${floor}" width="${w}" height="${h - floor}" fill="#F2E4E0"/>
    <line x1="0" y1="${floor}" x2="${w}" y2="${floor}" stroke="#E8D5D0" stroke-width="2"/>
    ${w > h ? `<g fill="#E9B8BF" opacity=".55">
      <path d="M86 268 h12 v-12 h12 v12 h12 v12 h-12 v12 h-12 v-12 h-12 z"/><path d="M722 196 h9 v-9 h9 v9 h9 v9 h-9 v9 h-9 v-9 h-9 z"/>
      <path d="M118 850 h9 v-9 h9 v9 h9 v9 h-9 v9 h-9 v-9 h-9 z"/><path d="M738 900 h12 v-12 h12 v12 h12 v12 h-12 v12 h-12 v-12 h-12 z"/>
    </g>
    <circle cx="60" cy="560" r="10" fill="#F2A900" opacity=".25"/><circle cx="770" cy="640" r="7" fill="#F2A900" opacity=".3"/>` : ''}
  </svg>`;
  // Rounded speech bubble whose pointer comes off the left edge (landscape) or the bottom edge (vertical).
  function bubble({ w, h, bubble: [x0, y0, x1, y1], tail }) {
    const r = 40, [tx, ty] = tail.tip, [a, b] = tail.base;
    const d = tail.side === 'left'
      ? `M${x0 + r} ${y0} H${x1 - r} Q${x1} ${y0} ${x1} ${y0 + r} V${y1 - r} Q${x1} ${y1} ${x1 - r} ${y1} H${x0 + r} Q${x0} ${y1} ${x0} ${y1 - r} V${b} L${tx} ${ty} L${x0} ${a} V${y0 + r} Q${x0} ${y0} ${x0 + r} ${y0} Z`
      : `M${x0 + r} ${y0} H${x1 - r} Q${x1} ${y0} ${x1} ${y0 + r} V${y1 - r} Q${x1} ${y1} ${x1 - r} ${y1} H${b} L${tx} ${ty} L${a} ${y1} H${x0 + r} Q${x0} ${y1} ${x0} ${y1 - r} V${y0 + r} Q${x0} ${y0} ${x0 + r} ${y0} Z`;
    return `<svg id="bubbleShape" class="layer" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="#fff" stroke="#EFC9CE" stroke-width="3"/></svg>`;
  }
  const eye = (id, x, lash) => `<g id="${id}" transform="translate(${x} 93)"><g class="lid">
      <ellipse rx="11.5" ry="8.5" fill="#fff"/>
      <g clip-path="url(#clip${id})"><g class="iris"><circle r="6.8" fill="#3B2418"/><circle r="3.2" fill="#0E0E0E"/><circle cx="-2" cy="-2.4" r="1.9" fill="#fff"/></g></g>
      <path d="${lash}" stroke="#2A1A15" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
  const PRESENTER = ({ w, h, char: [cx, cy, cs] }) => `<svg id="presenter" class="layer" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="coatG" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#EDF0F4"/><stop offset=".22" stop-color="#FFFFFF"/><stop offset=".78" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E9EDF2"/></linearGradient>
      <clipPath id="clipeyeL"><ellipse cx="0" cy="0" rx="11.5" ry="8.5"/></clipPath>
      <clipPath id="clipeyeR"><ellipse cx="0" cy="0" rx="11.5" ry="8.5"/></clipPath>
      <clipPath id="clipMouth"><path id="mClip" d=""/></clipPath>
    </defs>
    <g transform="translate(${cx} ${cy}) scale(${cs})">
      <ellipse cx="0" cy="864" rx="150" ry="15" fill="#34405A" opacity=".13"/>
      <g id="sway">
        <g id="backHairG"><path d="M-66 72 C-72 12 -32 -8 2 -8 C40 -8 76 14 70 74 C70 112 76 152 86 192 C72 208 44 206 30 192 L-30 192 C-44 206 -72 208 -86 192 C-76 152 -68 112 -66 72 Z" fill="#2A1A15"/></g>
        <path d="M-82 520 L-74 836 L-24 836 L-6 552 L-6 520 Z" fill="#34405A"/>
        <path d="M82 520 L74 836 L24 836 L6 552 L6 520 Z" fill="#3B4864"/>
        <path d="M-80 832 L-22 832 C-16 846 -20 858 -30 861 L-96 861 C-106 861 -104 846 -90 840 Z" fill="#1F2430"/>
        <path d="M80 832 L22 832 C16 846 20 858 30 861 L96 861 C106 861 104 846 90 840 Z" fill="#1F2430"/>
        <path d="M-19 136 L-19 222 L19 222 L19 136 Z" fill="${SK}"/>
        <path d="M-19 146 Q0 176 19 146 L19 136 L-19 136 Z" fill="#A86C4B" opacity=".55"/>
        <path d="M-42 184 C-74 188 -100 198 -106 232 L-116 540 Q-116 552 -102 552 L102 552 Q116 552 116 540 L106 232 C100 198 74 188 42 184 Z" fill="url(#coatG)" stroke="#D5DBE3" stroke-width="3"/>
        <path d="M-40 184 L-30 186 Q0 226 30 186 L40 184 L0 306 Z" fill="#C91429"/>
        <path d="M-42 183 L0 308 L-16 332 L-70 252 L-58 212 Z" fill="#fff" stroke="#D5DBE3" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M42 183 L0 308 L16 332 L70 252 L58 212 Z" fill="#fff" stroke="#D5DBE3" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M0 312 V552" stroke="#D5DBE3" stroke-width="3"/>
        <g fill="#C9D1DC"><circle cx="-14" cy="372" r="5"/><circle cx="-14" cy="440" r="5"/><circle cx="-14" cy="508" r="5"/></g>
        <path d="M-98 452 H-46 M46 452 H98" stroke="#D5DBE3" stroke-width="3"/>
        <rect x="58" y="270" width="6" height="24" rx="2" fill="#C91429"/><rect x="68" y="274" width="6" height="20" rx="2" fill="#34405A"/>
        <path d="M48 292 H92" stroke="#D5DBE3" stroke-width="3"/>
        <rect x="52" y="304" width="38" height="28" rx="4" fill="#fff" stroke="#C91429" stroke-width="2"/><rect x="52" y="304" width="38" height="9" rx="2" fill="#C91429"/>
        <path d="M58 320 H84 M58 326 H76" stroke="#9AA7B8" stroke-width="2"/>
        <path d="M-30 196 C-42 240 -46 288 -30 320" fill="none" stroke="#34405A" stroke-width="7" stroke-linecap="round"/>
        <path d="M30 196 C42 232 44 262 34 290" fill="none" stroke="#34405A" stroke-width="7" stroke-linecap="round"/>
        <circle cx="34" cy="294" r="5" fill="#9AA7B8"/><circle cx="-28" cy="332" r="13" fill="#C9D1DC" stroke="#6B7A93" stroke-width="4"/>
        <g id="headG">
          <ellipse cx="-58" cy="96" rx="10" ry="17" fill="${SK}"/><ellipse cx="58" cy="96" rx="10" ry="17" fill="${SK}"/>
          <path d="M-60 88 Q-65 96 -59 106 M60 88 Q65 96 59 106" stroke="#A0623F" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <circle cx="-58" cy="116" r="4.5" fill="#F2A900"/><circle cx="58" cy="116" r="4.5" fill="#F2A900"/>
          <path d="M-56 86 C-56 36 -28 18 0 18 C28 18 56 36 56 86 C56 126 38 156 0 162 C-38 156 -56 126 -56 86 Z" fill="${SK}"/>
          <ellipse cx="-33" cy="122" rx="11" ry="7" fill="#E07B6A" opacity=".3"/><ellipse cx="33" cy="122" rx="11" ry="7" fill="#E07B6A" opacity=".3"/>
          <path d="M-3 102 Q-9 118 -4 124 Q1 127 7 122" stroke="#9E5E3D" stroke-width="3" fill="none" stroke-linecap="round"/>
          ${eye('eyeL', -23, 'M13 -1 Q0 -12.5 -13 -2 L-16 -6')}${eye('eyeR', 23, 'M-13 -1 Q0 -12.5 13 -2 L16 -6')}
          <path id="browL" d="M-38 71 Q-24 61 -10 68" stroke="#2A1A15" stroke-width="5" fill="none" stroke-linecap="round"/>
          <path id="browR" d="M10 68 Q24 61 38 71" stroke="#2A1A15" stroke-width="5" fill="none" stroke-linecap="round"/>
          <g transform="translate(0 137)">
            <path id="mClosed" d="M-15 -1 Q0 8 15 -1" stroke="#8E3A33" stroke-width="4" fill="none" stroke-linecap="round"/>
            <g id="mOpenG"><path id="mOpen" d="" fill="#5E1A16"/>
              <g clip-path="url(#clipMouth)"><rect id="mTeeth" x="-12" y="-6" width="24" height="7" fill="#fff"/><ellipse id="mTongue" cx="0" cy="10" rx="8" ry="4" fill="#C2555A"/></g>
              <path id="mLip" d="" fill="none" stroke="#A8473F" stroke-width="2.6" stroke-linejoin="round"/></g>
          </g>
          <path d="M-58 94 C-68 30 -30 2 6 2 C44 2 70 32 60 98 C56 72 46 54 30 44 C8 52 -22 52 -40 40 C-48 54 -54 72 -58 94 Z" fill="#2A1A15"/>
          <path d="M-36 38 C-12 28 22 30 52 76 C56 50 40 22 12 14 C-10 10 -28 20 -36 38 Z" fill="#3A241D"/>
          <path d="M-30 22 C-16 12 4 10 20 14" stroke="#5A3A2E" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>
        </g>
        <g id="armA"></g><g id="armB"></g>
      </g>
    </g>
  </svg>`;

  // ---------- Arms and hands ----------
  const stroke = (w, c) => `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  const HANDS = {
    relax: `<path d="M-4 -17 C12 -21 34 -19 46 -11 C57 -3 57 9 47 15 C34 21 12 20 -4 16 Z" fill="${SK}" ${stroke(2.5, HO)}/>
      <path d="M6 -13 C12 -27 30 -29 35 -17 C28 -12 16 -10 6 -13 Z" fill="${SK}" ${stroke(2.5, HO)}/>
      <path d="M30 -4 L50 -2 M30 5 L49 7" fill="none" ${stroke(1.6, HO)} opacity=".7"/>`,
    point: `<rect x="28" y="-17" width="48" height="12.5" rx="6.2" fill="${SK}" ${stroke(2.5, HO)}/>
      <path d="M-4 -16 C10 -20 28 -19 37 -12 C45 -5 45 9 37 15 C25 20 10 19 -4 15 Z" fill="${SK}" ${stroke(2.5, HO)}/>
      <path d="M8 -6 C16 -1 28 0 34 4" fill="none" ${stroke(2, HO)}/><path d="M28 6 C34 7 37 10 35 13" fill="none" ${stroke(1.6, HO)} opacity=".7"/>`,
    open: `<g fill="none" ${stroke(12.5, HO)}><path d="M36 -12 L64 -20"/><path d="M39 -4 L71 -7"/><path d="M39 4 L70 7"/><path d="M36 11 L62 18"/><path d="M10 -14 L24 -34"/></g>
      <path d="M-4 -17 C14 -21 32 -19 40 -12 C44 -4 44 6 40 13 C32 19 14 20 -4 16 Z" fill="${SK}" ${stroke(2.5, HO)}/>
      <g fill="none" ${stroke(8, SK)}><path d="M33 -11 L64 -20"/><path d="M36 -4 L71 -7"/><path d="M36 4 L70 7"/><path d="M33 10 L62 18"/><path d="M12 -11 L24 -34"/></g>`,
    flat: `<path d="M-4 -17 C20 -20 50 -19 66 -13 C75 -9 75 7 66 11 C50 17 20 18 -4 16 Z" fill="${SK}" ${stroke(2.5, HO)}/>
      <path d="M8 -14 C16 -27 34 -28 40 -19 C32 -14 20 -12 8 -14 Z" fill="${SK}" ${stroke(2.5, HO)}/>
      <path d="M40 -6 L68 -5 M40 2 L68 3" fill="none" ${stroke(1.6, HO)} opacity=".6"/>`,
    clasp: `<path d="M-4 -16 C12 -20 30 -18 40 -10 C47 -3 47 9 40 15 C28 20 12 19 -4 15 Z" fill="${SK}" ${stroke(2.5, HO)}/>
      <path d="M26 -8 C32 -7 34 -4 33 0 M27 3 C33 4 35 7 33 11" fill="none" ${stroke(1.6, HO)} opacity=".7"/>`,
  };
  function buildArm(g, mirror) {
    g.innerHTML = `
      <line class="uo" ${stroke(57, '#D5DBE3')}/><line class="fo" ${stroke(51, '#D5DBE3')}/>
      <line class="u" ${stroke(52, '#FFFFFF')}/><line class="f" ${stroke(46, '#FFFFFF')}/>
      <line class="cuff" stroke="#E3E8EE" stroke-width="46"/>
      <g class="hand">${Object.entries(HANDS).map(([k, v]) => `<g data-h="${k}" transform="scale(1 ${mirror ? -1 : 1})">${v}</g>`).join('')}</g>`;
    return { uo: g.querySelector('.uo'), fo: g.querySelector('.fo'), u: g.querySelector('.u'), f: g.querySelector('.f'),
      cuff: g.querySelector('.cuff'), hand: g.querySelector('.hand'), shapes: [...g.querySelectorAll('[data-h]')], cur: null };
  }
  const setLine = (el, a, b) => { el.setAttribute('x1', a[0]); el.setAttribute('y1', a[1]); el.setAttribute('x2', b[0]); el.setAttribute('y2', b[1]); };

  let $ = null, ARMS = null, lids = [], irises = [], content = null;
  const blinkTimes = [];
  for (let k = 0, bt = 1.6; bt < 4000; k++) { blinkTimes.push(bt); bt += 2.8 + 2.2 * Math.abs(Math.sin(k * 1.91)); }

  function mount(root, { layout, extra = '', title = 'Health Assessment' }) {
    root.classList.add('stage', layout);
    const L = LAYOUT[layout];
    // Phone layout: header, progress strip, then a scrolling area with the presenter tile, the body figure and
    // the question card. The app adds its answer panel below that.
    if (layout === 'mobile') root.innerHTML = `
      <div id="topbar"><img id="logo" src="${Stage.base}abhi_logo.png" alt="Aditya Birla Health Insurance"><div id="tbTitle">${title}</div>
        <span class="grow"></span><div id="tbTools"></div><div id="tbProg"><div id="tbFill"></div></div></div>
      <div id="mBar"><div id="tbRight"></div></div>
      <div id="mBody"><div id="mMain">
        <div id="mScene"><div id="docTile">${PRESENTER(L)}</div><div id="bodyTile" class="bodyframe"></div></div>
        <div id="mBubble"><div id="content"></div></div>
      </div></div>
      ${extra}
      <div id="fade"></div>`;
    else root.innerHTML = `${BG(L)}
      <div id="topbar"><div id="tbTitle">${title}</div><div id="tbRight"></div><div id="tbProg"><div id="tbFill"></div></div></div>
      <img id="logo" src="${Stage.base}abhi_logo.png" alt="">
      <div id="footer">Aditya Birla Health Insurance Co. Ltd.</div>
      ${bubble(L)}
      <div id="content"></div>
      ${extra}
      ${PRESENTER(L)}
      <div id="fade"></div>`;
    $ = (id) => root.querySelector('#' + id);
    ARMS = { A: buildArm($('armA'), true), B: buildArm($('armB'), false) };
    lids = [...root.querySelectorAll('.lid')];
    irises = [...root.querySelectorAll('.iris')];
    content = $('content');
    return $;
  }

  function drawArm(side, s) {
    const A = ARMS[side], S = SH[side];
    const E = [S[0] + s.l1 * Math.cos(s.t1), S[1] + s.l1 * Math.sin(s.t1)];
    const W = [E[0] + s.l2 * Math.cos(s.t2), E[1] + s.l2 * Math.sin(s.t2)];
    const d = [Math.cos(s.t2), Math.sin(s.t2)];
    const Wf = [W[0] - 10 * d[0], W[1] - 10 * d[1]];
    setLine(A.uo, S, E); setLine(A.u, S, E); setLine(A.fo, E, Wf); setLine(A.f, E, Wf);
    setLine(A.cuff, [W[0] - 26 * d[0], W[1] - 26 * d[1]], [W[0] - 18 * d[0], W[1] - 18 * d[1]]);
    A.hand.setAttribute('transform', `translate(${W[0]} ${W[1]}) rotate(${s.ha * 180 / Math.PI})`);
    if (A.cur !== s.h) { A.shapes.forEach((el) => { el.style.display = el.dataset.h === s.h ? '' : 'none'; }); A.cur = s.h; }
  }
  function blinkAt(t) {
    let v = 1;
    for (const b of blinkTimes) { const x = (t - b) / 0.16; if (x > 0 && x < 1) v = Math.min(v, 1 - 0.92 * Math.sin(Math.PI * x)); if (b > t) break; }
    return v;
  }
  function drawMouth(o) {
    const closed = o < 0.07;
    $('mClosed').style.display = closed ? '' : 'none';
    $('mOpenG').style.display = closed ? 'none' : '';
    if (closed) return;
    const w = 12 + 5 * o, h = 4 + 15 * o;
    const d = `M${-w} 0 Q0 ${-3 - 2 * o} ${w} 0 Q0 ${h * 1.9} ${-w} 0 Z`;
    $('mOpen').setAttribute('d', d); $('mClip').setAttribute('d', d); $('mLip').setAttribute('d', d);
    const te = $('mTeeth'); te.setAttribute('x', -w * 0.72); te.setAttribute('width', w * 1.44); te.setAttribute('y', -5); te.setAttribute('height', 5 + 3 * o);
    const tg = $('mTongue'); tg.setAttribute('cy', h * 0.85); tg.setAttribute('rx', w * 0.55); tg.setAttribute('ry', 2 + h * 0.3);
  }

  // ps: blended pose, o: mouth openness 0..1, t: clock in seconds, raise: eyebrow lift 0..1, nodAmt: extra head nod 0..1
  function drawPresenter(ps, o, t, raise = 0, nodAmt = 0) {
    if (ps.osc > 0.01) { const w = Math.sin(t * Math.PI * 2 * 2.1); ps.B.ha += ps.osc * 0.3 * w; ps.B.t2 += ps.osc * 0.1 * w; }
    if (ps.beat > 0.01) {
      ps.B.t2 += ps.beat * 0.06 * o * Math.sin(t * Math.PI * 2 * 1.5);
      ps.B.ha += ps.beat * 0.08 * o * Math.sin(t * Math.PI * 2 * 1.5 + 0.8);
    }
    drawArm('A', ps.A); drawArm('B', ps.B);
    $('sway').setAttribute('transform', `rotate(${0.6 * Math.sin(t * Math.PI * 2 / 7)} 0 860)`);
    const nod = ps.nod * (1.6 * Math.sin(t * Math.PI * 2 * 0.55));
    const tilt = ps.tilt + 1.1 * Math.sin(t * Math.PI * 2 / 5.3) + nod + 7 * nodAmt;
    const headTf = `translate(0 ${1.5 * o + ps.nod * Math.max(0, Math.sin(t * Math.PI * 2 * 0.55)) * 2 + 6 * nodAmt}) rotate(${tilt} 0 165)`;
    $('headG').setAttribute('transform', headTf);
    $('backHairG').setAttribute('transform', headTf);
    const bl = blinkAt(t);
    lids.forEach((el) => el.setAttribute('transform', `scale(1 ${bl})`));
    const sacc = 0.6 * Math.sin(t * 1.7) * Math.sin(t * 0.43);
    irises.forEach((el) => el.setAttribute('transform', `translate(${ps.lx * 3.6 + sacc} ${ps.ly * 2.6})`));
    const r = Math.max(ps.brow, raise);
    $('browL').setAttribute('transform', `translate(0 ${-4.5 * r})`);
    $('browR').setAttribute('transform', `translate(0 ${-4.5 * r})`);
    drawMouth(o);
  }

  // ---------- Bubble content ----------
  // bodyHost: put the body figure there instead of beside the text (the vertical video shows it next to the presenter).
  function buildContent(it, gender, bodyHost = null) {
    let h = `<div class="chip">${it.chip}</div>`;
    if (it.ask) h = `<div class="chipRow">${h}<div class="askFor">${it.ask}</div></div>`;   // the app: who the question is being asked for
    if (it.lead) h += `<div class="lead">${Stage.lead}</div>`;
    h += `<div class="title">${it.title}</div>`;
    const tags = it.segs.flatMap((s, k) => s.tags.map((tg) => `<span class="tag" data-seg="${k}">${tg}</span>`));
    if (tags.length) h += `<div class="tags">${tags.join('')}</div>`;
    const icons = it.segs.flatMap((s, k) => s.icons.map(([id, label]) => `<div class="tile" data-seg="${k}"><div class="ic">${window.ICONS[id] || ''}</div><div class="lbl">${label}</div></div>`));
    if (icons.length) h += `<div class="icons">${icons.join('')}</div>`;
    content.innerHTML = `<div class="textcol">${h}</div>${bodyHost ? '' : '<div class="bodycol"><div class="bodyframe"></div></div>'}`;
    const col = content.querySelector('.textcol');
    const row = col.querySelector('.icons');
    const over = () => col.scrollHeight > col.clientHeight + 1 || (row && row.scrollWidth > row.clientWidth + 1);
    content.className = icons.length <= 3 && tags.length <= 5 ? 'big' : '';
    if (over()) content.className = '';
    if (over()) content.className = 'tight';
    if (over()) content.className = 'tight tighter';
    if (over()) content.className = 'tight tighter tightest';   // only the phone layout has a style for this one
    const body = window.BodyMap.create(bodyHost || content.querySelector('.bodyframe'), gender);
    const nodes = [...content.querySelectorAll('[data-seg]')].map((el) => ({ el, k: +el.dataset.seg, tile: el.classList.contains('tile') }));
    return { it, nodes, body };
  }

  // Body states for each spoken piece: a piece without `body` keeps the previous one.
  function bodySpecs(it) {
    let spec = ['person'];
    return it.segs.map((s) => (spec = s.body || spec));
  }

  // tl: seconds since the item started; segStart(k): when piece k started (Infinity if not yet)
  function updateContent(ctx, tl, segStart, cur, speaking, bodyState, t) {
    for (const n of ctx.nodes) {
      const p = clamp((tl - (segStart(n.k) - 0.12)) / 0.45);
      n.el.style.opacity = ease(p);
      n.el.style.transform = n.tile ? `scale(${0.55 + 0.45 * (Stage.bounce ? easeOutBack(p) : ease(p))})` : `translateY(${(1 - ease(p)) * Stage.rise}px)`;
      const on = speaking && n.k === cur;
      if (on !== n.el.classList.contains('on')) n.el.classList.toggle('on', on);
    }
    ctx.body.apply(bodyState, t);
  }

  function setTop(label, fraction) {
    if ($('tbRight').textContent !== label) $('tbRight').textContent = label;
    $('tbFill').style.width = (clamp(fraction) * 100) + '%';
  }

  const Stage = window.Stage = {
    base: 'lib/', lead: '', rise: 14, bounce: true, P, POSES, Track, clamp, ease, lerp, mount, drawPresenter, buildContent, bodySpecs, updateContent, setTop,
    poseTrack: () => new Track(P.rest, blendPose),
    bodyTrack: () => new Track(window.BodyMap.state(['person']), window.BodyMap.blend, 0.55),
    el: (id) => $(id),
  };
})();
