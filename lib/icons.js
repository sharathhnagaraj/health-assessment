// Flat picture icons shown inside the speech bubble (200 x 200 viewBox each).
(function () {
  const R = '#C91429', R2 = '#E5525F', R3 = '#F28B95', PK = '#F6B3BA', PK2 = '#E07A86';
  const SL = '#34405A', SL2 = '#6B7A93', SL3 = '#9AA7B8', SL4 = '#C9D1DC', G = '#E8ECF1';
  const AM = '#F2A900', SK = '#C98B67', SK2 = '#A8694A', BN = '#F3E6CF', BN2 = '#C9B48C', W = '#FFFFFF';
  const F = 'font-family="Avenir Next, Helvetica Neue, Arial" font-weight="700"';
  const svg = (body) => `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const range = (a, b, s) => { const o = []; for (let v = a; v <= b; v += s) o.push(v); return o; };
  const heartPath = (cx, cy, s) => `M${cx} ${cy + 30 * s} C${cx - 30 * s} ${cy + 8 * s} ${cx - 34 * s} ${cy - 14 * s} ${cx - 18 * s} ${cy - 22 * s} C${cx - 9 * s} ${cy - 26 * s} ${cx - 2 * s} ${cy - 20 * s} ${cx} ${cy - 13 * s} C${cx + 2 * s} ${cy - 20 * s} ${cx + 9 * s} ${cy - 26 * s} ${cx + 18 * s} ${cy - 22 * s} C${cx + 34 * s} ${cy - 14 * s} ${cx + 30 * s} ${cy + 8 * s} ${cx} ${cy + 30 * s} Z`;
  const brainBase = `<path d="M60 150 C30 150 20 122 34 102 C20 80 36 54 60 56 C62 34 90 26 104 38 C122 26 152 36 154 60 C178 64 184 92 170 106 C182 130 162 154 140 148 C130 166 104 166 96 150 C86 162 64 160 60 150 Z" fill="${PK}"/>
    <g fill="none" stroke="${PK2}" stroke-width="6" stroke-linecap="round">
      <path d="M100 42 C94 70 108 92 100 148"/><path d="M60 60 C70 72 66 88 50 96"/><path d="M150 62 C138 74 142 88 158 96"/>
      <path d="M58 124 C74 114 86 124 80 140"/><path d="M142 122 C126 114 116 126 122 140"/><path d="M76 92 C86 98 88 110 78 116"/><path d="M124 92 C114 98 112 110 122 116"/></g>`;
  const clipBoard = `<rect x="42" y="30" width="116" height="160" rx="14" fill="${SL}"/><rect x="54" y="48" width="92" height="130" rx="6" fill="${W}"/><rect x="74" y="16" width="52" height="28" rx="9" fill="${SL3}"/>`;
  const pregnant = `<circle cx="92" cy="30" r="19" fill="${R}"/>
    <path d="M80 54 C70 58 68 74 70 90 L64 132 C62 144 70 150 80 150 L78 190 H98 L102 152 C118 154 144 148 148 124 C152 100 132 80 112 80 L106 64 C102 54 92 50 80 54 Z" fill="${R}"/>
    <path d="${heartPath(124, 116, 0.55)}" fill="${W}"/>`;

  window.ICONS = {
    height: svg(`<rect x="34" y="16" width="34" height="172" rx="7" fill="${AM}"/>
      <g stroke="#8C6200" stroke-width="4" stroke-linecap="round">${range(30, 178, 12).map((y, i) => `<line x1="34" y1="${y}" x2="${i % 2 ? 46 : 56}" y2="${y}"/>`).join('')}</g>
      <line x1="72" y1="30" x2="166" y2="30" stroke="${SL}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="122" cy="62" r="22" fill="${SK}"/>
      <path d="M88 188 L92 120 Q95 92 122 92 Q149 92 152 120 L156 188 Z" fill="${R}"/>`),

    scale: svg(`<rect x="26" y="34" width="148" height="146" rx="30" fill="${SL}"/>
      <rect x="66" y="50" width="68" height="40" rx="12" fill="${W}"/>
      <g stroke="${SL2}" stroke-width="3">${range(74, 126, 8).map((x) => `<line x1="${x}" y1="56" x2="${x}" y2="64"/>`).join('')}</g>
      <line x1="100" y1="84" x2="114" y2="60" stroke="${R}" stroke-width="5" stroke-linecap="round"/>
      <rect x="48" y="104" width="44" height="60" rx="18" fill="#56647F"/><rect x="108" y="104" width="44" height="60" rx="18" fill="#56647F"/>`),

    clipboard: svg(`${clipBoard}
      ${[76, 108, 140].map((y) => `<path d="M64 ${y} L71 ${y + 7} L83 ${y - 7}" fill="none" stroke="${R}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><line x1="92" y1="${y}" x2="134" y2="${y}" stroke="${SL4}" stroke-width="8" stroke-linecap="round"/>`).join('')}`),

    clipQ: svg(`${clipBoard}<text x="100" y="152" text-anchor="middle" font-size="100" ${F} fill="${R}">?</text>`),

    chat: svg(`<path d="M28 40 Q28 22 46 22 H154 Q172 22 172 40 V118 Q172 136 154 136 H88 L54 168 L60 136 H46 Q28 136 28 118 Z" fill="${R}"/>
      <circle cx="68" cy="79" r="11" fill="${W}"/><circle cx="100" cy="79" r="11" fill="${W}"/><circle cx="132" cy="79" r="11" fill="${W}"/>`),

    shield: svg(`<path d="M100 14 L168 40 V96 C168 144 138 172 100 188 C62 172 32 144 32 96 V40 Z" fill="${R}"/>
      <path d="M100 30 L154 50 V96 C154 134 130 158 100 172 Z" fill="#B0101F" opacity=".35"/>
      <path d="${heartPath(100, 96, 1.25)}" fill="${W}"/>`),

    stethoscope: svg(`<path d="M58 24 V72 C58 104 82 122 100 122 C118 122 142 104 142 72 V24" fill="none" stroke="${SL}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="58" cy="22" r="9" fill="${SL3}"/><circle cx="142" cy="22" r="9" fill="${SL3}"/>
      <path d="M100 122 V142 C100 170 124 180 142 166" fill="none" stroke="${SL}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="148" cy="156" r="24" fill="${SL4}" stroke="${SL2}" stroke-width="7"/><circle cx="148" cy="156" r="9" fill="${SL2}"/>`),

    testtube: svg(`<g transform="rotate(18 96 100)"><rect x="74" y="20" width="44" height="164" rx="22" fill="${W}" stroke="${SL2}" stroke-width="6"/>
      <path d="M77 104 H115 V162 A19 19 0 0 1 77 162 Z" fill="${R}"/><rect x="66" y="14" width="60" height="18" rx="7" fill="${SL}"/>
      <line x1="88" y1="44" x2="88" y2="90" stroke="${G}" stroke-width="6" stroke-linecap="round"/></g>
      <path d="M156 112 C156 112 140 134 140 144 A16 16 0 0 0 172 144 C172 134 156 112 156 112 Z" fill="${R2}"/>`),

    glucometer: svg(`<rect x="40" y="48" width="96" height="140" rx="24" fill="${SL}"/>
      <rect x="54" y="64" width="68" height="52" rx="9" fill="#BFE3D0"/>
      <text x="88" y="101" text-anchor="middle" font-size="28" ${F} fill="#1E5A3E">120</text>
      <circle cx="70" cy="150" r="11" fill="${SL2}"/><circle cx="106" cy="150" r="11" fill="${SL2}"/>
      <rect x="76" y="14" width="24" height="42" rx="3" fill="${BN}" stroke="${BN2}" stroke-width="3"/>
      <path d="M156 30 C156 30 136 58 136 72 A20 20 0 0 0 176 72 C176 58 156 30 156 30 Z" fill="${R}"/>
      <path d="M148 72 A9 9 0 0 0 156 82" stroke="${W}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`),

    bp: svg(`<path d="M80 150 C100 150 112 140 112 128" fill="none" stroke="${SL2}" stroke-width="6"/>
      <path d="M96 160 C126 168 140 160 150 150" fill="none" stroke="${SL2}" stroke-width="6"/>
      <rect x="16" y="132" width="96" height="54" rx="14" fill="${SL}"/><rect x="26" y="146" width="76" height="8" rx="4" fill="#56647F"/>
      <ellipse cx="164" cy="150" rx="20" ry="27" fill="${R}"/>
      <circle cx="112" cy="72" r="54" fill="${W}" stroke="${SL}" stroke-width="10"/>
      <g stroke="${SL2}" stroke-width="4" stroke-linecap="round">${range(-210, 30, 30).map((a) => { const r = a * Math.PI / 180; return `<line x1="${112 + 36 * Math.cos(r)}" y1="${72 + 36 * Math.sin(r)}" x2="${112 + 44 * Math.cos(r)}" y2="${72 + 44 * Math.sin(r)}"/>`; }).join('')}</g>
      <line x1="112" y1="72" x2="138" y2="46" stroke="${R}" stroke-width="6" stroke-linecap="round"/><circle cx="112" cy="72" r="8" fill="${R}"/>`),

    artery: svg(`<rect x="12" y="54" width="176" height="92" rx="46" fill="${R2}"/>
      <rect x="12" y="68" width="176" height="64" rx="32" fill="#9E0F20"/>
      <path d="M44 68 C56 96 98 100 116 68 Z" fill="#F2C14E"/><path d="M84 132 C98 108 142 106 156 132 Z" fill="#F2C14E"/>
      <ellipse cx="34" cy="100" rx="11" ry="7" fill="${R3}"/><ellipse cx="128" cy="90" rx="10" ry="6" fill="${R3}"/><ellipse cx="170" cy="104" rx="10" ry="6" fill="${R3}"/><ellipse cx="70" cy="112" rx="9" ry="6" fill="${R3}"/>
      <path d="M40 60 H160" stroke="#F7A0A8" stroke-width="5" stroke-linecap="round" opacity=".7"/>`),

    inhaler: svg(`<rect x="94" y="14" width="46" height="96" rx="12" fill="${SL3}"/><rect x="94" y="38" width="46" height="22" fill="${SL2}"/>
      <path d="M80 66 H152 V154 Q152 182 124 182 H48 Q28 182 28 162 V146 Q28 126 48 126 H80 Z" fill="${R}"/>
      <rect x="18" y="130" width="22" height="48" rx="8" fill="#9E0F20"/>
      <circle cx="14" cy="104" r="9" fill="${SL4}"/><circle cx="26" cy="84" r="7" fill="${SL4}"/><circle cx="12" cy="68" r="5" fill="${SL4}"/>`),

    lungs: svg(`<path d="M100 18 V84" stroke="${SL3}" stroke-width="13" stroke-linecap="round"/>
      <path d="M100 80 L80 100 M100 80 L120 100" stroke="${SL3}" stroke-width="10" stroke-linecap="round"/>
      <path d="M86 60 C62 50 28 82 24 128 C20 168 40 184 64 180 C84 176 92 160 92 140 V72 C92 64 90 61 86 60 Z" fill="${R2}"/>
      <path d="M114 60 C138 50 172 82 176 128 C180 168 160 184 136 180 C116 176 108 160 108 140 V72 C108 64 110 61 114 60 Z" fill="${R2}"/>
      <g stroke="#B8102A" stroke-width="5" stroke-linecap="round" fill="none"><path d="M82 102 L66 126 M74 114 L54 120 M66 126 L64 150"/><path d="M118 102 L134 126 M126 114 L146 120 M134 126 L136 150"/></g>
      <ellipse cx="46" cy="118" rx="8" ry="20" fill="#F7A0A8" opacity=".6"/><ellipse cx="154" cy="118" rx="8" ry="20" fill="#F7A0A8" opacity=".6"/>`),

    virus: svg(`${range(0, 359, 36).map((a) => { const r = a * Math.PI / 180; return `<line x1="${100 + 46 * Math.cos(r)}" y1="${100 + 46 * Math.sin(r)}" x2="${100 + 72 * Math.cos(r)}" y2="${100 + 72 * Math.sin(r)}" stroke="${R}" stroke-width="9"/><circle cx="${100 + 76 * Math.cos(r)}" cy="${100 + 76 * Math.sin(r)}" r="11" fill="${R}"/>`; }).join('')}
      <circle cx="100" cy="100" r="52" fill="${R2}"/>
      <circle cx="82" cy="86" r="10" fill="${R}"/><circle cx="118" cy="114" r="13" fill="${R}"/><circle cx="94" cy="126" r="6" fill="${R}"/><circle cx="122" cy="80" r="7" fill="${R}"/>`),

    brain: svg(`${brainBase}<path d="M102 152 C104 166 110 178 120 188" stroke="${PK}" stroke-width="18" stroke-linecap="round" fill="none"/>`),

    brainBolt: svg(`${brainBase}<path d="M114 16 L72 104 H102 L86 186 L142 82 H110 L132 16 Z" fill="${AM}" stroke="${W}" stroke-width="6" stroke-linejoin="round"/>`),

    heartEcg: svg(`<path d="M100 178 C40 138 16 104 16 72 C16 42 40 22 66 22 C82 22 94 30 100 44 C106 30 118 22 134 22 C160 22 184 42 184 72 C184 104 160 138 100 178 Z" fill="${R}"/>
      <ellipse cx="58" cy="58" rx="16" ry="10" fill="${W}" opacity=".25" transform="rotate(-30 58 58)"/>
      <polyline points="26,98 68,98 80,74 96,130 110,60 122,106 130,98 174,98" fill="none" stroke="${W}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`),

    blood: svg(`<path d="M94 16 C94 16 40 86 40 126 A54 54 0 0 0 148 126 C148 86 94 16 94 16 Z" fill="${R}"/>
      <path d="M70 122 A24 24 0 0 0 90 152" stroke="${W}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".55"/>
      <path d="M160 34 C160 34 140 60 140 74 A20 20 0 0 0 180 74 C180 60 160 34 160 34 Z" fill="${R2}"/>`),

    legVeins: svg(`<path d="M62 10 H126 C128 58 122 100 118 140 C116 158 118 166 128 172 C144 176 166 178 170 186 C172 194 164 196 152 196 H80 C72 196 68 190 70 178 C76 150 70 110 66 80 C64 56 60 30 62 10 Z" fill="${SK}"/>
      <path d="M98 24 C86 46 106 58 94 80 C82 102 106 114 96 134 C90 148 102 156 96 170" stroke="#6E54A8" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M94 80 C108 86 114 98 108 110 M96 134 C84 140 80 150 84 160" stroke="#6E54A8" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="94" cy="80" r="6" fill="#8466C0"/><circle cx="97" cy="134" r="6" fill="#8466C0"/>`),

    moon: svg(`<defs><mask id="moonCut"><rect width="200" height="200" fill="#fff"/><circle cx="122" cy="84" r="54" fill="#000"/></mask></defs>
      <circle cx="90" cy="110" r="68" fill="${SL}" mask="url(#moonCut)"/>
      <text x="118" y="92" font-size="38" ${F} fill="${AM}">z</text><text x="146" y="62" font-size="30" ${F} fill="${AM}">z</text><text x="168" y="38" font-size="22" ${F} fill="${AM}">z</text>`),

    stomach: svg(`<path d="M92 12 H112 V50 C112 62 122 66 132 70 C160 82 168 114 156 138 C142 166 104 184 70 172 C38 160 32 120 46 92 C56 72 80 60 92 56 Z" fill="${R3}" stroke="#D9606E" stroke-width="5"/>
      <path d="M112 74 C104 98 118 118 142 120" fill="none" stroke="#D9606E" stroke-width="5" stroke-linecap="round"/>
      <path d="M152 132 C168 138 172 154 164 172" fill="none" stroke="${R3}" stroke-width="18" stroke-linecap="round"/>
      <ellipse cx="74" cy="118" rx="12" ry="26" fill="#F9B8BF" opacity=".8" transform="rotate(20 74 118)"/>`),

    liver: svg(`<path d="M18 80 C22 50 60 38 100 40 C140 42 180 44 184 66 C188 86 162 102 134 120 C112 136 90 150 70 150 C38 150 16 118 18 80 Z" fill="#A33A2E"/>
      <path d="M110 44 C104 70 100 96 92 122" stroke="#7E2A21" stroke-width="5" fill="none"/>
      <path d="M44 74 C70 58 112 56 144 60" stroke="#C9584A" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M104 128 C102 152 116 172 132 166 C148 160 142 138 128 124 Z" fill="#6FA34F"/>`),

    kidneys: svg(`<path d="M68 26 C38 26 22 60 24 98 C26 138 48 164 74 160 C94 156 94 134 82 120 C74 108 76 92 86 80 C98 64 98 26 68 26 Z" fill="#B84A4A"/>
      <path d="M132 26 C162 26 178 60 176 98 C174 138 152 164 126 160 C106 156 106 134 118 120 C126 108 124 92 114 80 C102 64 102 26 132 26 Z" fill="#B84A4A"/>
      <path d="M84 100 C96 112 96 150 94 172 M116 100 C104 112 104 150 106 172" stroke="#E7A3A3" stroke-width="7" fill="none" stroke-linecap="round"/>
      <ellipse cx="100" cy="182" rx="22" ry="13" fill="#E7A3A3"/>
      <ellipse cx="46" cy="86" rx="8" ry="22" fill="#D16A6A"/><ellipse cx="154" cy="86" rx="8" ry="22" fill="#D16A6A"/>`),

    spine: svg(`${range(0, 5, 1).map((i) => { const y = 14 + i * 30; return `<rect x="56" y="${y + 6}" width="88" height="11" rx="5.5" fill="#E9D8B8"/><rect x="72" y="${y}" width="56" height="23" rx="8" fill="${BN}" stroke="${BN2}" stroke-width="3"/>${i < 5 ? `<rect x="${i === 2 ? 88 : 80}" y="${y + 23}" width="40" height="7" rx="3.5" fill="${i === 2 ? R : R3}"/>` : ''}`; }).join('')}`),

    knee: svg(`<circle cx="100" cy="116" r="46" fill="${R2}" opacity=".28"/><circle cx="100" cy="116" r="62" fill="none" stroke="${R}" stroke-width="4" stroke-dasharray="8 10" opacity=".7"/>
      <path d="M84 8 H116 V86 C132 86 140 96 136 108 C132 118 116 118 100 114 C84 118 68 118 64 108 C60 96 68 86 84 86 Z" fill="${BN}" stroke="${BN2}" stroke-width="5"/>
      <path d="M68 132 C68 122 84 120 100 124 C116 120 132 122 132 132 C132 144 120 148 116 150 V194 H84 V150 C80 148 68 144 68 132 Z" fill="${BN}" stroke="${BN2}" stroke-width="5"/>`),

    bone: svg(`<g transform="rotate(-35 100 100)">
      <g fill="${BN2}"><circle cx="40" cy="84" r="20"/><circle cx="40" cy="116" r="20"/><circle cx="160" cy="84" r="20"/><circle cx="160" cy="116" r="20"/><rect x="36" y="84" width="128" height="32"/></g>
      <g fill="${BN}"><circle cx="40" cy="84" r="15"/><circle cx="40" cy="116" r="15"/><circle cx="160" cy="84" r="15"/><circle cx="160" cy="116" r="15"/><rect x="36" y="89" width="128" height="22"/></g>
      <polyline points="96,82 106,94 94,104 106,114 98,122" fill="none" stroke="${R}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></g>`),

    mind: svg(`<path d="M118 188 V156 C136 154 148 146 150 130 L160 128 C166 126 166 120 162 116 L152 100 C156 58 128 22 88 22 C52 22 28 50 28 88 C28 116 42 134 58 146 V188 Z" fill="${SL}"/>
      <path d="M68 70 C66 58 78 50 88 56 C94 46 110 46 114 56 C126 52 134 64 128 72 C136 78 132 92 120 92 H78 C66 92 60 78 68 70 Z" fill="${PK}"/>
      <path d="${heartPath(98, 118, 0.6)}" fill="${R2}"/>`),

    wheelchair: svg(`<circle cx="92" cy="28" r="16" fill="${SL}"/>
      <path d="M86 54 L84 112 H130 L148 162" fill="none" stroke="${SL}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M86 78 H118" stroke="${SL}" stroke-width="13" stroke-linecap="round"/>
      <path d="M60 106 A46 46 0 1 0 138 152" fill="none" stroke="${SL}" stroke-width="13" stroke-linecap="round"/>`),

    cells: svg(`${[[48, 56, 24], [150, 50, 20], [40, 146, 21], [158, 148, 23], [102, 182, 14], [100, 22, 14]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${PK}"/><circle cx="${x + 3}" cy="${y - 2}" r="${r * 0.36}" fill="${PK2}"/>`).join('')}
      <path d="M100 56 C128 54 150 76 148 102 C152 130 128 154 102 150 C74 156 52 132 54 106 C50 78 72 58 100 56 Z" fill="#7B5EA7"/>
      <circle cx="86" cy="90" r="9" fill="#5A4385"/><circle cx="116" cy="88" r="7" fill="#5A4385"/><circle cx="104" cy="118" r="11" fill="#5A4385"/><circle cx="78" cy="122" r="6" fill="#5A4385"/><circle cx="128" cy="120" r="6" fill="#5A4385"/>`),

    eye: svg(`<path d="M12 104 C50 48 150 48 188 104 C150 160 50 160 12 104 Z" fill="${W}" stroke="${SL}" stroke-width="7"/>
      <circle cx="100" cy="104" r="35" fill="#7A5230"/><circle cx="100" cy="104" r="16" fill="#151515"/><circle cx="113" cy="91" r="8" fill="${W}"/>
      <g stroke="${SL}" stroke-width="6" stroke-linecap="round"><path d="M46 70 L36 54"/><path d="M72 58 L66 40"/><path d="M100 54 V36"/><path d="M128 58 L134 40"/><path d="M154 70 L164 54"/></g>`),

    nose: svg(`<path d="M100 18 C94 56 72 104 62 130 C52 158 70 176 90 168 C96 180 104 180 110 168 C130 176 148 158 138 130 C128 104 106 56 100 18 Z" fill="${SK}" stroke="${SK2}" stroke-width="5"/>
      <ellipse cx="86" cy="154" rx="10" ry="6" fill="#6E3F27"/><ellipse cx="114" cy="154" rx="10" ry="6" fill="#6E3F27"/>
      <path d="M106 50 C110 80 118 104 124 122" stroke="#E2AA88" stroke-width="8" fill="none" stroke-linecap="round"/>`),

    ear: svg(`<path d="M62 84 C58 40 92 14 126 16 C162 18 180 50 174 86 C170 110 152 122 146 138 C140 158 138 178 112 186 C88 192 72 178 74 160 C76 146 86 140 84 124 C82 110 64 104 62 84 Z" fill="${SK}" stroke="${SK2}" stroke-width="5"/>
      <path d="M94 76 C96 50 120 42 138 50 C154 58 154 80 144 94 C136 104 124 102 122 114 C120 126 128 132 120 146" stroke="${SK2}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <ellipse cx="110" cy="104" rx="9" ry="12" fill="#7E4A30"/>`),

    throat: svg(`<path d="M18 198 C22 162 50 148 76 144 H124 C150 148 178 162 182 198 Z" fill="${SL}"/>
      <path d="M100 146 L84 170 L100 198 L116 170 Z" fill="${R}"/>
      <path d="M70 64 L72 152 H128 L130 64 Z" fill="${SK}"/>
      <path d="M44 4 C44 50 64 86 100 92 C136 86 156 50 156 4 Z" fill="${SK}"/>
      <path d="M86 34 Q100 46 114 34" stroke="#8E3A33" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M68 84 C82 98 118 98 132 84" stroke="${SK2}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
      <circle cx="100" cy="124" r="30" fill="${R2}" opacity=".3"/>
      <g transform="translate(100 124) scale(0.5) translate(-100 -120)"><path d="M100 116 C92 92 68 88 60 108 C52 130 66 152 84 148 C94 146 98 136 100 130 C102 136 106 146 116 148 C134 152 148 130 140 108 C132 88 108 92 100 116 Z" fill="${R}"/></g>`),

    tooth: svg(`<path d="M50 42 C50 22 72 14 86 20 C94 24 106 24 114 20 C128 14 150 22 150 42 C150 72 142 86 138 112 C134 142 130 180 114 182 C100 184 104 142 100 128 C96 142 100 184 86 182 C70 180 66 142 62 112 C58 86 50 72 50 42 Z" fill="${W}" stroke="${SL3}" stroke-width="6"/>
      <path d="M66 46 C66 36 76 32 86 34" stroke="${SL4}" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M162 30 L166 42 L178 46 L166 50 L162 62 L158 50 L146 46 L158 42 Z" fill="${AM}"/>`),

    ribbon: svg(`<path d="M134 188 L90 98 C70 58 80 22 100 22 C120 22 130 58 110 98" fill="none" stroke="#9E0F20" stroke-width="30"/>
      <path d="M134 188 L90 98 C70 58 80 22 100 22 C120 22 130 58 110 98" fill="none" stroke="${R}" stroke-width="24"/>
      <path d="M110 98 L66 188" fill="none" stroke="#9E0F20" stroke-width="30"/><path d="M110 98 L66 188" fill="none" stroke="${R}" stroke-width="24"/>`),

    dna: svg((() => {
      const pts = (ph) => range(10, 190, 4).map((y) => `${100 + 44 * Math.sin((y - 10) / 180 * 2 * Math.PI * 1.25 + ph)},${y}`).join(' ');
      const rungs = range(22, 182, 16).map((y, i) => { const s = Math.sin((y - 10) / 180 * 2 * Math.PI * 1.25); return `<line x1="${100 + 44 * s}" y1="${y}" x2="${100 - 44 * s}" y2="${y}" stroke="${i % 2 ? AM : SL3}" stroke-width="7" stroke-linecap="round"/>`; }).join('');
      return `${rungs}<polyline points="${pts(0)}" fill="none" stroke="${R}" stroke-width="11" stroke-linecap="round"/><polyline points="${pts(Math.PI)}" fill="none" stroke="${SL}" stroke-width="11" stroke-linecap="round"/>`;
    })()),

    female: svg(`<circle cx="100" cy="74" r="48" fill="none" stroke="${R}" stroke-width="17"/>
      <path d="M100 122 V188 M70 158 H130" stroke="${R}" stroke-width="17" stroke-linecap="round"/>`),

    pills: svg(`<rect x="100" y="60" width="78" height="122" rx="14" fill="${AM}"/>
      <rect x="94" y="36" width="90" height="30" rx="8" fill="${W}" stroke="${SL3}" stroke-width="4"/>
      <rect x="110" y="96" width="58" height="48" rx="6" fill="${W}"/>
      <path d="M139 104 V136 M123 120 H155" stroke="${R}" stroke-width="9"/>
      <g transform="rotate(-40 60 118)"><rect x="20" y="101" width="80" height="36" rx="18" fill="${W}" stroke="${SL3}" stroke-width="4"/><path d="M60 101 H82 A18 18 0 0 1 82 137 H60 Z" fill="${R}"/></g>
      <circle cx="48" cy="172" r="19" fill="${W}" stroke="${SL3}" stroke-width="4"/><line x1="35" y1="172" x2="61" y2="172" stroke="${SL4}" stroke-width="4"/>`),

    xray: svg(`<rect x="26" y="16" width="148" height="172" rx="12" fill="#1F2A3C"/>
      <path d="M100 32 V174" stroke="#D7E3F0" stroke-width="9" stroke-dasharray="11 5"/>
      <g stroke="#D7E3F0" stroke-width="6" fill="none" stroke-linecap="round" opacity=".92">
      <path d="M94 44 C78 36 60 38 46 46 M106 44 C122 36 140 38 154 46"/>
      ${range(0, 4, 1).map((i) => { const y = 58 + i * 22; return `<path d="M94 ${y} C74 ${y - 6} 52 ${y + 4} 46 ${y + 24}"/><path d="M106 ${y} C126 ${y - 6} 148 ${y + 4} 154 ${y + 24}"/>`; }).join('')}</g>`),

    mri: svg(`<rect x="44" y="164" width="140" height="20" rx="6" fill="${SL2}"/>
      <circle cx="94" cy="96" r="74" fill="${G}" stroke="${SL3}" stroke-width="7"/>
      <circle cx="94" cy="96" r="56" fill="none" stroke="${R}" stroke-width="5" stroke-dasharray="60 292"/>
      <circle cx="94" cy="96" r="38" fill="${SL}"/>
      <circle cx="80" cy="106" r="13" fill="${SK}"/>
      <rect x="90" y="98" width="96" height="20" rx="9" fill="${R}"/>
      <rect x="70" y="118" width="124" height="14" rx="7" fill="${SL3}"/>`),

    scalpel: svg(`<g transform="rotate(-36 100 96)"><rect x="18" y="86" width="98" height="20" rx="10" fill="${SL}"/>
      <rect x="30" y="92" width="60" height="8" rx="4" fill="${SL2}"/>
      <path d="M112 86 H148 C170 86 186 94 188 106 H112 Z" fill="${SL4}" stroke="${SL2}" stroke-width="4" stroke-linejoin="round"/></g>
      <path d="M26 170 H174" stroke="${R}" stroke-width="6" stroke-linecap="round"/>
      <g stroke="${SL}" stroke-width="5" stroke-linecap="round">${range(40, 160, 24).map((x) => `<path d="M${x} 158 L${x + 9} 182"/>`).join('')}</g>`),

    cigarette: svg(`<path d="M154 92 C138 76 170 62 154 44 C142 30 162 20 158 8" stroke="${SL3}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".75"/>
      <rect x="14" y="104" width="136" height="30" rx="5" fill="${W}" stroke="${SL4}" stroke-width="3"/>
      <rect x="14" y="104" width="42" height="30" rx="5" fill="#E8A23A"/>
      <rect x="140" y="104" width="16" height="30" fill="#F2581E"/><rect x="152" y="104" width="12" height="30" rx="3" fill="${SL3}"/>`),

    leaf: svg(`<path d="M28 176 C28 92 80 30 176 22 C174 112 122 172 28 176 Z" fill="#7A9A3A"/>
      <path d="M28 176 C70 134 122 82 172 26" stroke="#56731F" stroke-width="7" fill="none" stroke-linecap="round"/>
      <g stroke="#56731F" stroke-width="5" stroke-linecap="round"><path d="M72 132 L62 98"/><path d="M98 106 L90 70"/><path d="M124 78 L122 50"/><path d="M82 124 L118 128"/><path d="M108 98 L144 100"/></g>`),

    pregnant: svg(pregnant),
    pregWarn: svg(`${pregnant}<circle cx="158" cy="46" r="27" fill="${AM}"/><text x="158" y="62" text-anchor="middle" font-size="42" ${F} fill="${W}">!</text>`),

    upload: svg(`<path d="M42 18 H118 L158 58 V182 Q158 188 152 188 H48 Q42 188 42 182 Z" fill="${W}" stroke="${SL3}" stroke-width="6"/>
      <path d="M118 18 V58 H158" fill="${G}" stroke="${SL3}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M72 40 V64 M60 52 H84" stroke="${R}" stroke-width="7"/>
      <g stroke="${SL4}" stroke-width="8" stroke-linecap="round"><line x1="62" y1="88" x2="132" y2="88"/><line x1="62" y1="110" x2="132" y2="110"/><line x1="62" y1="132" x2="104" y2="132"/></g>
      <circle cx="148" cy="152" r="36" fill="${R}"/><path d="M148 172 V134 M132 148 L148 132 L164 148" stroke="${W}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),

    check: svg(`<circle cx="100" cy="100" r="78" fill="#1E8E5A"/><path d="M60 102 L88 130 L142 72" stroke="${W}" stroke-width="17" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),

    family: svg(`<circle cx="60" cy="50" r="21" fill="${SK}"/><path d="M26 152 C26 104 42 82 60 82 C78 82 94 104 94 152 Z" fill="${R}"/>
      <circle cx="140" cy="50" r="21" fill="${SK}"/><path d="M106 152 C106 104 122 82 140 82 C158 82 174 104 174 152 Z" fill="${SL}"/>
      <circle cx="100" cy="100" r="16" fill="${SK}"/><path d="M74 182 C74 146 86 124 100 124 C114 124 126 146 126 182 Z" fill="${AM}"/>
      <path d="${heartPath(100, 30, 0.5)}" fill="${R2}"/>`),

    lock: svg(`<path d="M62 94 V66 A38 38 0 0 1 138 66 V94" fill="none" stroke="${SL}" stroke-width="17" stroke-linecap="round"/>
      <rect x="36" y="88" width="128" height="98" rx="20" fill="${R}"/>
      <circle cx="100" cy="126" r="13" fill="${W}"/><rect x="93" y="130" width="14" height="30" rx="6" fill="${W}"/>`),

    clock: svg(`<circle cx="100" cy="104" r="80" fill="${W}" stroke="${SL}" stroke-width="12"/>
      <path d="M100 104 L100 36 A68 68 0 0 1 158.9 70 Z" fill="${R2}" opacity=".45"/>
      <g stroke="${SL2}" stroke-width="5" stroke-linecap="round">${range(0, 330, 30).map((a) => { const r = a * Math.PI / 180; return `<line x1="${100 + 60 * Math.sin(r)}" y1="${104 - 60 * Math.cos(r)}" x2="${100 + 68 * Math.sin(r)}" y2="${104 - 68 * Math.cos(r)}"/>`; }).join('')}</g>
      <path d="M100 104 V52 M100 104 L130 120" stroke="${SL}" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="104" r="8" fill="${R}"/>`),
  };
})();
