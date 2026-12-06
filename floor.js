/* Book Jack: the casino floor. A drawn room you walk around: the blackjack pit your crew is working,
   the poker table, roulette, a bank of slot machines, the bar, and Don Severo's office door.
   Tap anything and Jack walks over to it. Loaded after app.js and games.js; replaces the old list view. */
'use strict';
(function () {
const MACHINES = [
  { id: 'pinata', room: 'tumble', n: 'Piñata Fiesta', c1: '#f472b6', c2: '#3b0a2a', icons: ['🪅', '🎆', '🌶️'] },
  { id: 'sol', room: 'tumble', n: 'Templo del Sol', c1: '#fbbf24', c2: '#1e1b4b', icons: ['☀️', '🦅', '🐍'] },
  { id: 'estampida', room: 'tumble', n: 'Estampida', c1: '#fb923c', c2: '#1c1917', icons: ['🐂', '🌵', '🌕'] },
  { id: 'boveda', room: 'slots', n: 'Bóveda de Oro', c1: '#d4a017', c2: '#3a1d0b', icons: ['💰', '🗝️', '📕'] },
  { id: 'coyote', room: 'slots', n: 'El Coyote', c1: '#f97316', c2: '#3b1406', icons: ['🐺', '🏚️', '🏠'] },
  { id: 'catrina', room: 'slots', n: 'La Catrina', c1: '#e879f9', c2: '#2a0b33', icons: ['💀', '🌼', '🎡'] }
];
window.MACHINES = MACHINES;
// where everything stands, in % of the room. wide: computers and tablets. tall: phones held upright.
const SPOTS = {
  wide: { ar: '16 / 10', bj: [[17, 25], [36, 25], [55, 25], [17, 56], [36, 56], [55, 56]], poker: [82, 22], roul: [82, 54], slots: [[58, 80], [65, 80], [72, 80], [79, 80], [86, 80], [93, 80]], bar: [24, 88], door: [45, 7] },
  tall: { ar: '10 / 17', bj: [[27, 14], [73, 14], [27, 30], [73, 30], [27, 46], [73, 46]], poker: [73, 63], roul: [27, 63], slots: [[10, 80], [26, 80], [42, 80], [58, 80], [74, 80], [90, 80]], bar: [50, 94], door: [50, 3] }
};
let built = '', jackAt = null, walking = false, wanderT = 0;
const layout = () => innerWidth < 700 && innerHeight > innerWidth ? 'tall' : 'wide';

const tableSVG = () => `<svg viewBox="0 0 200 120" aria-hidden="true"><path d="M10 16H190A90 96 0 0 1 10 16Z" fill="var(--felt)" stroke="#5a3d2b" stroke-width="8"/><path d="M44 16A56 58 0 0 0 156 16" fill="none" stroke="#ffffff2e" stroke-width="1.5"/><rect x="84" y="20" width="32" height="8" rx="2" fill="#0006"/></svg>`;
const pokerSVG = () => `<svg viewBox="0 0 200 120" aria-hidden="true"><ellipse cx="100" cy="60" rx="92" ry="50" fill="#0e4a2f" stroke="#5a3d2b" stroke-width="9"/><ellipse cx="100" cy="60" rx="66" ry="32" fill="none" stroke="#ffffff22" stroke-width="1.5"/>${[78, 90, 102, 114].map((x, i) => `<rect x="${x}" y="54" width="10" height="14" rx="2" fill="#fff"/><rect x="${x + 1.5}" y="56" width="7" height="10" rx="1" fill="${i % 2 ? '#c8102e' : '#111'}" opacity=".18"/>`).join('')}<circle cx="100" cy="82" r="5" fill="#ffd36b" stroke="#8a5a00"/><circle cx="108" cy="82" r="5" fill="#c8102e" stroke="#7f1d1d"/></svg>`;
const roulSVG = () => {
  let spokes = '';
  for (let i = 0; i < 18; i++) { const a = i * 20 * Math.PI / 180; spokes += `<path d="M46 60 L${46 + 30 * Math.cos(a)} ${60 + 30 * Math.sin(a)} A30 30 0 0 1 ${46 + 30 * Math.cos(a + 0.349)} ${60 + 30 * Math.sin(a + 0.349)}Z" fill="${i === 0 ? '#16a34a' : i % 2 ? '#111' : '#c8102e'}"/>`; }
  let grid = '';
  for (let c = 0; c < 6; c++) for (let r = 0; r < 3; r++) grid += `<rect x="${92 + c * 16}" y="${36 + r * 16}" width="15" height="15" fill="${(c + r) % 2 ? '#c8102e' : '#111'}" opacity=".85"/>`;
  return `<svg viewBox="0 0 200 120" aria-hidden="true"><rect x="6" y="18" width="188" height="86" rx="18" fill="#0e4a2f" stroke="#5a3d2b" stroke-width="8"/><circle cx="46" cy="60" r="36" fill="#5a3d2b"/>${spokes}<circle cx="46" cy="60" r="12" fill="#d4a017"/><circle class="rball" cx="46" cy="33" r="3" fill="#fff"/>${grid}<rect x="92" y="86" width="95" height="10" fill="#ffffff22"/></svg>`;
};
const slotSVG = m => `<svg viewBox="0 0 80 130" aria-hidden="true"><rect x="6" y="4" width="68" height="18" rx="8" fill="${m.c1}"/><g class="slights">${[14, 26, 38, 50, 62].map(x => `<circle cx="${x + 2}" cy="13" r="3" fill="#fff"/>`).join('')}</g><rect x="4" y="22" width="72" height="104" rx="10" fill="${m.c2}" stroke="${m.c1}" stroke-width="3"/><rect x="12" y="32" width="56" height="40" rx="6" fill="#fff6e0" stroke="#0008" stroke-width="2"/><rect x="12" y="82" width="56" height="10" rx="3" fill="#0006"/><rect x="24" y="100" width="32" height="14" rx="5" fill="${m.c1}"/><rect x="74" y="40" width="5" height="34" rx="2" fill="#9ca3af"/><circle cx="76.5" cy="38" r="5" fill="#ef4444"/></svg>`;
const barSVG = () => `<svg viewBox="0 0 300 90" aria-hidden="true"><rect x="10" y="4" width="280" height="26" rx="4" fill="#24180f"/>${Array.from({ length: 14 }, (_, i) => `<rect x="${22 + i * 19}" y="${8 + (i % 3) * 2}" width="8" height="${18 - (i % 3) * 2}" rx="2" fill="${['#84cc16', '#f59e0b', '#a855f7', '#38bdf8', '#ef4444'][i % 5]}" opacity=".85"/>`).join('')}<rect x="4" y="44" width="292" height="38" rx="12" fill="#5a3d2b" stroke="#3b2a1c" stroke-width="4"/><rect x="4" y="44" width="292" height="8" rx="4" fill="#8a6a4a"/></svg>`;
const doorSVG = () => `<svg viewBox="0 0 80 60" aria-hidden="true"><rect x="14" y="4" width="52" height="56" rx="4" fill="#3b2a1c" stroke="#d4a017" stroke-width="3"/><rect x="22" y="12" width="16" height="20" rx="2" fill="#24180f"/><rect x="42" y="12" width="16" height="20" rx="2" fill="#24180f"/><circle cx="56" cy="40" r="3" fill="#d4a017"/></svg>`;

function build(el) {
  const L = SPOTS[layout()], lay = layout();
  const at = (p, cls, inner, attrs = '') => `<button class="fp ${cls}" style="left:${p[0]}%;top:${p[1]}%" ${attrs}>${inner}</button>`;
  let html = `<div class="cmap ${lay}" style="aspect-ratio:${L.ar}"><div class="carpet"></div>`;
  html += at(L.door, 'door', `${doorSVG()}<span class="flab">Severo's office</span>`, 'data-fp="office" aria-label="Don Severo\'s office: the menu"');
  html += L.bj.map((p, k) => at(p, 'bj', `<span class="fdeal"></span>${tableSVG()}<span class="fseats"></span><span class="flab"><b>Blackjack ${k + 1} <small class="fdk"></small></b><i class="fcnt"></i></span><span class="fsig"></span>`, `data-fp="bj" data-k="${k}" aria-label="Blackjack table ${k + 1}"`)).join('');
  html += at(L.poker, 'poker', `${pokerSVG()}<span class="fseats p"></span><span class="flab"><b>Poker</b><i>Hold'em · blinds ${fmt(Math.max(10, stop().min * 2))}</i></span>`, 'data-fp="poker" aria-label="Poker table"');
  html += at(L.roul, 'roul', `${roulSVG()}<span class="flab"><b>Roulette</b><i>single zero</i></span>`, 'data-fp="roulette" aria-label="Roulette table"');
  html += L.slots.map((p, i) => at(p, 'slot', `${slotSVG(MACHINES[i])}<span class="sscr">${MACHINES[i].icons.join('')}</span><span class="flab"><b>${MACHINES[i].n}</b></span>`, `data-fp="slots" data-m="${MACHINES[i].id}" data-room="${MACHINES[i].room}" aria-label="${MACHINES[i].n} slot machine"`)).join('');
  html += at(L.bar, 'bar', `${barSVG()}<span class="fbart"></span><span class="flab"><b>The bar</b><i>let the crew work</i></span>`, 'data-fp="crew" aria-label="The bar: watch the crew run"');
  html += `<div class="fwalk" id="fwalkers"></div><div class="fjack" id="fjack">${avatar(YOU)}<span>Jack</span></div></div>`;
  el.innerHTML = `<div class="fbar2" id="fbar2"></div>` + html;
  built = lay; jackAt = null;
  const map = el.querySelector('.cmap');
  map.addEventListener('click', onTap);
}
function placeXY(sel) {
  const map = $('#floor .cmap'), el = map && map.querySelector(sel); if (!el) return null;
  const m = map.getBoundingClientRect(), r = el.getBoundingClientRect();
  return [r.left - m.left + r.width / 2, r.top - m.top + r.height * 0.85];
}
function moveJack(sel, instant) {
  const j = $('#fjack'), xy = placeXY(sel); if (!j || !xy) return 0;
  const cur = jackAt ? placeXY(jackAt) : null, d = cur ? Math.hypot(xy[0] - cur[0], xy[1] - cur[1]) : 0;
  const ms = instant ? 0 : Math.min(1100, 250 + d * 1.6);
  j.style.transition = instant ? 'none' : `transform ${ms}ms cubic-bezier(.45,.05,.35,1)`;
  j.style.transform = `translate(${xy[0]}px, ${xy[1]}px) translate(-50%, -60%)`;
  j.classList.toggle('walking', !instant && d > 4);
  jackAt = sel;
  if (!instant) setTimeout(() => j.classList.remove('walking'), ms);
  return ms;
}
function onTap(e) {
  const b = e.target.closest('.fp'); if (!b || walking) return;
  Snd.init();
  const kind = b.dataset.fp, lock = S.stage === 'opener';
  const idle = phase === 'bet' && !busy;
  if (!idle) { toast('Finish this hand first.'); return; }
  if (kind === 'bj') {
    const k = +b.dataset.k;
    if (lock && k) { toast('Finish this shoe first.'); return; }
    if (k === at) { go(b, () => { view = 'table'; render(); }); return; }
    go(b, () => join(k)); return;
  }
  if (kind === 'office') { go(b, () => openMap()); return; }
  if (!S.prog[0].done) { toast('Finish training at La Perla first.'); return; }
  if (kind === 'slots') { go(b, () => openRoom(b.dataset.room, b.dataset.m)); return; }
  go(b, () => openRoom(kind));
}
function go(b, then) {
  walking = true;
  const sel = b.dataset.fp === 'bj' ? `.fp.bj[data-k="${b.dataset.k}"]` : b.dataset.m ? `.fp.slot[data-m="${b.dataset.m}"]` : `.fp.${b.classList[1]}`;
  const ms = moveJack(sel);
  Snd.chip();
  setTimeout(() => { walking = false; then(); }, ms + 120);
}
// a few other guests drift between the games so the room feels alive
function wander() {
  const box = $('#fwalkers'), map = $('#floor .cmap'); if (!box || !map) return;
  const spots = $$('#floor .fp:not(.door)'), m = map.getBoundingClientRect();
  const spotXY = () => { const r = pick(spots).getBoundingClientRect(); return [r.left - m.left + r.width * (0.3 + Math.random() * 0.4), r.top - m.top + r.height * 1.02]; };
  const place = (g, instant) => { const [x, y] = spotXY(); g.style.transition = instant ? 'none' : ''; g.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; };
  if (!box.children.length) {
    box.innerHTML = NPCS.slice(0, 3).map((p, i) => `<span class="fguest" data-i="${i}">${avatar(p)}</span>`).join('');
    [...box.children].forEach(g => place(g, true));
    return;
  }
  // one guest at a time strolls slowly to another game; the rest stay put
  if (Math.random() < 0.5) place(pick([...box.children]));
}
const FS = { 0: [92, 30], 1: [80, 62], 2: [64, 84], 3: [50, 92], 4: [36, 84], 5: [20, 62], 6: [8, 30] };
function update(el) {
  const lock = S.stage === 'opener', keep = 25000, idle = phase === 'bet' && !busy;
  const spare = Math.max(0, Math.min(S.debt, Math.floor(S.bank - keep)));
  $('#fbar2').innerHTML = `<div><span class="kick">${esc(stop().name)} · ${esc(stop().where)}</span><span class="lbl">${lock ? 'Finish this shoe at Table 1 first.' : 'Tap a table or a machine and Jack walks over.'}</span></div>${tut() ? `<div class="debtbox"><span class="lbl">The test</span><b>${fmt(TEST_GOAL)}</b></div>` : `<div class="debtbox"><span class="lbl">${S.debt ? 'Owed to Don Severo' : 'Paid in full'}</span><b>${fmt(S.debt)}</b><button class="btn primary sm" data-a="pay"${spare > 0 && idle ? '' : ' disabled'} title="Pays what you have above a ${fmt(keep)} bankroll">Pay ${fmt(spare)}</button></div>`}`;
  const show = assist() || S.mode === 'practice';
  tables.forEach(t => {
    const b = el.querySelector(`.fp.bj[data-k="${t.k}"]`); if (!b) return;
    const v = tcOf(t), shuf = shuffling(t), here = t === T();
    b.classList.toggle('hot', v >= hotLine() && !shuf); b.classList.toggle('sig', !!t.sig && !here); b.classList.toggle('here', here);
    b.style.setProperty('--sc', t.host ? t.host.c : 'var(--acc)');
    b.disabled = lock && t.k > 0;
    b.querySelector('.fdeal').innerHTML = avatar(stop().dealer);
    b.querySelector('.fseats').innerHTML = t.seats.map((s, i) => {
      const [x, y] = FS[i];
      if (i === 3) return here ? `<span class="fsit you" style="left:${x}%;top:${y}%">${avatar(YOU)}</span>` : '';
      return s ? `<span class="fsit${s.crew ? ' crew' : ''}" style="left:${x}%;top:${y}%;--sc:${s.p.c}">${avatar(s.p)}</span>` : '';
    }).join('');
    b.querySelector('.fdk').textContent = t.decks === 2 ? '· double deck' : `· ${t.decks || stop().decks} decks`;
    b.querySelector('.fcnt').innerHTML = shuf ? 'shuffling' : show ? `${sgn(t.rc)} · TC <b>${sgn(v)}</b>${v >= 1 ? ` · bet ${short(kellyBet(v))}` : ''}` : (t.host ? esc(t.host.short) + ' is counting' : 'open seat');
    b.querySelector('.fsig').innerHTML = t.sig && !here ? `<q>${esc(t.host ? t.host.short + ': ' : '')}${esc(codeWord(t.sig.rc))}!</q>` : '';
  });
  const pk = el.querySelector('.fp.poker .fseats');
  if (pk && !pk.innerHTML) pk.innerHTML = NPCS.slice(4, 8).map((p, i) => `<span class="fsit" style="left:${[14, 38, 62, 86][i]}%;top:${[30, 4, 4, 30][i]}%">${avatar(p)}</span>`).join('');
  const bt = el.querySelector('.fbart');
  if (bt && !bt.innerHTML) bt.innerHTML = `<span class="fsit" style="left:30%;top:20%">${avatar(NICO)}</span>`;
  $$('#floor .fp:not(.bj):not(.door)').forEach(b => { b.classList.toggle('locked', !S.prog[0].done); });
}
renderFloor = function () {
  const el = $('#floor'); if (!el || view !== 'floor') return;
  if (built !== layout() || !el.querySelector('.cmap')) build(el);
  update(el);
  if (!jackAt) requestAnimationFrame(() => moveJack(`.fp.bj[data-k="${at}"]`, true));
  if (!wanderT) wanderT = setInterval(() => { if (view === 'floor' && !document.hidden) wander(); else { clearInterval(wanderT); wanderT = 0; } }, 5000);
  if (!el.dataset.w) { el.dataset.w = 1; setTimeout(wander, 300); }
};
addEventListener('resize', () => { if (view === 'floor') { built = ''; renderFloor(); } });
})();
