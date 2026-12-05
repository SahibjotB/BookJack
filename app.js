/* Book Jack: a card-counting campaign. Table, coaching, XP, heat, route, crew and count school. */
{
const E = window.HOC;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, RM ? Math.min(ms, 80) : ms));
const fmt = n => { n = Math.round(n * 100) / 100; return (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
const short = n => Math.abs(n) >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : Math.abs(n) >= 1e5 ? '$' + Math.round(n / 1e3) + 'K' : fmt(Math.floor(n));
const sgn = n => (n > 0 ? '+' : '') + n;

/* Monetization hooks. Nothing here takes real money.
   adsEnabled: show the [data-ad-slot] placeholders once an ad network is wired in.
   premium: a future monthly membership (no ads, bigger stakes, extra felts and card backs).
   stake: later this can play a rewarded ad before Vera re-stakes a broke player. */
const Monetize = {
  adsEnabled: false,
  premium: false,
  stake(amount, done) { done(this.premium ? amount * 2 : amount); },
  showSlots() { $$('[data-ad-slot]').forEach(el => { el.hidden = !this.adsEnabled || this.premium; }); }
};

/* ---------- the route ---------- */
const STOPS = [
  { name: 'The Basement Game', where: 'Vera\'s card room', decks: 4, h17: false, surrender: false, min: 10, max: 1000, side: 100, felt: '#0f6b43', acc: '#b8f25c', accink: '#10200a', chips: [5, 10, 25, 100, 500], heat: 0, goal: { lessons: 8 },
    intro: 'Vera Kane runs a counting crew. Three spotters count the tables, and you\'re the big player they call in. Learn the count first.',
    outro: 'You passed. Vera hands you a train ticket: the riverboat is next.' },
  { name: 'Riverboat Royale', where: 'Mississippi River', decks: 4, h17: true, surrender: false, min: 10, max: 1000, side: 200, felt: '#7a1530', acc: '#ff8a73', accink: '#2a0a05', chips: [5, 25, 100, 500, 1000], heat: 0.6, goal: { profit: 400, book: 30 },
    intro: 'The dealer hits soft 17 here. Count quietly, bet with it, and watch the heat.',
    outro: 'Vera taps the shoe. "Out west, the real money."' },
  { name: 'Desert Mirage', where: 'Reno, Nevada', decks: 4, h17: false, surrender: true, min: 25, max: 2500, side: 500, felt: '#16508f', acc: '#5fd3ff', accink: '#04202c', chips: [5, 25, 100, 500, 1000], heat: 1, goal: { profit: 1000, checks: 2 },
    intro: 'Late surrender and a sharper pit. Pass the count checks and spread your bets.',
    outro: 'Two spotters join the crew. Next stop: the Strip.' },
  { name: 'Neon Strip', where: 'Las Vegas', decks: 4, h17: true, surrender: true, min: 100, max: 10000, side: 1000, felt: '#0b5e66', acc: '#ff6fb5', accink: '#2a0618', chips: [25, 100, 500, 1000, 5000], heat: 1.3, goal: { profit: 4000, checks: 3 },
    intro: '$100 minimums and cameras on every felt. Take $4,000 without getting backed off.',
    outro: 'An invitation arrives from a private salon on the Riviera.' },
  { name: 'Monte Royale Salon', where: 'The Riviera', decks: 4, h17: false, surrender: true, min: 500, max: 50000, side: 2500, felt: '#3d2a63', acc: '#ffd36b', accink: '#2a1d02', chips: [100, 500, 1000, 5000, 25000], heat: 1.6, goal: { profit: 20000, checks: 3 },
    intro: '$500 minimum. Take $20,000 and the crew retires as legends.',
    outro: 'You beat the house with nothing but arithmetic. Every casino stays open.' }
];
const CHIP = { 1: ['#f2ede2', '#1b2a4a'], 5: ['#c8102e', '#fff'], 10: ['#2b6fd6', '#fff'], 25: ['#1f8a4c', '#fff'], 100: ['#1b1b1d', '#fff'], 500: ['#6b3fa0', '#fff'], 1000: ['#e2b320', '#2a1b08'], 5000: ['#e0661b', '#fff'], 25000: ['#9fd6e8', '#0d2a33'] };
const chipLabel = v => v >= 1000 ? v / 1000 + 'K' : v;
const MODES = {
  coach: { xp: 2, name: 'Coach', desc: 'Vera lights up the book move before you act and tells you why.' },
  practice: { xp: 5, name: 'Practice', desc: 'No hints unless you ask. You get a verdict after each move.' },
  pro: { xp: 10, name: 'Pro', desc: 'No assistance at all. Moves are graded when the hand ends. Biggest XP.' }
};
const SKILLS = [
  { id: 'poker', name: 'Poker face', max: 3, desc: r => `Heat builds ${20 * r}% slower. The pit sees a tourist, not a counter.`, icon: '<circle cx="12" cy="12" r="9"/><path d="M8 10h.01M16 10h.01M8 15h8"/>' },
  { id: 'study', name: 'Quick study', max: 3, desc: r => `+${20 * r}% XP from every book move and drill.`, icon: '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M7 9v5c3 2 7 2 10 0V9"/>' },
  { id: 'spot', name: 'Spotter network', max: 5, desc: r => `${r} extra crew${r === 1 ? '' : 's'} working other casinos with their own big player. Earns money every minute, even while you're away (up to 8 hours).`, icon: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M14 15c3 0 6 1.5 6 5"/>' },
  { id: 'pockets', name: 'Deep pockets', max: 3, desc: r => `Vera stakes you ${50 * r}% more whenever you go broke.`, icon: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M16 13h2M7 7V5h10v2"/>' }
];
const NAMES = { H: 'Hit', S: 'Stand', D: 'Double', P: 'Split', R: 'Surrender' };
/* Crew code words for the running count, so a spotter can call it across the room without saying numbers */
const WORDS = ['Even', 'Solo', 'Twins', 'Tricycle', 'Clover', 'High five', 'Six-pack', 'Lucky', 'Octopus', 'Cloud nine', 'Perfect', 'Legs', 'Dozen', 'Baker', 'Valentine', 'Quince', 'Sweet', 'Stand', 'Grown-up', 'Nearly', 'Score', 'Blackjack'];
const codeWord = n => Math.abs(n) > 21 ? (n > 0 ? 'Off the chart' : 'Deep freeze') : n < 0 ? 'Cold ' + WORDS[-n].toLowerCase() : WORDS[n];
const WHY = ['Even: back where the shuffle started', 'Solo: one', 'Twins: two', 'Tricycle: three wheels', 'Clover: four leaves', 'High five', 'Six-pack', 'Lucky seven', 'Octopus: eight arms', 'Cloud nine', 'Perfect ten', 'Legs eleven', 'Dozen: twelve', 'Baker\'s dozen: thirteen', 'Valentine: February 14', 'Quince: fifteen', 'Sweet sixteen', 'Stand: the dealer stands on 17', 'Grown-up: eighteen', 'Nearly twenty', 'Score: twenty', 'Blackjack: twenty-one'];
// rough player edge for these games: about -0.5% off the top, +0.5% for every point of true count
// 4-deck shoe: about 0.4% house edge off the top (S17, double after split), more if the dealer hits soft 17,
// a little less with surrender. Each point of true count moves about 0.5% to the player.
const baseEdge = () => { const s = stop(); return -0.4 - (s.h17 ? 0.2 : 0) + (s.surrender ? 0.08 : 0); };
const edgeAt = t => Math.round((baseEdge() + 0.5 * t) * 10) / 10;
/* Level 1 is Vera's counting school. Each lesson lasts a few hands; the last is an exam with the count hidden. */
const LESSONS = [
  { t: 'The house edge', hands: 2, k: 'Play the glowing move', x: 'Perfect play still leaves the house about 0.4%. That play is called the book.' },
  { t: 'Card values', hands: 2, k: '2–6 +1 · 7–9 0 · 10–A −1', x: 'Small cards gone means tens and Aces are left. That favours you.' },
  { t: 'Running count', hands: 2, k: '+2 Twins · +5 High five · +16 Sweet', x: 'Add every card since the shuffle. The crew says it in code.' },
  { t: 'True count', hands: 2, k: '+6 ÷ 2 decks = +3', x: 'Divide by decks left. Each +1 moves about 0.5% to you.' },
  { t: 'Meet the crew', hands: 1, hot: true, k: 'Wait for a signal, then join', x: 'Maya, Theo and Priya count three tables at the minimum. When one gets hot, they drop the count in a sentence.' },
  { t: 'Bet big, then walk', hands: 3, hot: true, k: '+2: 4 units · +3: 8 · +4: 12 · +5: 16', x: 'Raise as it climbs, drop as it falls. Walk when it cools.' },
  { t: 'The proof', hands: 0, k: '200,000 rounds, same rules', x: 'Watch the math play out.' },
  { t: 'Final exam', hands: 3, k: 'No help', x: 'Count hidden for 3 hands. Then name it exactly.' }
];
/* The crew: three spotters, each counting a simulated 4-deck table at the minimum bet.
   When a table's true count reaches +2 they signal the big player with the running count hidden in small talk. */
const CREW = [{ n: 'Maya', c: '#ff8a73' }, { n: 'Theo', c: '#5fd3ff' }, { n: 'Priya', c: '#ffd36b' }];
const HOT = 2;
const LINES = ['', 'Flying {solo} tonight.', 'My sister just had {twins}.', 'My kid crashed his {tricycle} again.', 'Found a four-leaf {clover} in the lot.', 'Somebody give me a {high five}.', 'I could use a {six-pack} right now.', 'Feeling {lucky} tonight.', 'Had {octopus} at the buffet. Wild.', 'Honestly, I\'m on {cloud nine}.', 'This seat is {perfect}.', 'My {legs} are killing me.', 'That\'s about a {dozen} coffees today.', 'My cousin\'s a {baker}, up at four every day.', 'Still haven\'t got a {valentine} gift.', 'My niece\'s {quince} is next week.', 'Ooh, {sweet}. Drinks are coming.', 'I can\'t {stand} this music.', 'Time to act like a {grown-up}.', '{Nearly} time for dinner.', 'What\'s the {score} on the game?', '{Blackjack} is all I ever get here.'];
const lineFor = n => n > 21 ? 'This place is {off the chart}.' : LINES[n];

const need = L => 50 * L * (L - 1);
const levelOf = xp => { let L = 1; while (xp >= need(L + 1)) L++; return L; };
const VERA = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="var(--acc)"/><path d="M10 44c2-9 8-13 14-13s12 4 14 13" fill="#2a2030"/><circle cx="24" cy="21" r="9" fill="#f1c9a5"/><path d="M14 22c0-9 5-13 10-13s11 3 10 14c-2-5-6-7-10-7s-8 1-10 6z" fill="#d9d4dc"/><rect x="17" y="19" width="6" height="4" rx="2" fill="none" stroke="#2a2030" stroke-width="1.6"/><rect x="25" y="19" width="6" height="4" rx="2" fill="none" stroke="#2a2030" stroke-width="1.6"/></svg>';
const FLAME = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/></svg>';

const KEY = 'hoc.save.v2';
const DEF = {
  bank: 1000, xp: 0, mode: 'coach', stop: 0, streak: 0, best: 0, chip: 25,
  bets: { main: 0, pp: 0, t3: 0 }, last: { main: 25, pp: 0, t3: 0 }, prevBet: 25,
  opts: { showCount: true, countChecks: true, sound: true },
  stats: { dec: 0, ok: 0, hands: 0, won: 0, bigWin: 0, idle: 0, checks: 0 },
  prog: STOPS.map(() => ({ profit: 0, book: 0, checks: 0, done: false, seen: false })),
  skills: { poker: 0, study: 0, spot: 0, pockets: 0 }, spent: 0,
  heat: 0, backed: -1, since: 0, fresh: true, lastSeen: 0, idleAcc: 0, tut: 0, tutHands: 0
};
let S;
let shoe = [], shoeSize = 1, rc = 0, R = null, phase = 'bet', busy = false, banner = '', seen = new Set();
let crew = [], seat = -1; // seat -1 is your own table, 0 to 2 a spotter's table

const stop = () => STOPS[S.stop];
const save = () => { S.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const tc = () => E.trueCount(rc, shoe.length);
const unlocked = i => i === 0 || S.prog[i - 1].done;
const topUnlocked = () => { let i = 0; while (i + 1 < STOPS.length && unlocked(i + 1)) i++; return i; };
const idleRate = () => S.skills.spot * STOPS[topUnlocked()].min * 2; // dollars per minute
const spLeft = () => levelOf(S.xp) - 1 - S.spent;
const tut = () => S.stop === 0 && !S.prog[0].done;
const exam = () => tut() && S.tut === 7;

function newShoe() { shoe = E.newShoe(stop().decks); shoeSize = shoe.length; rc = 0; }
const signalsOn = () => !tut() || S.tut >= 4;
const atCrew = () => seat >= 0;
const cold = () => atCrew() && tc() < 1;
function initCrew() {
  seat = -1;
  crew = CREW.map(p => {
    const t = { ...p, shoe: E.newShoe(stop().decks), rc: 0, last: [], sig: null };
    t.size = t.shoe.length;
    for (let i = Math.floor(Math.random() * 110); i > 0; i--) t.rc += E.hilo(t.shoe.pop().r);
    return t;
  });
}
function tickCrew() {
  let fresh = false;
  crew.forEach((t, i) => {
    if (i === seat || t.sig) return; // a spotter holds the table while a signal is out
    if (t.shoe.length < Math.round(t.size * 0.25)) { t.shoe = E.newShoe(stop().decks); t.size = t.shoe.length; t.rc = 0; }
    const seen = [];
    for (let k = 0; k < 2; k++) seen.push(...E.playRound(t.shoe, stop(), 1).seen);
    seen.forEach(c => { t.rc += E.hilo(c.r); });
    t.last = seen.slice(-4);
    if (signalsOn() && E.trueCount(t.rc, t.shoe.length) >= HOT && !crew.some(x => x.sig)) { t.sig = { rc: t.rc, age: 0 }; fresh = true; }
  });
  renderTeam();
  if (fresh) { Snd.signal(); renderCoach(); renderDock(); }
}
setInterval(() => {
  if (!S || document.hidden || $('#v-table').hidden || !$('#modal').hidden) return;
  tickCrew();
}, 2600);
const sayLine = (t, mark) => lineFor(t.sig.rc).replace(/\{(.+?)\}/, mark ? '<mark>$1</mark>' : '$1');
function join(i) {
  const t = crew[i];
  if (phase !== 'bet' || busy || !t || i === seat) return;
  if (tut() && S.tut < 4) { toast('Vera: count your own table first.'); return; }
  for (const k in S.bets) { S.bank += S.bets[k]; S.bets[k] = 0; }
  if (atCrew()) Object.assign(crew[seat], { shoe, size: shoeSize, rc, sig: null });
  const said = t.sig ? t.sig.rc : null, line = t.sig ? sayLine(t, false) : '';
  seat = i; shoe = t.shoe; shoeSize = t.size; rc = t.rc; t.sig = null; R = null; banner = '';
  S.prevBet = betTarget(); // the big player walks up already betting big: no ramp for the pit to see
  Snd.chip(); save(); render();
  if (said === null) { toast(`You sit at ${t.n}'s table.`); return; }
  openModal(`${t.n}'s signal`, `“${line}”`, 'Decode it. What\'s the running count?', { input: true, cb: v => {
    const ok = v === said, d = E.decksLeft(shoe.length), tt = tc();
    if (ok) { Snd.good(); addXp(Math.round(20 * (1 + 0.2 * S.skills.study)), $('#coach')); }
    else Snd.wrong();
    story(ok ? 'Decoded' : 'Not quite', `${codeWord(said)} = ${sgn(said)}`, `${sgn(said)} ÷ ${d} decks = true ${sgn(tt)}\nYour edge here: about ${edgeAt(tt) > 0 ? '+' : ''}${edgeAt(tt)}%. Bet ${fmt(betTarget())}.`, 'Bet it', () => { if (tut()) rebet(); save(); render(); });
  } });
}
function walk() {
  if (!atCrew() || phase !== 'bet' || busy) return;
  for (const k in S.bets) { S.bank += S.bets[k]; S.bets[k] = 0; }
  const t = crew[seat];
  Object.assign(t, { shoe, size: shoeSize, rc, sig: null });
  seat = -1; newShoe(); R = null; banner = 'Back at your own table. Fresh shoe.';
  S.prevBet = stop().min; S.last = { main: stop().min, pp: 0, t3: 0 };
  if (tut() && !exam()) rebet();
  save(); render();
}
const cutAt = () => Math.round(shoeSize * 0.25);
const callouts = [];
function draw(up = true) { const c = { ...shoe.pop(), up }; if (up) { rc += E.hilo(c.r); callouts.push(c); } Snd.card(); return c; }
function announce() {
  if (!callouts.length) return;
  const show = countVisible(), list = callouts.splice(0);
  if (show) setTimeout(() => callout(list), RM ? 0 : 300); // wait for the deal animation to land
}
function callout(list) {
  while (list.length) {
    const c = list.shift();
    const el = document.querySelector(`[data-cid="${c.id}"]`); if (!el) continue;
    const r = el.getBoundingClientRect(), v = E.hilo(c.r), t = document.createElement('div');
    t.className = 'cval ' + (v > 0 ? 'p' : v < 0 ? 'm' : ''); t.textContent = v > 0 ? '+1' : v < 0 ? '−1' : '0';
    t.style.left = (r.left + r.width * 0.72) + 'px'; t.style.top = (r.top + 4) + 'px';
    fx.appendChild(t); setTimeout(() => t.remove(), 1250);
  }
}
function mkHand(bet) { return { cards: [], bet, done: false, res: '', pay: 0 }; }

/* ---------- sound: synthesised, no files ----------
   Everything runs through one bus (gentle compressor + master volume) so no effect is harsh or loud. */
const Snd = {
  ctx: null, bus: null, nbuf: null,
  init() {
    if (!S || !S.opts.sound) return;
    try {
      if (!this.ctx) {
        const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.15;
        this.bus = c.createGain(); this.bus.gain.value = 0.7; this.bus.connect(comp).connect(c.destination);
        const n = this.nbuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), ch = n.getChannelData(0);
        let last = 0; for (let i = 0; i < ch.length; i++) { last = 0.6 * last + 0.4 * (Math.random() * 2 - 1); ch[i] = last; } // slightly soft (pink-ish) noise
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { this.ctx = null; }
  },
  ok() { return S && S.opts.sound && this.ctx && this.ctx.state === 'running'; },
  tone(f, d, { type = 'sine', v = 0.1, at = 0, to = 0, atk = 0.006 } = {}) {
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(this.bus); o.start(t); o.stop(t + d + 0.03);
  },
  bell(f, at = 0, v = 0.08, d = 0.5) { this.tone(f, d, { v, at }); this.tone(f * 2.01, d * 0.6, { v: v * 0.35, at }); this.tone(f * 3.02, d * 0.3, { v: v * 0.12, at }); },
  hiss(d, v, lo, hi, at = 0, atk = 0.004) {
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nbuf; hp.type = 'highpass'; hp.frequency.value = lo; lp.type = 'lowpass'; lp.frequency.value = hi;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(hp).connect(lp).connect(g).connect(this.bus); s.start(t, Math.random() * 0.3); s.stop(t + d + 0.02);
  },
  // a card sliding off the shoe and landing softly on felt
  card() { const j = 0.9 + Math.random() * 0.2; this.hiss(0.09, 0.05, 900 * j, 5000 * j, 0, 0.03); this.hiss(0.035, 0.07, 1500, 7000, 0.075); this.tone(130 * j, 0.05, { v: 0.05, at: 0.08 }); },
  flip() { this.hiss(0.05, 0.05, 1200, 6000, 0, 0.01); this.tone(180, 0.04, { v: 0.03, at: 0.03 }); },
  // clay chips clacking together
  chip() { const j = 0.95 + Math.random() * 0.1; this.hiss(0.025, 0.12, 2500, 9000); this.tone(3200 * j, 0.06, { type: 'triangle', v: 0.05 }); this.hiss(0.02, 0.07, 2500, 9000, 0.045); this.tone(2700 * j, 0.05, { type: 'triangle', v: 0.03, at: 0.045 }); },
  // correct move: a bell whose pitch climbs with your streak
  good() { const st = Math.min(S.streak, 12), f = 660 * Math.pow(2, st / 12); this.bell(f, 0, 0.08, 0.45); this.bell(f * 1.5, 0.07, 0.06, 0.5); },
  wrong() { this.tone(220, 0.22, { v: 0.08, to: 150 }); this.tone(165, 0.25, { v: 0.05, at: 0.08, to: 120 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.bell(f, i * 0.07, 0.07, 0.5)); },
  bj() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.bell(f, i * 0.06, 0.07, 0.6)); this.hiss(0.6, 0.03, 6000, 12000, 0.3, 0.1); },
  lose() { this.tone(300, 0.28, { v: 0.06, to: 200 }); },
  push() { this.bell(587, 0, 0.05, 0.3); this.bell(587, 0.14, 0.04, 0.3); },
  coins() { for (let i = 0; i < 7; i++) this.bell(1800 + Math.random() * 1600, i * 0.05, 0.03, 0.18); },
  level() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.bell(f, i * 0.08, 0.07, 0.7)); this.hiss(0.9, 0.025, 5000, 12000, 0.35, 0.2); },
  alarm() { [0, 0.3].forEach(t => this.tone(740, 0.22, { type: 'triangle', v: 0.05, at: t, to: 520 })); },
  tick() { this.bell(1568, 0, 0.04, 0.2); },
  signal() { this.bell(988, 0, 0.06, 0.35); this.bell(1319, 0.12, 0.06, 0.5); }
};

/* ---------- effects ---------- */
const fx = $('#fx');
function pop(el, text, cls = '') {
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const p = document.createElement('div');
  p.className = 'pop ' + cls; p.textContent = text;
  p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + r.height / 3) + 'px';
  fx.appendChild(p); setTimeout(() => p.remove(), 1150);
}
function coins(fromEl, n = 8) {
  Snd.coins();
  if (RM || !fromEl) return;
  const a = fromEl.getBoundingClientRect(), b = $('#bank').getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div'); c.className = 'fly';
    const x = a.left + a.width / 2 + (Math.random() - 0.5) * 40, y = a.top + a.height / 2 + (Math.random() - 0.5) * 30;
    c.style.left = x + 'px'; c.style.top = y + 'px'; fx.appendChild(c);
    setTimeout(() => { c.style.transform = `translate(${b.left + b.width / 2 - x}px,${b.top + b.height / 2 - y}px) scale(.6)`; c.style.opacity = '0.2'; }, 30 + i * 45);
    setTimeout(() => c.remove(), 900 + i * 45);
  }
}
function confetti(n = 70) {
  if (RM) return;
  const cols = [stop().acc, '#ffe066', '#ffffff', '#ff6fb5', '#6ee59a'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div'); c.className = 'conf';
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
    c.style.setProperty('--x', (Math.random() - 0.5) * 200 + 'px'); c.style.setProperty('--r', Math.random() * 900 + 'deg');
    c.style.setProperty('--d', 1.6 + Math.random() * 1.6 + 's'); c.style.animationDelay = Math.random() * 0.4 + 's';
    fx.appendChild(c); setTimeout(() => c.remove(), 3800);
  }
}
let shownBank = null;
function tweenBank() {
  const el = $('#bank'), to = S.bank;
  if (shownBank === null || RM) { shownBank = to; el.textContent = short(to); return; }
  if (shownBank === to) return;
  const from = shownBank, t0 = performance.now(), dur = 600;
  shownBank = to;
  const step = now => { if (shownBank !== to) return; const k = Math.min(1, (now - t0) / dur), v = from + (to - from) * (1 - (1 - k) ** 3); el.textContent = short(v); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { el.hidden = true; }, 3000); }

function addXp(n, el) {
  if (!n) return;
  const a = levelOf(S.xp); S.xp += n; const b = levelOf(S.xp);
  if (el) pop(el, `+${n} XP`);
  if (b > a) setTimeout(() => { Snd.level(); confetti(); toast(`Rank ${b}! +${b - a} skill point${b - a > 1 ? 's' : ''} for your crew.`); renderTop(); }, 350);
}
const xpMult = () => (1 + Math.min(2, Math.floor(S.streak / 5) * 0.25)) * (1 + 0.2 * S.skills.study);

/* ---------- cards ---------- */
const SUITN = { '♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs' };
function cardHTML(c, anim = true) {
  let fr = '';
  const k = c.id + (c.up ? 'u' : 'd');
  if (anim && !seen.has(k)) { seen.add(k); fr = ' fresh'; }
  if (!c.up) return `<div class="card back${fr}" role="img" aria-label="Face-down card"></div>`;
  return `<div class="card${E.red(c.s) ? ' red' : ''}${fr}" data-cid="${c.id}" role="img" aria-label="${c.r} of ${SUITN[c.s]}"><span class="ix">${c.r}<b>${c.s}&#xFE0E;</b></span><span class="pip">${c.s}&#xFE0E;</span></div>`;
}
const chipHTML = (v, cls = '') => `<span class="chip ${cls}" style="--c:${CHIP[v][0]};--t:${CHIP[v][1]}"><span>${chipLabel(v)}</span></span>`;
const topChip = amt => { const vs = Object.keys(CHIP).map(Number).filter(v => v <= amt); return vs.length ? vs[vs.length - 1] : 1; };
const totalTxt = cards => { const { t, soft } = E.total(cards); return soft && t < 21 ? `${t - 10} / ${t}` : String(t); };

/* ---------- rendering ---------- */
function theme() {
  const s = stop(), r = document.documentElement.style;
  r.setProperty('--felt', s.felt); r.setProperty('--acc', s.acc); r.setProperty('--accink', s.accink);
}
function renderTop() {
  const L = levelOf(S.xp), lo = need(L), hi = need(L + 1), pct = 100 * (S.xp - lo) / (hi - lo);
  $('#lvl').textContent = L;
  $('#ring').style.setProperty('--p', pct.toFixed(1));
  $('#xptxt').textContent = `Rank ${L} · ${S.xp - lo} / ${hi - lo} XP`;
  $('#xpbar').style.width = pct + '%';
  tweenBank();
  $('#heatbox').hidden = !stop().heat;
  $('#heattxt').textContent = S.heat >= 70 ? 'Heat: the pit is watching' : S.heat >= 40 ? 'Heat: warming up' : 'Heat';
  $('#heatbar').style.width = Math.min(100, S.heat) + '%';
  const st = $('#streak'), m = xpMult();
  st.innerHTML = `${FLAME}${S.streak}${S.streak >= 5 ? ` <small>×${+m.toFixed(2)} XP</small>` : ''}`;
  st.classList.toggle('hot', S.streak >= 5);
  $$('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === S.mode));
  $('#mute').innerHTML = S.opts.sound
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  $('#mute').setAttribute('aria-label', S.opts.sound ? 'Mute sound' : 'Turn sound on');
  $('#spdot').hidden = spLeft() < 1;
}

function opts(h) {
  const two = h.cards.length === 2;
  const pair = two && E.val(h.cards[0].r) === E.val(h.cards[1].r);
  return {
    canDouble: two && !h.splitAces && S.bank >= h.bet,
    canSplit: pair && R.hands.length < 4 && !h.splitAces && S.bank >= h.bet,
    canSurrender: stop().surrender && two && R.hands.length === 1
  };
}
const curHand = () => R && phase === 'play' ? R.hands[R.active] : null;
const advice = () => { const h = curHand(); return h ? E.advise(h.cards, R.dealer[0].r, stop(), opts(h)) : null; };
const countVisible = () => tut() ? !exam() : S.mode === 'coach' && S.opts.showCount;

function goalLines(i) {
  const g = STOPS[i].goal, p = S.prog[i], out = [];
  if (g.lessons) out.push([`Vera's lessons`, Math.min(S.tut, g.lessons), g.lessons, `${Math.min(S.tut, g.lessons)} / ${g.lessons}`]);
  if (g.profit) out.push(['Take ' + fmt(g.profit) + ' from the house', Math.max(0, p.profit), g.profit, fmt(Math.max(0, Math.floor(p.profit))) + ' / ' + fmt(g.profit)]);
  if (g.book) out.push([`Make ${g.book} book moves`, p.book, g.book, `${Math.min(p.book, g.book)} / ${g.book}`]);
  if (g.checks) out.push([`Pass ${g.checks} count checks`, p.checks, g.checks, `${Math.min(p.checks, g.checks)} / ${g.checks}`]);
  return out;
}
const goalHTML = i => goalLines(i).map(([t, v, n, txt]) => `<div class="goal"><div class="row2"><span>${t}</span><b>${txt}</b></div><div class="bar2"><i style="width:${Math.min(100, 100 * v / n)}%"></i></div></div>`).join('');

function renderTable() {
  const c = stop();
  $('#mission').innerHTML = `<b>${c.name}</b><span>${c.decks} decks · ${fmt(c.min)} to ${fmt(c.max)}${c.surrender ? ' · surrender' : ''}</span>${S.prog[S.stop].done ? '<span>Mission complete. Play on, or travel on the route.</span>' : goalHTML(S.stop)}`;
  $('#arc2').textContent = (c.h17 ? 'Dealer must hit soft 17' : 'Dealer must stand on all 17s') + ' · Insurance pays 2 to 1';
  $('#shoem').style.width = (100 * shoe.length / shoeSize) + '%';
  $('#cutm').style.left = (100 * cutAt() / shoeSize) + '%';
  $('#cpill').innerHTML = (atCrew() ? `<span class="pill" style="background:${crew[seat].c};color:#111">${crew[seat].n}'s table</span> ` : '') + (countVisible() ? `<span class="pill">Count ${sgn(rc)} · True ${sgn(tc())}</span>` : '');
  const d = R ? R.dealer : [];
  $('#dealer').innerHTML = d.map(x => cardHTML(x)).join('');
  const dt = $('#dtot');
  if (d.length) { const vis = d.filter(x => x.up); dt.hidden = false; dt.textContent = vis.length < d.length ? `Shows ${vis[0].r === 'A' ? 'A' : E.total(vis).t}` : (E.total(d).t > 21 ? `Bust (${E.total(d).t})` : (E.isBJ(d) ? 'Blackjack' : totalTxt(d))); } else dt.hidden = true;
  $('#banner').textContent = banner;
  const resTag = h => {
    if (!h.res) return '';
    const m = { win: ['win', `Win ${fmt(h.pay - h.bet)}`], bj: ['win', `Blackjack ${fmt(h.pay - h.bet)}`], push: ['push', 'Push'], lose: ['lose', 'Lose'], bust: ['lose', 'Bust'], surr: ['lose', `Surrender, ${fmt(h.bet / 2)} back`] }[h.res];
    return m ? `<span class="tag ${m[0]}">${m[1]}</span>` : '';
  };
  $('#hands').innerHTML = R ? R.hands.map((h, i) => `<div class="hand${phase === 'play' && i === R.active && R.hands.length > 1 ? ' on' : ''}"><div class="cards">${h.cards.map(x => cardHTML(x)).join('')}</div><div class="hmeta"><span class="tot">${E.isBJ(h.cards) && R.hands.length === 1 ? 'Blackjack' : totalTxt(h.cards)}</span>${R.hands.length > 1 || h.dbl ? `<span class="tot">${fmt(h.bet)}</span>` : ''}${resTag(h)}</div></div>`).join('') : '<p class="banner" style="opacity:.85">Pick a chip, tap the Bet circle, then Deal.</p>';
  const amts = phase === 'bet' ? S.bets : { main: R.hands.reduce((a, h) => a + h.bet, 0), pp: R.pp, t3: R.t3 };
  $$('.spot').forEach(b => {
    const k = b.dataset.spot, a = amts[k];
    b.disabled = phase !== 'bet';
    b.querySelector('.amt').innerHTML = a ? chipHTML(topChip(a), 'mini') + fmt(a) : '';
    const r = R && R.side[k] ? R.side[k] : null;
    b.querySelector('.res').textContent = r ? (r.win ? `${r.txt} +${fmt(r.win - R[k])}` : r.txt) : '';
  });
}

function renderDock() {
  const c = stop();
  $('#rack').innerHTML = c.chips.map(v => `<button class="chip" style="--c:${CHIP[v][0]};--t:${CHIP[v][1]}" data-chip="${v}" aria-pressed="${S.chip === v}" aria-label="${fmt(v)} chip"><span>${chipLabel(v)}</span></button>`).join('');
  $('#rack').hidden = phase !== 'bet' || S.backed === S.stop;
  const bar = $('#bar');
  if (phase === 'bet') {
    if (S.backed === S.stop) { bar.innerHTML = `<button class="btn primary" data-a="disguise">Come back in a disguise (${fmt(c.min * 10)})</button><button class="btn" data-tab="route">Leave for the route</button>`; return; }
    const broke = S.bank + S.bets.main < c.min;
    if (mustWalk()) { bar.innerHTML = `<button class="btn primary act" data-a="walk">Walk: the table's cold</button>`; return; }
    if (!broke && mustBet()) { bar.innerHTML = `<button class="btn primary act" data-a="setbet">Bet ${fmt(betTarget())} like Vera says</button>`; return; }
    bar.innerHTML = `<button class="btn" data-a="clear"${S.bets.main + S.bets.pp + S.bets.t3 ? '' : ' disabled'}>Clear</button><button class="btn" data-a="x2">×2 bets</button>${broke ? `<button class="btn primary" data-a="stake">Ask Vera for a stake</button>` : `<button class="btn primary act" data-a="deal"${busy ? ' disabled' : ''}>Deal <kbd>Enter</kbd></button>`}${atCrew() && !tut() ? `<button class="btn${cold() ? ' book' : ''}" data-a="walk">Walk</button>` : ''}`;
  } else if (phase === 'ins') {
    bar.innerHTML = `<button class="btn act${S.mode === 'coach' && tc() >= 3 ? ' book' : ''}" data-a="ins1"${tut() && tc() < 3 ? ' disabled' : ''}>Insure (${fmt(R.hands[0].bet / 2)})</button><button class="btn act${S.mode === 'coach' && tc() < 3 ? ' book' : ''}" data-a="ins0"${tut() && tc() >= 3 ? ' disabled' : ''}>No insurance</button>`;
  } else if (phase === 'play') {
    const o = opts(curHand()), a = S.mode === 'coach' ? advice() : null;
    const lock = tut() && a, b = (m, k, ok = true) => `<button class="btn act${a && a.move === m ? ' book' : ''}" data-m="${m}"${ok && !busy && !(lock && a.move !== m) ? '' : ' disabled'}>${NAMES[m]} <kbd>${k}</kbd></button>`;
    bar.innerHTML = b('H', 'H') + b('S', 'S') + b('D', 'D', o.canDouble) + b('P', 'P', o.canSplit) + (stop().surrender ? b('R', 'R', o.canSurrender) : '');
  } else bar.innerHTML = '<button class="btn act" disabled>Dealer\'s turn…</button>';
}

const unitsFor = t => t >= 5 ? 16 : t === 4 ? 12 : t === 3 ? 8 : t === 2 ? 4 : 1;
const betUnits = () => tut() && S.tut < 4 ? 1 : unitsFor(tc());
const betTarget = () => Math.min(stop().max, betUnits() * stop().min);
const curBet = () => phase === 'bet' ? S.bets.main : R ? R.hands[0].bet / (R.hands[0].dbl ? 2 : 1) : 0;
const mustBet = () => tut() && !exam() && phase === 'bet' && !cold() && S.bets.main !== betTarget();
const mustWalk = () => tut() && !exam() && phase === 'bet' && cold();
function betCall() {
  const t = tc(), u = betUnits(), tg = betTarget(), cur = curBet();
  const why = '';
  if (cold()) return { cls: 'down', txt: '▼ Table\'s cold. Walk.', why };
  if (phase !== 'bet' || !cur) return { cls: '', txt: `Next bet ${fmt(tg)}`, why };
  if (cur < tg) return { cls: 'up', txt: `▲ Raise to ${fmt(tg)}`, why };
  if (cur > tg) return { cls: 'down', txt: `▼ Lower to ${fmt(tg)}`, why };
  return { cls: '', txt: `Hold ${fmt(tg)}`, why };
}
function veraTip() {
  if (phase === 'ins') return 'Insure only at true +3 or more.';
  if (phase === 'play') return S.mode === 'pro' ? 'No help. Play the book.' : 'Play the glowing move.';
  if (S.backed === S.stop) return 'They made us. Disguise, or move on.';
  if (S.heat >= 70) return 'The pit is watching. Flat-bet a while.';
  if (mustWalk()) return 'The count dropped. Walk away.';
  if (tut() && mustBet()) return `Bet ${fmt(betTarget())}.`;
  if (tut() && LESSONS[S.tut].hot && !atCrew()) return 'Watch the crew. Wait for a signal.';
  if (exam()) return 'Count in your head.';
  return 'Deal when ready.';
}

function renderCoach() {
  const cv = countVisible(), t0 = tc(), ed = edgeAt(t0), open = $('#coach').classList.contains('open');
  const more = `<button class="link morebtn" data-a="rail">${open ? 'Close' : 'More'}</button>`;
  let html = '';
  const sg = crew.findIndex(t => t.sig);
  if (sg >= 0 && sg !== seat) { const t = crew[sg]; html += `<div class="card2 signal" style="--sc:${t.c}"><span class="lbl">${t.n} signals</span><q>${sayLine(t, S.mode === 'coach' || tut())}</q><button class="btn primary" data-join="${sg}"${phase === 'bet' && !busy ? '' : ' disabled'}>Join ${t.n}'s table</button></div>`; }
  // 1. the count, the edge and the bet: the one card that always shows
  if (cv) {
    const bc = betCall();
    html += `<div class="card2 prime"><div class="cw"><span class="word">${sgn(rc)} ${codeWord(rc)}</span>${more}</div><div class="chips3"><div><b>${sgn(t0)}</b><span>True count</span></div><div><b class="edge ${ed > 0 ? 'pos' : 'neg'}">${ed > 0 ? `+${ed}%` : ed === 0 ? '0%' : `${-ed}%`}</b><span>${ed > 0 ? 'Your edge' : 'House edge'}</span></div><div><b>${E.decksLeft(shoe.length)}</b><span>Decks left</span></div></div><div class="betcall ${bc.cls}">${bc.txt}</div></div>`;
  } else {
    html += `<div class="card2 prime"><div class="cw"><span class="word quiet">${exam() ? 'Exam: count hidden' : 'Count hidden'}</span>${more}</div><span class="lbl">${veraTip()}</span></div>`;
  }
  // 2. the lesson
  if (tut()) {
    const L = LESSONS[S.tut];
    if (!L.hands) return void ($('#coach').innerHTML = html);
    html += `<div class="card2 lesson"><span class="kick">${exam() ? 'Final exam' : `Lesson ${S.tut + 1}/8`}</span><h3>${L.t}</h3><div class="key">${L.k}</div><span class="lbl">${L.x}</span><div class="bar2"><i style="width:${100 * S.tutHands / L.hands}%"></i></div></div>`;
  }
  // 3. the book move or the last verdict
  if ((phase === 'play' || phase === 'ins') && S.mode === 'coach' && !tut()) {
    const mv = phase === 'ins' ? (t0 >= 3 ? 'Insure' : 'No insurance') : NAMES[advice().move];
    html += `<div class="card2"><span class="lbl">Book move</span><div class="move">${mv}</div></div>`;
  } else if ((phase === 'play' || phase === 'ins') && S.mode === 'practice') {
    html += `<div class="card2">${R.hint ? `<span class="lbl">Book move</span><div class="move">${R.hint}</div>` : '<button class="link" data-a="hint">Show the book move</button>'}</div>`;
  }
  if (R && R.dec.length && (S.mode !== 'pro' || phase === 'bet')) {
    const bad = R.dec.filter(x => !x.ok), last = bad[bad.length - 1];
    html += last
      ? `<div class="card2 miss"><span class="lbl">Missed</span><div><b>${last.you}</b> → book says <b>${last.book}</b></div><span class="lbl">${last.why}</span></div>`
      : `<div class="card2 hit"><b>All book moves</b><span class="lbl">${R.dec.length} of ${R.dec.length}</span></div>`;
  }
  // 4. settings and stats
  const acc = S.stats.dec ? Math.round(100 * S.stats.ok / S.stats.dec) : 0;
  html += `<div class="card2"><div class="trio"><div><b>${acc}%</b><span>Book</span></div><div><b>${S.best}</b><span>Best streak</span></div><div><b>${S.skills.spot ? short(idleRate()) : '—'}</b><span>Crew/min</span></div></div>${tut() ? '' : `${S.mode === 'coach' ? `<label class="tog"><input type="checkbox" id="cshow"${S.opts.showCount ? ' checked' : ''}> Show count</label>` : ''}${cv ? '' : `<label class="tog"><input type="checkbox" id="cchk"${S.opts.countChecks ? ' checked' : ''}> Count checks</label>`}`}</div>`;
  $('#coach').innerHTML = html;
}

function renderTeam() {
  const el = $('#team'); if (!el) return;
  const cv = countVisible(), lock = tut() && S.tut < 4;
  el.innerHTML = `<button class="tm${seat < 0 ? ' here' : ''}" data-a="walk"${seat < 0 || phase !== 'bet' ? ' disabled' : ''}><span class="who">You</span><span class="st">${seat < 0 ? 'Seated' : 'Go back'}</span></button>` + crew.map((t, i) => {
    const tt = E.trueCount(t.rc, t.shoe.length), here = i === seat;
    const st = here ? 'You\'re here' : t.sig ? 'Signal!' : cv ? `True ${sgn(tt)}` : 'Counting';
    return `<button class="tm${t.sig && !here ? ' sig' : ''}${here ? ' here' : ''}" style="--sc:${t.c}" data-join="${i}"${here || lock || phase !== 'bet' ? ' disabled' : ''}><span class="who"><i></i>${t.n}</span><span class="mc">${t.last.map(c => `<b class="${E.red(c.s) ? 'r' : ''}">${c.r}${c.s}</b>`).join('')}</span><span class="st">${st}</span></button>`;
  }).join('');
}
function render() { theme(); renderTop(); renderTeam(); renderTable(); renderDock(); renderCoach(); announce(); }

/* ---------- betting ---------- */
function addBet(k) {
  if (phase !== 'bet' || busy || S.backed === S.stop) return;
  if (tut() && k !== 'main') { toast('Vera: side bets after you graduate. Main bet only.'); return; }
  const c = stop(), v = S.chip, cap = k === 'main' ? c.max : c.side;
  if (S.bank < v) { toast('Not enough chips for that one. Try a smaller chip.'); return; }
  if (S.bets[k] + v > cap) { toast(`The limit on that circle is ${fmt(cap)}.`); return; }
  S.bets[k] += v; S.bank -= v; Snd.chip(); save(); render();
}
function clearBets() { for (const k in S.bets) { S.bank += S.bets[k]; S.bets[k] = 0; } save(); render(); }
function doubleBets() {
  const c = stop(), sum = S.bets.main + S.bets.pp + S.bets.t3;
  if (!sum) return;
  if (S.bank < sum) { toast('Not enough chips to double.'); return; }
  if (S.bets.main * 2 > c.max || S.bets.pp * 2 > c.side || S.bets.t3 * 2 > c.side) { toast('That would go over the table limit.'); return; }
  for (const k in S.bets) S.bets[k] *= 2;
  S.bank -= sum; Snd.chip(); save(); render();
}
function rebet() {
  if (tut() && !exam()) S.last = { main: betTarget(), pp: 0, t3: 0 };
  const c = stop(), l = S.last, sum = l.main + l.pp + l.t3;
  if (S.bets.main + S.bets.pp + S.bets.t3 > 0) return;
  if (l.main < c.min || l.main > c.max || S.backed === S.stop) return;
  if (S.bank >= sum) { S.bets = { ...l }; S.bank -= sum; }
  else if (S.bank >= l.main) { S.bets = { main: l.main, pp: 0, t3: 0 }; S.bank -= l.main; }
}
function addHeat(n, why) {
  const s = stop(); if (!s.heat || n <= 0) return;
  const g = Math.round(n * s.heat * (1 - 0.2 * S.skills.poker));
  if (g <= 0) return;
  S.heat = Math.min(100, S.heat + g);
  if (!$('#heatbox').hidden) pop($('#heatbox'), `+${g} heat`, 'heat');
  if (why && S.heat >= 40) toast(why);
}

/* ---------- the round ---------- */
const checkDue = () => !tut() && !countVisible() && S.opts.countChecks && S.since >= 5 && shoe.length < shoeSize;

async function deal() {
  if (phase !== 'bet' || busy || S.backed === S.stop || !$('#modal').hidden) return;
  const c = stop();
  if (S.bets.main < c.min) { banner = `Place at least ${fmt(c.min)} on the Bet circle.`; render(); return; }
  if (mustWalk()) { banner = 'Vera: the count is gone. Walk.'; Snd.wrong(); render(); return; }
  if (tut() && LESSONS[S.tut].hot && !atCrew() && !exam()) { banner = 'Vera: wait for a signal from the crew.'; render(); return; }
  if (mustBet()) { banner = `Vera: bet ${fmt(betTarget())}, not ${fmt(S.bets.main)}.`; Snd.wrong(); render(); return; }
  if (checkDue()) { askCount(); return; }
  busy = true;
  if (shoe.length < cutAt()) { if (atCrew()) { busy = false; Object.assign(crew[seat], { shoe: E.newShoe(stop().decks), rc: 0 }); seat = -1; newShoe(); banner = 'Shuffle at the hot table. Back to your own seat.'; render(); return; } newShoe(); toast('The cut card came out. Fresh shoe, count back to 0.'); }
  const ratio = S.bets.main / Math.max(c.min, S.prevBet);
  if (ratio >= 2) addHeat(10 * Math.log2(ratio), 'Big bet jump. The pit boss looks over.');
  S.prevBet = S.bets.main;
  R = { dealer: [], hands: [mkHand(S.bets.main)], active: 0, pp: S.bets.pp, t3: S.bets.t3, side: {}, dec: [], ins: 0, pending: 0, start: S.bank + S.bets.main + S.bets.pp + S.bets.t3 };
  S.last = { ...S.bets }; S.bets = { main: 0, pp: 0, t3: 0 };
  phase = 'deal'; banner = '';
  const h = R.hands[0];
  h.cards.push(draw()); render(); await wait(230);
  R.dealer.push(draw()); render(); await wait(230);
  h.cards.push(draw()); render(); await wait(230);
  R.dealer.push(draw(false)); render(); await wait(230);
  sideBets();
  busy = false;
  if (R.dealer[0].r === 'A' && S.bank >= h.bet / 2) { phase = 'ins'; banner = E.isBJ(h.cards) ? 'Blackjack! Even money?' : 'Dealer shows an Ace. Insurance?'; render(); return; }
  await afterIns();
}

function sideBets() {
  const p = R.hands[0].cards, u = R.dealer[0];
  if (R.pp) { const r = E.perfectPairs(p[0], p[1]); R.side.pp = r ? { txt: `${r.name} ${r.pay}:1`, win: R.pp * (r.pay + 1) } : { txt: 'No pair', win: 0 }; S.bank += R.side.pp.win; }
  if (R.t3) { const r = E.twentyOnePlus3(p[0], p[1], u); R.side.t3 = r ? { txt: `${r.name} ${r.pay}:1`, win: R.t3 * (r.pay + 1) } : { txt: 'No hand', win: 0 }; S.bank += R.side.t3.win; }
  for (const k of ['pp', 't3']) if (R.side[k] && R.side[k].win) { const el = $(`.spot[data-spot=${k}]`); pop(el, `+${fmt(R.side[k].win - R[k])}`, 'money'); coins(el, 10); Snd.win(); }
}

function record(ok, you, book, why, el) {
  S.stats.dec++; let gain = 0;
  if (ok) {
    S.stats.ok++; S.streak++; S.best = Math.max(S.best, S.streak); S.prog[S.stop].book++;
    if (!R.hinted) gain = Math.round(MODES[S.mode].xp * xpMult());
    if (S.mode !== 'pro') { Snd.good(); addXp(gain, el); if (S.streak % 5 === 0) { setTimeout(() => pop($('#streak'), `${S.streak} in a row!`, 'money'), 250); Snd.tick(); } }
    else R.pending += gain;
  } else {
    if (S.mode !== 'pro') { Snd.wrong(); pop(el, 'Not the book', 'bad'); }
    S.streak = 0;
  }
  R.hinted = false; R.hint = '';
  R.dec.push({ ok, you, book, why, gain });
}

async function insurance(take, el) {
  if (phase !== 'ins' || busy) return;
  const t = tc(), book = t >= 3;
  if (tut() && take !== book) { toast(`Vera: ${book ? 'take' : 'no'} insurance here.`); return; }
  record(take === book, take ? 'Insure' : 'No insurance', book ? 'Insure' : 'No insurance',
    book ? `The true count was ${sgn(t)}. At +3 or more, insurance is a good bet.` : 'Insurance loses about 7% in the long run unless the true count is +3 or higher.', el);
  if (take) { R.ins = R.hands[0].bet / 2; S.bank -= R.ins; Snd.chip(); }
  phase = 'deal'; await afterIns();
}

async function reveal() { const h = R.dealer[1]; if (!h.up) { h.up = true; rc += E.hilo(h.r); callouts.push(h); Snd.flip(); render(); await wait(320); } }

async function afterIns() {
  busy = true;
  const up = E.val(R.dealer[0].r), h = R.hands[0];
  if (up >= 10) {
    if (E.isBJ(R.dealer)) {
      await reveal();
      if (R.ins) S.bank += R.ins * 3;
      if (E.isBJ(h.cards)) { h.res = 'push'; h.pay = h.bet; S.bank += h.pay; } else h.res = 'lose';
      return finish(R.ins ? 'Dealer blackjack. Insurance pays 2 to 1.' : 'Dealer has blackjack.');
    }
    banner = R.ins ? 'No dealer blackjack. Insurance loses.' : 'Dealer peeks: no blackjack.';
  }
  if (E.isBJ(h.cards)) { h.res = 'bj'; h.pay = h.bet * 2.5; S.bank += h.pay; await reveal(); return finish('Blackjack! Paid 3 to 2.'); }
  busy = false; phase = 'play'; render();
}

async function act(m, el) {
  if (phase !== 'play' || busy) return;
  const h = curHand(), o = opts(h);
  if ((m === 'D' && !o.canDouble) || (m === 'P' && !o.canSplit) || (m === 'R' && !o.canSurrender)) return;
  const a = E.advise(h.cards, R.dealer[0].r, stop(), o);
  if (tut() && a.move !== m) { toast(`Vera: not that one. The book says ${NAMES[a.move]}.`); Snd.wrong(); return; }
  busy = true; banner = '';
  el = el || $(`[data-m=${m}]`);
  record(a.move === m, NAMES[m], NAMES[a.move], a.why, el);
  if (m === 'H') { h.cards.push(draw()); render(); await wait(200); if (E.total(h.cards).t > 21) { h.res = 'bust'; h.done = true; shake(); } }
  else if (m === 'S') h.done = true;
  else if (m === 'D') { S.bank -= h.bet; h.bet *= 2; h.dbl = true; Snd.chip(); h.cards.push(draw()); h.done = true; if (E.total(h.cards).t > 21) { h.res = 'bust'; shake(); } render(); await wait(240); }
  else if (m === 'P') {
    S.bank -= h.bet; Snd.chip();
    const c2 = h.cards.pop(), nh = mkHand(h.bet);
    nh.cards = [c2];
    if (c2.r === 'A') h.splitAces = nh.splitAces = true;
    R.hands.splice(R.active + 1, 0, nh);
    h.cards.push(draw()); render(); await wait(220);
    nh.cards.push(draw()); render(); await wait(220);
    if (h.splitAces) h.done = nh.done = true;
  } else if (m === 'R') { h.res = 'surr'; h.done = true; }
  busy = false;
  await advance();
}
function shake() { Snd.lose(); if (RM) return; const f = $('#felt'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }

async function advance() {
  while (R.active < R.hands.length) {
    const h = R.hands[R.active];
    if (!h.done && E.total(h.cards).t >= 21) h.done = true;
    if (!h.done) break;
    R.active++;
  }
  if (R.active >= R.hands.length) { R.active = R.hands.length - 1; await dealerTurn(); } else render();
}

async function dealerTurn() {
  phase = 'dealer'; busy = true; render();
  await reveal();
  const live = R.hands.some(h => h.res !== 'bust' && h.res !== 'surr');
  if (live) {
    for (;;) {
      const { t, soft } = E.total(R.dealer);
      if (t < 17 || (stop().h17 && t === 17 && soft)) { R.dealer.push(draw()); render(); await wait(420); } else break;
    }
  }
  const d = E.total(R.dealer).t;
  for (const h of R.hands) {
    if (h.res === 'bust') h.pay = 0;
    else if (h.res === 'surr') h.pay = h.bet / 2;
    else { const p = E.total(h.cards).t; if (d > 21 || p > d) { h.res = 'win'; h.pay = h.bet * 2; } else if (p === d) { h.res = 'push'; h.pay = h.bet; } else { h.res = 'lose'; h.pay = 0; } }
    S.bank += h.pay;
  }
  finish(!live ? '' : d > 21 ? 'Dealer busts!' : `Dealer has ${d}.`);
}

function finish(msg) {
  busy = false; phase = 'bet';
  R.net = S.bank - R.start;
  const c = stop(), p = S.prog[S.stop];
  p.profit += R.net; S.stats.hands++; S.since++; S.fresh = false;
  if (R.net > 0) { S.stats.won += R.net; S.stats.bigWin = Math.max(S.stats.bigWin, R.net); }
  const main = $('.spot.main');
  const best = R.hands.some(h => h.res === 'bj') ? 'bj' : R.net > 0 ? 'win' : R.net < 0 ? 'lose' : 'push';
  if (best === 'bj') { Snd.bj(); confetti(30); } else if (best === 'win') Snd.win(); else if (best === 'push') Snd.push(); else if (!R.hands.some(h => h.res === 'bust')) Snd.lose();
  if (R.net > 0) { pop(main, `+${fmt(R.net)}`, 'money'); coins(main, Math.min(14, 4 + Math.round(R.net / c.min))); }
  else if (R.net < 0) pop(main, fmt(R.net), 'bad');
  if (R.pending) { addXp(R.pending, $('#bar')); R.pending = 0; }
  const n = R.dec.length, ok = R.dec.filter(x => x.ok).length, xp = R.dec.reduce((a, x) => a + x.gain, 0);
  banner = [msg, n ? `${ok} of ${n} book move${n > 1 ? 's' : ''}${xp ? `, +${xp} XP` : ''}.` : ''].filter(Boolean).join(' ');
  if (R.net >= 10 * c.min) addHeat(6, 'A big win. The pit takes notice.');
  if (S.heat >= 100) { backedOff(); return; }
  S.heat = Math.max(0, S.heat - 4);
  crew.forEach(t => { if (t.sig && !tut() && ++t.sig.age >= 3) t.sig = null; });
  if (tut()) lessonTick();
  checkMission();
  rebet(); save(); render();
}

function lessonTick() {
  const L = LESSONS[S.tut];
  if (L.hot && !atCrew()) return;
  S.tutHands++;
  if (S.tutHands < L.hands) return;
  if (exam()) { examCheck(); return; }
  S.tut++; S.tutHands = 0; addXp(40, $('#coach'));
  showLesson();
}
function showLesson() {
  const L = LESSONS[S.tut];
  if (!L.hands) { proof(); return; }
  story(exam() ? 'Final exam' : `Lesson ${S.tut + 1} of 8`, L.t, L.k + '\n' + L.x, exam() ? 'I\'m ready' : 'Got it');
  render();
}
function examCheck() {
  openModal('Final exam', 'What\'s the running count?', 'Hi-Lo, since the shuffle.', { input: true, cb: v => {
    if (v === rc) { S.tut = 8; S.tutHands = 0; S.prog[0].checks++; S.stats.checks++; Snd.good(); toast(`Exactly ${sgn(rc)}: ${codeWord(rc)}. Welcome to the team.`); checkMission(); }
    else { S.tutHands = 0; Snd.wrong(); toast(`It was ${sgn(rc)} (${codeWord(rc)}), not ${v === null ? 'skipped' : sgn(v)}. Three more hands, then I ask again.`); }
    rebet(); save(); render();
  } });
}

function backedOff() {
  S.backed = S.stop; S.heat = 0;
  for (const k in S.bets) { S.bank += S.bets[k]; S.bets[k] = 0; }
  Snd.alarm(); save(); render();
  story('Security', 'Backed off', `A man in a grey suit taps your shoulder. "You're welcome to play anything else, but not blackjack." Your chips are safe. Come back in a disguise for ${fmt(stop().min * 10)}, or move on down the route.`, 'Understood');
}

function checkMission() {
  const i = S.stop, p = S.prog[i], g = STOPS[i].goal;
  if (p.done) return;
  if ((!g.profit || p.profit >= g.profit) && (!g.lessons || S.tut >= g.lessons) && (!g.book || p.book >= g.book) && (!g.checks || p.checks >= g.checks)) {
    p.done = true; save();
    const bonus = 150 * (i + 1);
    Snd.level(); confetti(110); addXp(bonus, $('#mission'));
    const nx = STOPS[i + 1];
    story(nx ? 'Mission complete' : 'You beat the house', STOPS[i].name, STOPS[i].outro + ` (+${bonus} XP)`, nx ? `Travel to ${nx.name}` : 'Keep playing', nx ? () => travel(i + 1) : null);
  }
}

/* ---------- the proof: a real simulation, same engine, same rules ---------- */
function proof() {
  openModal('Lesson 7 of 8', 'The proof', 'You alone, flat-betting, against your crew: three spotters at the minimum, and you jumping in at +2 or better.',
    { html: `<div class="proof"><svg id="pchart" viewBox="0 0 320 150" preserveAspectRatio="none"></svg><div class="plegend"><span class="pt"><i></i>Your crew <b id="pteam">$0</b></span><span class="pf"><i></i>Flat bettor <b id="pflat">$0</b></span></div><div class="lbl" id="pinfo">0 rounds</div></div><button type="button" class="btn primary" data-a="proofgo">Run 200,000 rounds</button>`,
      button: 'Take the exam', cb: () => { S.tut = 7; S.tutHands = 0; save(); showLesson(); } });
  $('#mskip').disabled = true;
}
let proofTok = 0;
function runProof() {
  const go = $('[data-a=proofgo]'); if (go) go.disabled = true;
  const tok = ++proofTok, rules = stop(), unit = rules.min, N = 200000, STEP = 4000;
  const mk = () => ({ s: E.newShoe(rules.decks), rc: 0 }), T = [mk(), mk(), mk()];
  let flat = E.newShoe(rules.decks), fNet = 0, tNet = 0, n = 0, act = 0;
  const pf = [0], pt = [0];
  const chunk = () => {
    if (tok !== proofTok || $('#modal').hidden) return;
    for (let k = 0; k < STEP; k++, n++) {
      if (flat.length < 52) flat = E.newShoe(rules.decks);
      fNet += E.playRound(flat, rules, unit).net;
      let best = null;
      for (const x of T) { if (x.s.length < 52) { x.s = E.newShoe(rules.decks); x.rc = 0; } const t = E.trueCount(x.rc, x.s.length); if (t >= HOT && (!best || t > best.t)) best = { x, t }; }
      for (const x of T) { const r = E.playRound(x.s, rules, unit); tNet += r.net; act += unit; r.seen.forEach(c => { x.rc += E.hilo(c.r); }); }
      if (best && best.x.s.length > 20) { const b = unit * unitsFor(best.t), r = E.playRound(best.x.s, rules, b); tNet += r.net; act += b; r.seen.forEach(c => { best.x.rc += E.hilo(c.r); }); }
    }
    pf.push(fNet); pt.push(tNet);
    const lo = Math.min(0, ...pf, ...pt), hi = Math.max(1, ...pf, ...pt), y = v => (140 - 130 * (v - lo) / (hi - lo)).toFixed(1), x = i => (320 * i / (N / STEP)).toFixed(1);
    const line = (a, c) => `<polyline fill="none" stroke="${c}" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${a.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>`;
    $('#pchart').innerHTML = `<line x1="0" x2="320" y1="${y(0)}" y2="${y(0)}" stroke="#ffffff40" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>${line(pf, '#ff6b6b')}${line(pt, 'var(--acc)')}`;
    $('#pteam').textContent = fmt(Math.round(tNet)); $('#pflat').textContent = fmt(Math.round(fNet));
    $('#pinfo').textContent = `${n.toLocaleString('en-US')} rounds · about ${Math.round(n / 100).toLocaleString('en-US')} hours`;
    if (n < N) { Snd.chip(); requestAnimationFrame(chunk); return; }
    const fe = (100 * fNet / (unit * n)).toFixed(2), te = (100 * tNet / act).toFixed(2);
    $('#pinfo').textContent = `Flat bettor: ${fe}% of every dollar bet. Crew: ${te > 0 ? '+' : ''}${te}%. Same cards, same rules. Only the bets changed.`;
    tNet > fNet ? (Snd.level(), confetti(80)) : Snd.push();
    $('#mskip').disabled = false; if (go) go.hidden = true;
  };
  chunk();
}

/* ---------- modal: story, count checks ---------- */
let modalCb = null, modalInput = false;
function openModal(kick, title, text, opt) {
  $('#mkick').textContent = kick; $('#mtitle').textContent = title; $('#mtext').textContent = text;
  $('#mextra').innerHTML = opt.html || ''; $('#mform').classList.toggle('wide', !!opt.html);
  modalInput = !!opt.input; $('#mrow').hidden = !modalInput; $('#mans').value = '';
  $('#mskip').textContent = opt.button || 'Skip'; $('#mskip').disabled = false; $('#mskip').className = modalInput ? 'btn' : 'btn primary';
  modalCb = opt.cb || null; $('#modal').hidden = false;
  (modalInput ? $('#mans') : $('#mskip')).focus();
}
function story(kick, title, text, button, cb) { openModal(kick, title, text, { button, cb: cb ? () => cb() : null }); }
function closeModal(v) { $('#modal').hidden = true; const cb = modalCb; modalCb = null; if (cb) cb(v); }
function askCount() {
  openModal('Count check', 'What\'s the running count?', 'Hi-Lo, since the shuffle.', { input: true, cb: v => {
    S.since = 0;
    if (v === null || v === undefined) { save(); render(); return; }
    const gain = Math.round((S.mode === 'pro' ? 25 : 15) * (1 + 0.2 * S.skills.study));
    if (v === rc) { S.prog[S.stop].checks++; S.stats.checks++; Snd.good(); addXp(gain, $('#bar')); toast(`Spot on: ${sgn(rc)}.`); checkMission(); }
    else { Snd.wrong(); toast(`The running count is ${sgn(rc)}. You said ${sgn(v)}.`); }
    save(); render(); setTimeout(deal, 500);
  } });
}

/* ---------- route ---------- */
function skyline(i) {
  let s = 1234 + i * 977; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const st = STOPS[i]; let x = 0, out = '';
  while (x < 300) {
    const w = 18 + r() * 30, h = 30 + r() * (i === 3 ? 95 : 70);
    out += `<rect x="${x.toFixed(0)}" y="${(150 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="#000" opacity="${(0.45 + r() * 0.35).toFixed(2)}"/>`;
    for (let k = 0; k < 4; k++) if (r() > 0.4) out += `<rect x="${(x + 4 + r() * (w - 10)).toFixed(0)}" y="${(150 - h + 6 + r() * (h - 14)).toFixed(0)}" width="3" height="4" fill="${st.acc}" opacity=".85"/>`;
    x += w + 2;
  }
  const moon = `<circle cx="${(60 + r() * 180).toFixed(0)}" cy="34" r="14" fill="${st.acc}" opacity=".85"/>`;
  const boat = '<rect x="0" y="126" width="300" height="24" fill="#000" opacity=".5"/><path d="M95 126h110l-14 14h-82z" fill="#000"/><rect x="115" y="104" width="70" height="22" fill="#000"/><rect x="128" y="84" width="8" height="20" fill="#000"/><rect x="160" y="84" width="8" height="20" fill="#000"/><circle cx="205" cy="116" r="14" fill="none" stroke="#000" stroke-width="4"/>' + [125, 140, 155, 170].map(x => `<rect x="${x}" y="110" width="5" height="5" fill="${st.acc}"/>`).join('');
  return `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${moon}${i === 1 ? boat : out}</svg>`;
}
function renderRoute() {
  $('#route').innerHTML = STOPS.map((s, i) => {
    const un = unlocked(i), p = S.prog[i], cur = i === S.stop;
    const btn = cur ? '<button class="btn" disabled>You are here</button>' : un ? `<button class="btn primary" data-go="${i}">Travel here</button>` : `<button class="btn" disabled>Clear stop ${i} first</button>`;
    return `<article class="stop${cur ? ' cur' : ''}${un ? '' : ' lock'}" style="--sf:${s.felt};--sa:${s.acc}"><div class="sky">${skyline(i)}<span class="num">Stop ${i + 1}${p.done ? ' · Cleared' : ''}</span></div><div class="bd"><h3>${s.name}</h3><span class="lbl">${s.where} · ${s.decks} decks · ${s.h17 ? 'hits' : 'stands on'} soft 17${s.surrender ? ' · surrender' : ''} · ${fmt(s.min)} minimum</span>${p.done ? '<span>Mission complete.</span>' : goalHTML(i)}${btn}</div></article>`;
  }).join('');
  const rate = idleRate();
  $('#crewincome').innerHTML = `<h3>Crew income</h3><p class="big">${rate ? short(rate) + ' / min' : 'No spotters yet'}</p><p style="margin:0">${rate ? `${S.skills.spot} spotter${S.skills.spot > 1 ? 's' : ''} flat-betting at ${STOPS[topUnlocked()].name} stakes. Earned so far: ${short(S.stats.idle)}.` : 'Spend a skill point on Spotter network in the Crew tab and your team earns while you play, and while you\'re away.'}</p>`;
  const acc = S.stats.dec ? Math.round(100 * S.stats.ok / S.stats.dec) : 0;
  $('#lifetime').innerHTML = `<h3>Career</h3><div class="trio" style="row-gap:14px"><div><b>${S.stats.hands}</b><span>Hands</span></div><div><b>${acc}%</b><span>Book moves</span></div><div><b>${S.best}</b><span>Best streak</span></div><div><b>${short(S.stats.won)}</b><span>Won from the house</span></div><div><b>${short(S.stats.bigWin)}</b><span>Biggest hand</span></div><div><b>${S.stats.checks}</b><span>Count checks</span></div></div>`;
}
function travel(i) {
  if (phase !== 'bet' || busy) { toast('Finish this hand first.'); return; }
  if (!unlocked(i)) return;
  for (const k in S.bets) { S.bank += S.bets[k]; S.bets[k] = 0; }
  S.stop = i; initCrew(); S.chip = STOPS[i].chips[1]; S.heat = 0; S.prevBet = STOPS[i].min; R = null; banner = ''; seen = new Set();
  newShoe(); S.last = { main: STOPS[i].min * 2, pp: 0, t3: 0 }; rebet(); S.since = 0;
  save(); tab('table'); render();
  if (!S.prog[i].seen) { S.prog[i].seen = true; save(); story(`Stop ${i + 1} · ${STOPS[i].where}`, STOPS[i].name, STOPS[i].intro, 'Take a seat'); }
  else toast(`Welcome back to ${STOPS[i].name}.`);
}

/* ---------- crew ---------- */
function renderCrew() {
  const n = spLeft();
  $('#sptxt').textContent = n ? `You have ${n} skill point${n > 1 ? 's' : ''} to spend. You earn one every rank.` : 'You earn a skill point every rank. Book moves, count checks and drills are the fastest way up.';
  $('#skills').innerHTML = SKILLS.map(s => {
    const r = S.skills[s.id], full = r >= s.max;
    return `<div class="skill"><div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s.icon}</svg></div><h3 style="margin:0">${s.name}</h3><div class="pips">${Array.from({ length: s.max }, (_, k) => `<i class="${k < r ? 'on' : ''}"></i>`).join('')}</div><p style="margin:0">${s.desc(full ? r : r + 1)}</p>${full ? '<button class="btn" disabled>Maxed out</button>' : `<button class="btn primary" data-skill="${s.id}"${n ? '' : ' disabled'}>${r ? 'Upgrade' : 'Unlock'} · 1 point</button>`}</div>`;
  }).join('');
}

function renderBook() {
  const UPS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'], c = stop(), o = { canDouble: true, canSplit: false, canSurrender: c.surrender };
  const C = (...rs) => rs.map(r => ({ r, s: '♠' }));
  const chart = rows => `<table class="chart"><thead><tr><th></th>${UPS.map(u => `<th>${u}</th>`).join('')}</tr></thead><tbody>${rows.map(([lab, cards, op]) => `<tr><th>${lab}</th>${UPS.map(u => { const a = E.advise(cards, u, c, op); return `<td class="c-${a.raw}">${a.raw === 'Dh' ? 'D' : a.raw}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  $('#bookrules').textContent = `For ${c.name}: ${c.decks} decks, dealer ${c.h17 ? 'hits' : 'stands on'} soft 17, double after split allowed${c.surrender ? ', late surrender' : ', no surrender'}. Columns are the dealer's up card.`;
  $('#ch-hard').innerHTML = chart([8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map(t => { const a = t >= 12 ? 10 : Math.ceil(t / 2) + (t % 2 ? 0 : 1); return [t === 8 ? '8 or less' : t === 17 ? '17+' : t, C(String(a), String(t - a)), o]; }));
  $('#ch-soft').innerHTML = chart(['2', '3', '4', '5', '6', '7', '8', '9'].map(x => [`A,${x}`, C('A', x), o]));
  $('#ch-pair').innerHTML = chart(['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'].map(x => [`${x},${x}`, C(x, x), { ...o, canSplit: true }]));
}

function tab(t) {
  $$('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  $$('.view').forEach(v => { v.hidden = v.id !== 'v-' + t; });
  document.body.classList.toggle('on-table', t === 'table');
  $('#coach').classList.remove('open');
  if (t === 'book') renderBook();
  if (t === 'route') renderRoute();
  if (t === 'crew') renderCrew();
}

/* ---------- count school ---------- */
$('#hilo').innerHTML = [[['2', '♥'], ['6', '♣'], '+1 for 2 to 6'], [['7', '♠'], ['9', '♦'], '0 for 7, 8, 9'], [['K', '♠'], ['A', '♥'], '−1 for tens and Aces']].map(([a, b, t]) => `<div><div class="cards">${cardHTML({ r: a[0], s: a[1], up: true, id: 'h' + a[0] }, false)}${cardHTML({ r: b[0], s: b[1], up: true, id: 'h' + b[0] }, false)}</div><span>${t}</span></div>`).join('');
let flashTok = 0, flashRc = 0, flashN = 0;
async function runFlash() {
  const tok = ++flashTok, spd = +$('#spd').value, n = +$('#len').value;
  const deck = E.newShoe(1); flashRc = 0; flashN = n;
  $('#fform').hidden = true; $('#fstart').disabled = true;
  for (let i = 0; i < n; i++) {
    if (tok !== flashTok) return;
    const c = { ...deck.pop(), up: true }; flashRc += E.hilo(c.r); Snd.card();
    $('#flash').innerHTML = cardHTML(c); $('#flashinfo').textContent = `Card ${i + 1} of ${n}`;
    await new Promise(r => setTimeout(r, spd));
  }
  $('#flash').innerHTML = cardHTML({ r: '', s: '', up: false, id: 'x' + tok }, false);
  $('#flashinfo').textContent = 'What is the running count?';
  $('#fform').hidden = false; $('#fstart').disabled = false; $('#fans').value = ''; $('#fans').focus();
}
$('#fstart').addEventListener('click', runFlash);
$('#fform').addEventListener('submit', e => {
  e.preventDefault();
  const v = parseInt($('#fans').value, 10); if (Number.isNaN(v)) return;
  const f = { 1200: 0.5, 750: 0.8, 420: 1.2 }[$('#spd').value] || 0.5, gain = Math.round(flashN * f * (1 + 0.2 * S.skills.study));
  if (v === flashRc) { Snd.good(); addXp(gain, $('#fstart')); $('#flashinfo').textContent = `Correct, ${sgn(flashRc)}. +${gain} XP. Again, or faster?`; }
  else { Snd.wrong(); $('#flashinfo').textContent = `Not quite. It was ${sgn(flashRc)}, you said ${sgn(v)}.`; }
  $('#fform').hidden = true; save(); renderTop();
});
let tq = null;
function nextTc() {
  const decks = [0.5, 1, 1.5, 2, 2.5, 3, 3.5][Math.floor(Math.random() * 7)];
  const r2 = Math.round((Math.random() * 2 - 1) * decks * 4) || 3;
  tq = { rc: r2, decks, ans: Math.trunc(r2 / decks) };
  $('#tcq').textContent = `${sgn(r2)} with ${decks} decks left`;
  $('#tcinfo').textContent = 'Divide, then round toward zero.'; $('#tans').value = '';
}
$('#tform').addEventListener('submit', e => {
  e.preventDefault();
  const v = parseInt($('#tans').value, 10); if (Number.isNaN(v) || !tq) return;
  const msg = `${sgn(tq.rc)} ÷ ${tq.decks} = ${(tq.rc / tq.decks).toFixed(2)}`;
  if (v === tq.ans) { const g = Math.round(10 * (1 + 0.2 * S.skills.study)); Snd.good(); addXp(g, $('#tcq')); $('#tcinfo').textContent = `Correct: ${msg}, so ${sgn(tq.ans)}.`; setTimeout(nextTc, 1400); }
  else { Snd.wrong(); $('#tcinfo').textContent = `${msg}, which rounds toward zero to ${sgn(tq.ans)}.`; }
  save(); renderTop();
});
$('#tnext').addEventListener('click', nextTc);

/* ---------- crew income tick ---------- */
setInterval(() => {
  if (!S) return;
  const rate = idleRate(); if (!rate) return;
  S.idleAcc += rate / 60;
  if (S.idleAcc >= 1) { const g = Math.floor(S.idleAcc); S.idleAcc -= g; S.bank += g; S.stats.idle += g; tweenBank(); }
}, 1000);
setInterval(() => { if (S) save(); }, 15000);

/* ---------- events ---------- */
document.addEventListener('click', e => {
  Snd.init();
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.chip) { S.chip = +t.dataset.chip; Snd.chip(); save(); renderDock(); return; }
  if (t.dataset.spot) { addBet(t.dataset.spot); return; }
  if (t.dataset.m) { act(t.dataset.m, t); return; }
  if (t.dataset.mode) {
    if (tut()) { toast('Vera: finish my lessons first. Then you choose.'); return; }
    if (phase !== 'bet' || busy) { toast('Switch modes between hands.'); return; }
    S.mode = t.dataset.mode; S.since = 0; save(); render(); return;
  }
  if (t.dataset.tab) { tab(t.dataset.tab); return; }
  if (t.dataset.go) { travel(+t.dataset.go); return; }
  if (t.dataset.join) { join(+t.dataset.join); return; }
  if (t.dataset.skill) {
    const sk = SKILLS.find(s => s.id === t.dataset.skill);
    if (spLeft() < 1 || S.skills[sk.id] >= sk.max) return;
    S.skills[sk.id]++; S.spent++; Snd.level(); pop(t, `${sk.name} ${S.skills[sk.id]}`); save(); renderCrew(); renderTop(); return;
  }
  if (t.id === 'mute') { S.opts.sound = !S.opts.sound; Snd.init(); save(); renderTop(); return; }
  const a = t.dataset.a;
  if (a === 'setbet') { const tg = betTarget(), add = tg - S.bets.main; if (S.bank < add) { toast('Not enough chips.'); return; } S.bank -= add; S.bets.main = tg; Snd.chip(); save(); render(); return; }
  if (a === 'rail') { $('#coach').classList.toggle('open'); renderCoach(); return; }
  if (a === 'walk') { walk(); return; }
  if (a === 'proofgo') { runProof(); return; }
  if (a === 'deal') deal();
  else if (a === 'clear') clearBets();
  else if (a === 'x2') doubleBets();
  else if (a === 'ins1') insurance(true, t);
  else if (a === 'ins0') insurance(false, t);
  else if (a === 'hint' && R) { const ad = advice(); if (ad) { R.hinted = true; R.hint = NAMES[ad.move]; renderCoach(); } }
  else if (a === 'stake') { const amt = Math.round(Math.max(1000, stop().min * 40) * (1 + 0.5 * S.skills.pockets)); Monetize.stake(amt, got => { S.bank += got; save(); render(); coins($('#bar'), 12); toast(`Vera stakes you ${fmt(got)}. "Don't make me regret it."`); }); }
  else if (a === 'disguise') {
    const fee = stop().min * 10;
    if (S.bank < fee) { toast('Not enough for a disguise. Try another casino.'); return; }
    S.bank -= fee; S.backed = -1; S.heat = 0; S.prevBet = stop().min; rebet(); save(); render(); toast('New wig, new glasses. Keep your bets quieter this time.');
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'cshow') { S.opts.showCount = e.target.checked; save(); render(); }
  if (e.target.id === 'cchk') { S.opts.countChecks = e.target.checked; save(); }
});
$('#mform').addEventListener('submit', e => { e.preventDefault(); if (!modalInput) { closeModal(); return; } const v = parseInt($('#mans').value, 10); if (Number.isNaN(v)) return; closeModal(v); });
$('#mskip').addEventListener('click', () => closeModal(modalInput ? null : undefined));
document.addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea') || !$('#modal').hidden || $('#v-table').hidden || e.metaKey || e.ctrlKey) return;
  Snd.init();
  const k = e.key.toUpperCase();
  if (phase === 'play' && NAMES[k]) { e.preventDefault(); act(k); }
  else if (phase === 'bet' && e.key === 'Enter') { e.preventDefault(); deal(); }
});

/* ---------- boot ---------- */
function start(data) {
  let saved = data && data.bank !== undefined ? data : null;
  if (!saved) { try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} }
  S = Object.assign(structuredClone(DEF), saved || {});
  for (const k of ['opts', 'stats', 'skills']) S[k] = { ...DEF[k], ...(saved && saved[k]) };
  S.prog = DEF.prog.map((p, i) => ({ ...p, ...(saved && saved.prog && saved.prog[i]) }));
  if (!unlocked(S.stop)) S.stop = 0;
  if (tut()) S.mode = 'coach';
  window.claude?.hot?.snapshot?.(() => S);
  Monetize.showSlots();
  if (S.lastSeen && idleRate()) {
    const mins = Math.min(480, (Date.now() - S.lastSeen) / 60000), g = Math.floor(mins * idleRate());
    if (g > 0) { S.bank += g; S.stats.idle += g; setTimeout(() => toast(`Your crew earned ${fmt(g)} while you were away.`), 600); }
  }
  initCrew(); newShoe(); nextTc(); tab('table');
  if (S.fresh && !S.bets.main) { S.bets.main = 10; S.bank -= 10; S.prevBet = 10; S.chip = 10; }
  render();
  if (S.fresh && !S.prog[0].seen) { S.prog[0].seen = true; story('Stop 1 · ' + STOPS[0].where, STOPS[0].name, STOPS[0].intro, 'Start lesson 1', () => setTimeout(showLesson, 200)); }
  else if (tut() && !LESSONS[S.tut].hands) setTimeout(proof, 400);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
