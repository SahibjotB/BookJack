/* Book Jack: illustrated backgrounds for story scenes. Each scene is an SVG drawn in a 1600 x 900 frame and cropped to
   fill the screen (the middle third always shows, so phones in portrait keep the subject). */
(function () {
  const W = 1600, H = 900;
  const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const grad = (id, stops, vertical = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
  const radial = (id, c, a = 1) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const sky = (id, stops) => `<defs>${grad(id, stops)}</defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  const stars = (n, seed, maxY = 420) => { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * maxY).toFixed(0)}" r="${(0.6 + r() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`; return s; };
  const glow = (id, x, y, r, c, a = 0.6) => `<defs>${radial(id, c, a)}</defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
  const hills = (pts, col, base = H) => `<path d="M0 ${base} L${pts.map(p => p.join(' ')).join(' L')} L${W} ${base} Z" fill="${col}"/>`;
  // a row of buildings with lit windows
  function city(seed, base, minH, maxH, col, win, density = 0.35, x0 = 0, x1 = W) {
    const r = rng(seed); let x = x0, s = '';
    while (x < x1) {
      const w = 40 + r() * 90, h = minH + r() * (maxH - minH), y = base - h;
      s += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${(h + 2).toFixed(0)}" fill="${col}"/>`;
      if (r() > 0.75) s += `<rect x="${(x + w / 2 - 2).toFixed(0)}" y="${(y - 30).toFixed(0)}" width="4" height="30" fill="${col}"/><circle cx="${(x + w / 2).toFixed(0)}" cy="${(y - 32).toFixed(0)}" r="3" fill="#ff4d4d"/>`;
      for (let wy = y + 12; wy < base - 12; wy += 18) for (let wx = x + 8; wx < x + w - 12; wx += 16) if (r() < density) s += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="7" height="9" fill="${win}" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
      x += w + 4 + r() * 10;
    }
    return s;
  }
  function palm(x, y, s = 1, col = '#0a0610', flip = 1) {
    const tr = `<path d="M${x} ${y} C ${x + 10 * s * flip} ${y - 120 * s}, ${x + 40 * s * flip} ${y - 230 * s}, ${x + 70 * s * flip} ${y - 330 * s}" stroke="${col}" stroke-width="${16 * s}" fill="none" stroke-linecap="round"/>`;
    const tx = x + 70 * s * flip, ty = y - 330 * s;
    const leaf = (a, l) => { const rad = a * Math.PI / 180, ex = tx + Math.cos(rad) * l * s, ey = ty + Math.sin(rad) * l * s, mx = tx + Math.cos(rad) * l * 0.5 * s, my = ty + Math.sin(rad) * l * 0.5 * s - 40 * s; return `<path d="M${tx} ${ty} Q ${mx.toFixed(0)} ${my.toFixed(0)} ${ex.toFixed(0)} ${ey.toFixed(0)}" stroke="${col}" stroke-width="${14 * s}" fill="none" stroke-linecap="round"/>`; };
    return tr + [200, 160, 120, 20, -20, -60, 250, 90].map((a, i) => leaf(a, 150 + (i % 3) * 30)).join('');
  }
  const lights = (x0, y0, x1, y1, sag, n, col = '#ffd98a') => { let s = `<path d="M${x0} ${y0} Q ${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag} ${x1} ${y1}" stroke="#000" stroke-width="2" fill="none" opacity=".6"/>`; for (let i = 1; i < n; i++) { const t = i / n, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + x1) / 2 + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * ((y0 + y1) / 2 + sag) + t * t * y1; s += `<circle cx="${x.toFixed(0)}" cy="${(y + 6).toFixed(0)}" r="6" fill="${col}"/><circle cx="${x.toFixed(0)}" cy="${(y + 6).toFixed(0)}" r="16" fill="${col}" opacity=".18"/>`; } return s; };
  const sea = (y, c1, c2, refl, rx = 800) => { let s = `<defs>${grad('sea' + y, [[0, c1], [1, c2]])}</defs><rect y="${y}" width="${W}" height="${H - y}" fill="url(#sea${y})"/>`; if (refl) for (let i = 0; i < 14; i++) { const yy = y + 8 + i * i * 2.2, w = 160 - i * 8 + (i % 3) * 30; s += `<rect x="${rx - w / 2 + (i % 2 ? 20 : -20)}" y="${yy}" width="${w}" height="${3 + i * 0.4}" rx="2" fill="${refl}" opacity="${(0.75 - i * 0.04).toFixed(2)}"/>`; } return s; };
  const arch = (x, y, w, h, col) => `<path d="M${x} ${y + h} V ${y + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V ${y + h} Z" fill="${col}"/>`;
  const neon = (x, y, text, col, size = 54) => `<text x="${x}" y="${y}" font-family="Unbounded,Arial Black,sans-serif" font-weight="900" font-size="${size}" fill="${col}" text-anchor="middle" style="filter:drop-shadow(0 0 10px ${col}) drop-shadow(0 0 24px ${col})">${text}</text>`;
  const svg = body => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

  const S = {
    // the resort at sunset: where it starts
    resort: () => svg(
      sky('rs', [[0, '#2b1055'], [0.45, '#d94f70'], [0.62, '#ffb36b']]) +
      glow('rsg', 800, 520, 420, '#ffcf7a', 0.55) + `<circle cx="800" cy="520" r="120" fill="#ffd98a"/>` +
      hills([[0, 500], [180, 470], [360, 505], [520, 490], [600, 520]], '#4a1f4f', 525) + hills([[1050, 520], [1200, 480], [1400, 470], [1600, 500]], '#4a1f4f', 525) +
      sea(520, '#ff8d6b', '#3a1450', '#ffe3a3') +
      `<path d="M0 760 Q 400 700 800 735 T 1600 720 V 900 H 0 Z" fill="#e8b48a"/><path d="M0 800 Q 500 760 900 790 T 1600 780 V 900 H 0 Z" fill="#d49a72"/>` +
      // the pool deck and the cabana bar
      `<rect x="1080" y="640" width="420" height="150" rx="12" fill="#2a1a2e"/><path d="M1060 640 L1290 560 L1520 640 Z" fill="#3a2134"/><rect x="1100" y="690" width="380" height="16" fill="#5a3a2e"/>` +
      lights(1060, 642, 1520, 642, 30, 10) + lights(980, 560, 1290, 562, 60, 8) +
      `<rect x="1120" y="650" width="26" height="40" rx="4" fill="#6b3a6b"/><rect x="1170" y="652" width="18" height="38" rx="4" fill="#1f6f8b"/><rect x="1210" y="648" width="22" height="42" rx="4" fill="#8b5a1f"/>` +
      `<ellipse cx="420" cy="830" rx="300" ry="46" fill="#2ec4d6" opacity=".85"/><ellipse cx="420" cy="822" rx="260" ry="30" fill="#7ae3ee" opacity=".5"/>` +
      `<path d="M120 790 l120 -14 l30 22 l-120 14z" fill="#f5f0e8"/><path d="M620 800 l120 -14 l30 22 l-120 14z" fill="#f5f0e8"/>` +
      palm(120, 900, 1.15, '#1a0b1c') + palm(1560, 900, 1.05, '#1a0b1c', -1) + palm(300, 900, 0.8, '#24102a')
    ),
    // a night street outside the resort: the taxi
    street: () => svg(
      sky('st', [[0, '#090a1f'], [0.7, '#2a1a4a'], [1, '#4a2a5a']]) + stars(80, 7) +
      `<circle cx="1320" cy="150" r="46" fill="#f4efe2"/>` + glow('stm', 1320, 150, 160, '#f4efe2', 0.25) +
      city(11, 640, 120, 260, '#120d24', '#ffcf6b', 0.18) +
      `<rect y="640" width="${W}" height="260" fill="#16121f"/><rect y="700" width="${W}" height="8" fill="#ffd98a" opacity=".25"/>` +
      [0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${i * 260 + 40}" y="772" width="140" height="10" rx="4" fill="#f5f0e8" opacity=".55"/>`).join('') +
      `<rect x="200" y="420" width="12" height="230" fill="#0b0814"/><circle cx="206" cy="420" r="26" fill="#ffd98a"/>` + glow('stl', 206, 470, 220, '#ffd98a', 0.35) +
      // the taxi, headlights on
      `<path d="M760 690 h420 l-30 -70 h-330 z" fill="#f2c335"/><rect x="740" y="690" width="460" height="70" rx="18" fill="#f2c335"/><path d="M830 628 h290 l20 50 h-330 z" fill="#2a3550"/>` +
      `<rect x="905" y="600" width="90" height="20" rx="4" fill="#111"/><text x="950" y="616" font-family="Arial Black" font-size="14" fill="#f2c335" text-anchor="middle">TAXI</text>` +
      `<circle cx="830" cy="764" r="34" fill="#0b0814"/><circle cx="1110" cy="764" r="34" fill="#0b0814"/><circle cx="830" cy="764" r="14" fill="#555"/><circle cx="1110" cy="764" r="14" fill="#555"/>` +
      `<path d="M740 708 L 200 640 L 200 860 Z" fill="#fff6c8" opacity=".14"/><circle cx="748" cy="714" r="12" fill="#fff6c8"/>` +
      palm(1450, 900, 0.95, '#0b0814', -1)
    ),
    // a long drive in the dark
    road: () => svg(
      sky('rd', [[0, '#05040c'], [0.65, '#18102a'], [1, '#3a1f2a']]) + stars(140, 3, 500) +
      hills([[0, 560], [220, 500], [480, 540], [760, 470], [1040, 530], [1300, 480], [1600, 540]], '#120c1c', 600) +
      `<path d="M0 600 H1600 V900 H0 Z" fill="#0c0912"/><path d="M700 600 L 900 600 L 1500 900 L 100 900 Z" fill="#1a1622"/>` +
      [0, 1, 2, 3, 4].map(i => { const y = 610 + i * i * 14 + i * 20, w = 4 + i * 6; return `<rect x="${800 - w / 2}" y="${y}" width="${w}" height="${10 + i * 12}" fill="#ffd98a" opacity=".8"/>`; }).join('') +
      `<path d="M800 600 L 420 900 L 1180 900 Z" fill="#fff8d8" opacity=".06"/>` +
      `<defs><radialGradient id="rdv" cx=".5" cy=".6" r=".7"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#rdv)"/>`
    ),
    // the room they keep you in
    cell: () => svg(
      `<rect width="${W}" height="${H}" fill="#1a1716"/>` +
      (() => { const r = rng(5); let s = ''; for (let y = 0; y < 640; y += 44) for (let x = (y / 44 % 2) * 60; x < W; x += 120) s += `<rect x="${x}" y="${y}" width="116" height="40" fill="#24201e" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`; return s; })() +
      `<rect y="640" width="${W}" height="260" fill="#110f0e"/>` +
      `<line x1="800" y1="0" x2="800" y2="180" stroke="#000" stroke-width="3"/><circle cx="800" cy="196" r="20" fill="#ffe9a8"/>` + glow('cl', 800, 196, 140, '#ffe9a8', 0.8) +
      `<path d="M800 210 L 420 900 L 1180 900 Z" fill="#ffe9a8" opacity=".09"/>` +
      `<rect x="1180" y="250" width="220" height="400" fill="#0c0a09" stroke="#2e2a27" stroke-width="10"/><rect x="1186" y="636" width="208" height="8" fill="#ffd98a" opacity=".6"/>` +
      // the chair in the light
      `<rect x="730" y="560" width="140" height="18" fill="#3a2a1e"/><rect x="740" y="440" width="18" height="140" fill="#3a2a1e"/><rect x="842" y="440" width="18" height="140" fill="#3a2a1e"/><rect x="740" y="440" width="120" height="16" fill="#3a2a1e"/><rect x="742" y="578" width="14" height="110" fill="#2a1e14"/><rect x="844" y="578" width="14" height="110" fill="#2a1e14"/>` +
      `<rect width="${W}" height="${H}" fill="url(#vig)"/><defs><radialGradient id="vig" cx=".5" cy=".4" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></radialGradient></defs>`
    ),
    // Don Severo's office in the hacienda
    office: () => svg(
      sky('of', [[0, '#2a160e'], [1, '#160b07']]) +
      `<g>${arch(560, 120, 480, 470, '#0d1530')}</g>` + `<defs><clipPath id="ofw"><path d="M560 590 V 360 A 240 240 0 0 1 1040 360 V 590 Z"/></clipPath></defs>` +
      `<g clip-path="url(#ofw)"><rect x="560" y="120" width="480" height="470" fill="#141c40"/>${stars(30, 9, 400).replace(/cx="(\d+)"/g, (m, v) => `cx="${560 + (+v % 480)}"`)}<circle cx="900" cy="250" r="34" fill="#f4efe2"/>${city(4, 590, 40, 150, '#0b0f24', '#ffcf6b', 0.25, 560, 1040)}</g>` +
      `<path d="M560 590 V 360 A 240 240 0 0 1 1040 360 V 590" fill="none" stroke="#6b3e22" stroke-width="22"/><line x1="800" y1="122" x2="800" y2="590" stroke="#6b3e22" stroke-width="10"/><line x1="560" y1="420" x2="1040" y2="420" stroke="#6b3e22" stroke-width="8"/>` +
      // bookcases
      [60, 1240].map(x => `<rect x="${x}" y="80" width="300" height="600" fill="#2a160c"/>` + [0, 1, 2, 3].map(r => `<rect x="${x}" y="${200 + r * 120}" width="300" height="12" fill="#4a2a16"/>` + Array.from({ length: 11 }, (_, i) => `<rect x="${x + 12 + i * 26}" y="${130 + r * 120 + (i % 3) * 6}" width="20" height="${70 - (i % 3) * 6}" fill="${['#7f1d1d', '#1e3a5f', '#4a5a2a', '#6b4a1e', '#3a2a4a'][(i + r) % 5]}"/>`).join('')).join('')).join('') +
      // tile floor, desk, lamp, smoke
      `<rect y="680" width="${W}" height="220" fill="#5a2a18"/>` + Array.from({ length: 16 }, (_, i) => `<path d="M${i * 100} 680 L ${i * 100 - 260} 900" stroke="#3a1a0e" stroke-width="3"/>`).join('') + `<rect y="760" width="${W}" height="3" fill="#3a1a0e"/><rect y="830" width="${W}" height="3" fill="#3a1a0e"/>` +
      `<rect x="420" y="620" width="760" height="40" rx="6" fill="#3a1e10"/><rect x="450" y="660" width="700" height="200" fill="#2a140a"/><rect x="470" y="680" width="300" height="160" fill="#341a0c" stroke="#4a2814" stroke-width="6"/><rect x="830" y="680" width="300" height="160" fill="#341a0c" stroke="#4a2814" stroke-width="6"/>` +
      `<rect x="1010" y="520" width="10" height="100" fill="#c9a24a"/><path d="M960 520 h110 l-24 -60 h-62 z" fill="#1f5f3a"/>` + glow('ofl', 1015, 560, 200, '#ffd98a', 0.4) +
      `<rect x="560" y="604" width="120" height="16" rx="3" fill="#e8dcc0"/><rect x="700" y="596" width="60" height="24" rx="3" fill="#2a2a2a"/><path d="M745 596 q 20 -50 -10 -90 q -30 -40 10 -90" stroke="#ddd" stroke-width="6" fill="none" opacity=".25"/>`
    ),
    // La Perla, old town at night
    perla: () => svg(
      sky('pl', [[0, '#0b0820'], [1, '#2a1640']]) + stars(60, 21, 300) +
      `<rect x="0" y="230" width="${W}" height="520" fill="#6b3f2a"/>` +
      [0, 1, 2, 3, 4].map(i => `<rect x="${i * 330 - 20}" y="${210 + (i % 2) * 30}" width="320" height="${560 - (i % 2) * 30}" fill="${['#7a2e2e', '#a0603a', '#2e5a6b', '#8a6a2a', '#5a2e6b'][i]}"/>` + [0, 1].map(k => arch(i * 330 + 30 + k * 150, 330, 110, 200, '#1a0f14')).join('') + [0, 1].map(k => `<rect x="${i * 330 + 40 + k * 150}" y="${560}" width="90" height="190" fill="#14090c"/>`).join('')).join('') +
      lights(0, 260, 800, 280, 70, 12, '#ffcf6b') + lights(800, 280, 1600, 250, 70, 12, '#ff8ab5') +
      `<rect x="560" y="420" width="480" height="330" fill="#1a0d10"/>` + arch(640, 470, 320, 280, '#ffcf6b') + arch(660, 490, 280, 260, '#3a1a10') +
      neon(800, 400, 'LA PERLA', '#ff6fb5', 74) + `<text x="800" y="445" font-family="Arial" font-weight="700" font-size="22" fill="#ffd98a" text-anchor="middle" letter-spacing="8">CASINO · DESDE 1962</text>` +
      `<rect y="750" width="${W}" height="150" fill="#2a1c1a"/>` + Array.from({ length: 20 }, (_, i) => `<rect x="${i * 84}" y="${760 + (i % 2) * 40}" width="80" height="36" rx="6" fill="#3a2826"/>`).join('') +
      glow('plg', 800, 700, 360, '#ffcf6b', 0.25)
    ),
    // six weeks of nights: the ledger
    ledger: () => svg(
      `<rect width="${W}" height="${H}" fill="#1a110c"/>` + glow('lgg', 800, 380, 700, '#ffcf7a', 0.35) +
      `<path d="M330 260 Q 800 200 800 250 Q 800 200 1270 260 L 1290 780 Q 800 720 800 770 Q 800 720 310 780 Z" fill="#f3ead6"/><path d="M800 250 V 770" stroke="#c9b48a" stroke-width="4"/>` +
      Array.from({ length: 14 }, (_, i) => `<path d="M370 ${310 + i * 32} H 760" stroke="#b8c4d8" stroke-width="2"/><path d="M840 ${310 + i * 32} H 1230" stroke="#b8c4d8" stroke-width="2"/>`).join('') +
      Array.from({ length: 12 }, (_, i) => `<text x="${i < 6 ? 390 : 860}" y="${335 + (i % 6) * 64}" font-family="Courier New,monospace" font-weight="700" font-size="26" fill="#2a2a4a">${['Wk 1  +$11,200', 'Wk 2  +$19,850', 'Wk 3  −$6,400', 'Wk 4  +$41,300', 'Wk 5  +$72,900', 'Wk 6  +$86,150', 'La Perla  ×9', 'Back rooms ×7', 'Club Azul ×4', 'Heat: low', 'Book: 99.7%', 'Total $250,000'][i]}</text>`).join('') +
      `<circle cx="1330" cy="760" r="60" fill="#c8102e"/><circle cx="1330" cy="760" r="44" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="14 10"/><circle cx="1340" cy="745" r="60" fill="#1f8a4c"/><circle cx="1340" cy="745" r="44" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="14 10"/><circle cx="260" cy="740" r="60" fill="#e2b320"/><circle cx="260" cy="740" r="44" fill="none" stroke="#2a1b08" stroke-width="8" stroke-dasharray="14 10"/>` +
      `<rect x="1180" y="160" width="14" height="140" fill="#2a2a2a" transform="rotate(30 1187 230)"/>`
    ),
    // Tijuana: the border city
    tijuana: () => svg(
      sky('tj', [[0, '#14082a'], [0.6, '#6a1f4a'], [1, '#ff7a4a']]) + stars(40, 31, 260) +
      hills([[0, 520], [300, 420], [600, 470], [900, 400], [1200, 460], [1600, 410]], '#3a1430', 560) +
      city(41, 690, 80, 240, '#1c0a22', '#ffb36b', 0.3) +
      `<path d="M560 690 V 430 Q 800 260 1040 430 V 690 h-50 V 450 Q 800 330 610 450 V 690 Z" fill="#c9c4cf" opacity=".9"/>` +
      `<rect y="690" width="${W}" height="210" fill="#140818"/>` + neon(800, 830, 'CASINO FRONTERA', '#5fd3ff', 44) +
      lights(0, 700, 1600, 700, 40, 26, '#ffcf6b') + `<rect y="800" width="${W}" height="6" fill="#ff7a4a" opacity=".4"/>`
    ),
    // Monterrey: the saddle mountain over the city
    monterrey: () => svg(
      sky('mt', [[0, '#1a2a5a'], [0.55, '#e07a5f'], [1, '#f2c48d']]) +
      hills([[0, 560], [260, 420], [420, 300], [560, 380], [680, 250], [780, 210], [880, 300], [1000, 330], [1180, 230], [1300, 330], [1600, 450]], '#4a3a5a', 620) +
      hills([[0, 600], [400, 540], [800, 580], [1200, 520], [1600, 580]], '#2e2440', 640) +
      city(55, 760, 90, 330, '#161226', '#ffd98a', 0.32) + `<rect y="760" width="${W}" height="140" fill="#0e0b18"/>` + neon(800, 850, 'HOTEL IMPERIAL', '#ffd36b', 44)
    ),
    // Mazatlán: the Malecón and the lighthouse
    mazatlan: () => svg(
      sky('mz', [[0, '#05112a'], [0.7, '#123a5a'], [1, '#2a6a7a']]) + stars(90, 61, 380) + `<circle cx="380" cy="170" r="50" fill="#f4efe2"/>` + glow('mzm', 380, 170, 200, '#f4efe2', 0.25) +
      hills([[1000, 560], [1180, 380], [1300, 360], [1420, 430], [1600, 520]], '#0a1a26', 600) +
      `<rect x="1268" y="270" width="36" height="100" fill="#e8e2d0"/><rect x="1260" y="258" width="52" height="16" fill="#2a2a2a"/><circle cx="1286" cy="250" r="12" fill="#fff6c8"/><path d="M1286 250 L 560 170 L 560 330 Z" fill="#fff6c8" opacity=".12"/>` +
      sea(600, '#0e3a52', '#061826', '#f4efe2', 380) +
      `<path d="M0 720 Q 800 680 1600 720 V 900 H0 Z" fill="#2a2a34"/><rect y="712" width="${W}" height="14" fill="#c9c4cf"/>` +
      [140, 420, 700, 980, 1260, 1540].map(x => `<rect x="${x}" y="600" width="8" height="112" fill="#111"/><circle cx="${x + 4}" cy="598" r="10" fill="#ffd98a"/>` + `<circle cx="${x + 4}" cy="598" r="40" fill="#ffd98a" opacity=".15"/>`).join('') +
      palm(60, 900, 0.9, '#05080f') + palm(1560, 900, 0.85, '#05080f', -1) + neon(800, 820, 'EL FARO GRAND', '#ff6fb5', 40)
    ),
    // Mexico City: the volcanoes over the sprawl
    cdmx: () => svg(
      sky('cd', [[0, '#3a2a6a'], [0.6, '#d98a8a'], [1, '#f5d0a0']]) +
      `<path d="M120 520 L 380 300 L 430 290 L 470 310 L 700 520 Z" fill="#8a7aa0"/><path d="M380 300 L 430 290 L 470 310 L 440 340 L 400 330 Z" fill="#f4efe2"/>` +
      `<path d="M820 520 L 1000 360 L 1080 340 L 1160 370 L 1360 520 Z" fill="#9a8ab0"/><path d="M1000 360 L 1080 340 L 1160 370 L 1110 390 L 1040 380 Z" fill="#f4efe2"/>` +
      `<rect y="500" width="${W}" height="80" fill="#c9a0a0" opacity=".5"/>` +
      city(77, 700, 60, 200, '#3a2a4a', '#ffe0a0', 0.18) + city(78, 790, 120, 380, '#1e1630', '#ffd98a', 0.3) +
      `<rect x="770" y="300" width="60" height="420" fill="#1e1630"/><path d="M770 300 L 800 240 L 830 300 Z" fill="#1e1630"/>` +
      `<rect y="790" width="${W}" height="110" fill="#120c1e"/>` + neon(800, 860, 'CLUB ZAFIRO', '#ffd36b', 40)
    ),
    // Las Vegas: the Strip at night
    vegas: () => svg(
      sky('lv', [[0, '#0b0620'], [0.55, '#3a1260'], [1, '#c2410c']]) + stars(40, 91, 260) +
      `<path d="M0 560 L 260 420 L 420 470 L 640 380 L 900 470 L 1120 400 L 1380 460 L 1600 420 V 600 H 0 Z" fill="#1a0b2a"/>` +
      city(91, 760, 140, 460, '#140a24', '#f5c542', 0.4) + city(92, 800, 60, 220, '#0c0618', '#ff6fb5', 0.3) +
      `<rect x="740" y="250" width="120" height="510" fill="#1d2b4f"/><rect x="752" y="270" width="96" height="470" fill="#f5c54222"/>` + glow('lvg', 800, 300, 360, '#f5c542', 0.35) +
      `<rect y="780" width="${W}" height="120" fill="#07040f"/>` + neon(800, 860, 'THE SILVER MESA', '#f5c542', 44)
    ),
    // an old cantina: where the old-timers talk about Walt
    cantina: () => svg(
      `<rect width="${W}" height="${H}" fill="#2a160c"/>` + glow('ctg', 800, 300, 700, '#ffb36b', 0.3) +
      `<rect x="0" y="120" width="${W}" height="18" fill="#4a2814"/><rect x="0" y="260" width="${W}" height="18" fill="#4a2814"/><rect x="0" y="400" width="${W}" height="18" fill="#4a2814"/>` +
      (() => { const r = rng(13); let s = ''; for (const y of [120, 260, 400]) for (let x = 30; x < W - 30; x += 44 + r() * 20) { const h = 60 + r() * 50, c = ['#3a6a2a', '#8a5a1a', '#c9a24a', '#2a4a6a', '#7a2a2a'][Math.floor(r() * 5)]; s += `<rect x="${x.toFixed(0)}" y="${(y - h).toFixed(0)}" width="26" height="${h.toFixed(0)}" rx="5" fill="${c}" opacity=".9"/><rect x="${(x + 9).toFixed(0)}" y="${(y - h - 18).toFixed(0)}" width="8" height="20" fill="${c}"/>`; } return s; })() +
      `<rect x="0" y="560" width="${W}" height="60" fill="#5a3018"/><rect x="0" y="620" width="${W}" height="280" fill="#3a1e0e"/>` + Array.from({ length: 9 }, (_, i) => `<rect x="${i * 190 + 20}" y="640" width="150" height="240" fill="#2e180a" stroke="#4a2814" stroke-width="5"/>`).join('') +
      `<rect x="620" y="428" width="360" height="124" rx="8" fill="#c9a24a"/><rect x="632" y="440" width="336" height="100" fill="#3a2a20"/><rect x="660" y="452" width="120" height="76" fill="#d8c8a0" transform="rotate(-4 720 490)"/><rect x="672" y="462" width="96" height="54" fill="#6a5a4a" transform="rotate(-4 720 490)"/><text x="880" y="500" font-family="Georgia,serif" font-style="italic" font-size="30" fill="#e8d8b0" text-anchor="middle">1963</text>` +
      `<rect x="300" y="500" width="34" height="60" rx="6" fill="#c9a24a" opacity=".85"/><rect x="296" y="494" width="42" height="14" rx="4" fill="#f5f0e8"/>`
    ),
    // the end: dawn on the beach
    dawn: () => svg(
      sky('dw', [[0, '#5a7ab0'], [0.5, '#f2b8a0'], [0.62, '#ffe0b0']]) + `<circle cx="800" cy="540" r="140" fill="#fff0c8"/>` + glow('dwg', 800, 540, 520, '#fff0c8', 0.5) +
      sea(540, '#f2c8b0', '#4a6a9a', '#fff6d8') + `<path d="M0 780 Q 500 740 900 770 T 1600 760 V 900 H 0 Z" fill="#f0d6b0"/>` +
      palm(140, 900, 1.1, '#2a2440') + palm(1480, 900, 1, '#2a2440', -1)
    )
  };
  window.SCENES = S;
})();
