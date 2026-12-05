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
  { name: 'The Basement Game', where: 'Vera\'s card room', decks: 6, h17: false, surrender: false, min: 5, max: 500, side: 100, felt: '#0f6b43', acc: '#b8f25c', accink: '#10200a', chips: [1, 5, 25, 100, 500], heat: 0, goal: { lessons: 8 },
    intro: 'Vera Kane counted her way out of a dozen casinos before they hung her photo in the back office. Now she runs a quiet basement game for students who are good with numbers. "Blackjack is the one casino game you can beat with math," she says. "At my table you do exactly what I say. Eight lessons, then a final exam. Pass it and I\'ll take you on the road."',
    outro: 'Vera slides a train ticket across the felt. "You count like a machine. Good. From now on my help is optional, so lean on it less every day. The riverboat is next, and their dealers hit soft 17. Read the book again before we board."' },
  { name: 'Riverboat Royale', where: 'Mississippi River', decks: 6, h17: true, surrender: false, min: 10, max: 1000, side: 200, felt: '#7a1530', acc: '#ff8a73', accink: '#2a0a05', chips: [5, 25, 100, 500, 1000], heat: 0.6, goal: { profit: 400, book: 30 },
    intro: 'Paddlewheels, brass rails and a dealer who hits soft 17. That rule shifts a handful of plays, and the coach knows them all. The pit here is sleepy, but they do watch: jump your bet too fast and the heat meter climbs. Take $400 and stay cool.',
    outro: '"Now the real lesson," Vera says, tapping the shoe. "Out west they deal eight decks. From here on you count every card, and you bet with the count."' },
  { name: 'Desert Mirage', where: 'Reno, Nevada', decks: 8, h17: false, surrender: true, min: 25, max: 2500, side: 500, felt: '#16508f', acc: '#5fd3ff', accink: '#04202c', chips: [5, 25, 100, 500, 1000], heat: 1, goal: { profit: 1000, checks: 2 },
    intro: 'Eight decks and late surrender. This is where counting starts to pay. Hide the count, keep it in your head, and pass the count checks. When the true count climbs, raise your bet a step at a time. Raise too fast and security will notice.',
    outro: 'Two more counters join the crew. "Spotters," Vera explains. "They sit at cold tables, flat-betting, and wave you in when a shoe gets hot." Next stop: the Strip.' },
  { name: 'Neon Strip', where: 'Las Vegas', decks: 6, h17: true, surrender: true, min: 100, max: 10000, side: 1000, felt: '#0b5e66', acc: '#ff6fb5', accink: '#2a0618', chips: [25, 100, 500, 1000, 5000], heat: 1.3, goal: { profit: 4000, checks: 3 },
    intro: '$100 minimums, cameras over every felt, and a surveillance room that has seen every trick. Dealers hit soft 17 and surrender is allowed: every rule at once. Take $4,000 off the Strip without getting backed off.',
    outro: 'An envelope arrives at the hotel: an invitation to a private salon on the Riviera. "They know who we are," Vera says. "They want to beat us anyway. Let\'s go."' },
  { name: 'Monte Royale Salon', where: 'The Riviera', decks: 8, h17: false, surrender: true, min: 500, max: 50000, side: 2500, felt: '#3d2a63', acc: '#ffd36b', accink: '#2a1d02', chips: [100, 500, 1000, 5000, 25000], heat: 1.6, goal: { profit: 20000, checks: 3 },
    intro: 'The final table. $500 minimum, eight decks, and a pit boss who has read every book on counting. Take $20,000 from the house and the crew retires as legends.',
    outro: 'Book Jack beat the house. Vera raises a glass: "Same time next year?" Every casino stays open to you. Keep climbing ranks, keep your streak alive, and keep the crew earning.' }
];
const CHIP = { 1: ['#f2ede2', '#1b2a4a'], 5: ['#c8102e', '#fff'], 25: ['#1f8a4c', '#fff'], 100: ['#1b1b1d', '#fff'], 500: ['#6b3fa0', '#fff'], 1000: ['#e2b320', '#2a1b08'], 5000: ['#e0661b', '#fff'], 25000: ['#9fd6e8', '#0d2a33'] };
const chipLabel = v => v >= 1000 ? v / 1000 + 'K' : v;
const MODES = {
  coach: { xp: 2, name: 'Coach', desc: 'Vera lights up the book move before you act and tells you why.' },
  practice: { xp: 5, name: 'Practice', desc: 'No hints unless you ask. You get a verdict after each move.' },
  pro: { xp: 10, name: 'Pro', desc: 'No assistance at all. Moves are graded when the hand ends. Biggest XP.' }
};
const SKILLS = [
  { id: 'poker', name: 'Poker face', max: 3, desc: r => `Heat builds ${20 * r}% slower. The pit sees a tourist, not a counter.`, icon: '<circle cx="12" cy="12" r="9"/><path d="M8 10h.01M16 10h.01M8 15h8"/>' },
  { id: 'study', name: 'Quick study', max: 3, desc: r => `+${20 * r}% XP from every book move and drill.`, icon: '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M7 9v5c3 2 7 2 10 0V9"/>' },
  { id: 'spot', name: 'Spotter network', max: 5, desc: r => `${r} spotter${r === 1 ? '' : 's'} flat-betting other tables. Earns money every minute, even while you're away (up to 8 hours).`, icon: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M14 15c3 0 6 1.5 6 5"/>' },
  { id: 'pockets', name: 'Deep pockets', max: 3, desc: r => `Vera stakes you ${50 * r}% more whenever you go broke.`, icon: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M16 13h2M7 7V5h10v2"/>' }
];
const NAMES = { H: 'Hit', S: 'Stand', D: 'Double', P: 'Split', R: 'Surrender' };
/* Crew code words for the running count, so a spotter can call it across the room without saying numbers */
const WORDS = ['Even', 'Solo', 'Twins', 'Tricycle', 'Clover', 'High five', 'Six-pack', 'Lucky', 'Octopus', 'Cloud nine', 'Perfect', 'Legs', 'Dozen', 'Baker', 'Valentine', 'Quince', 'Sweet', 'Stand', 'Grown-up', 'Nearly', 'Score', 'Blackjack'];
const codeWord = n => Math.abs(n) > 21 ? (n > 0 ? 'Off the chart' : 'Deep freeze') : n < 0 ? 'Cold ' + WORDS[-n].toLowerCase() : WORDS[n];
const WHY = ['Even: back where the shuffle started', 'Solo: one', 'Twins: two', 'Tricycle: three wheels', 'Clover: four leaves', 'High five', 'Six-pack', 'Lucky seven', 'Octopus: eight arms', 'Cloud nine', 'Perfect ten', 'Legs eleven', 'Dozen: twelve', 'Baker\'s dozen: thirteen', 'Valentine: February 14', 'Quince: fifteen', 'Sweet sixteen', 'Stand: the dealer stands on 17', 'Grown-up: eighteen', 'Nearly twenty', 'Score: twenty', 'Blackjack: twenty-one'];
// rough player edge for these games: about -0.5% off the top, +0.5% for every point of true count
const edgeAt = t => Math.round((-0.5 + 0.5 * t) * 10) / 10;
/* Level 1 is Vera's counting school. Each lesson lasts a few hands; the last is an exam with the count hidden. */
const LESSONS = [
  { t: 'The house edge', hands: 2, x: 'Every casino game is built so the house wins over time. In blackjack the edge is small, about half a percent, but only if you play every hand perfectly. That perfect play is called basic strategy, or "the book". I\'ll light up the right move. At my table it\'s the only move you\'re allowed to make.' },
  { t: 'Why blackjack can be beaten', hands: 2, x: 'Roulette forgets every spin. Blackjack remembers: dealt cards don\'t come back until the shuffle. When lots of small cards are gone, the shoe is rich in tens and Aces. That helps you: more blackjacks paid 3 to 2, more dealer busts, better doubles. Counting tells you when that\'s happening.' },
  { t: 'Every card has a value', hands: 2, x: 'We use Hi-Lo. Cards 2 to 6 are +1, because small cards leaving is good for you. 7, 8 and 9 are 0. Tens, faces and Aces are −1. Watch the tags that pop above each card as it lands, and say each value in your head.' },
  { t: 'The running count and code words', hands: 3, x: 'Add the values from the shuffle onward: that\'s the running count. My crew calls it with code words so nobody hears numbers. +2 is Twins, +5 High five, +9 Cloud nine, +16 Sweet, as in sweet sixteen. Below zero we say Cold: −2 is Cold twins. The panel shows the word every time it changes. Learn them, the crew uses them on the road.' },
  { t: 'The true count', hands: 2, x: 'A +6 means a lot more with 1 deck left than with 6. Divide the running count by the decks left in the shoe (the shoe meter shows how much is gone) and round toward zero. That\'s the true count, and it\'s the number you bet on.' },
  { t: 'Bet with the count', hands: 3, x: 'Here\'s the money. True count +1 or less: bet 1 unit, the table minimum. +2: 2 units. +3: 4 units. +4 and up: 8 units. When the count falls, drop straight back down. I\'ll call the exact bet before every hand, and I won\'t deal until you bet it.' },
  { t: 'Why the math wins', hands: 3, x: 'Each point of true count moves about half a percent to your side. At +1 the game is roughly even. At +3 you have about a 1% edge, at +5 about 2%. You bet small when the house has the edge and big when you do, so over thousands of hands the big bets win more than the small ones lose. Not luck. Arithmetic.' },
  { t: 'Final exam', hands: 3, x: 'I\'m hiding the count. Keep it in your head for three hands and bet by the true count on your own. Then I\'ll ask for the running count. Get it exactly right and you\'re on the team.' }
];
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
  tick() { this.bell(1568, 0, 0.04, 0.2); }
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
  $('#cpill').innerHTML = countVisible() ? `<span class="pill">Count ${sgn(rc)} · True ${sgn(tc())}</span>` : '';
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
    if (!broke && mustBet()) { bar.innerHTML = `<button class="btn primary act" data-a="setbet">Bet ${fmt(betTarget())} like Vera says</button>`; return; }
    bar.innerHTML = `<button class="btn" data-a="clear"${S.bets.main + S.bets.pp + S.bets.t3 ? '' : ' disabled'}>Clear</button><button class="btn" data-a="x2">×2 bets</button>${broke ? `<button class="btn primary" data-a="stake">Ask Vera for a stake</button>` : `<button class="btn primary act" data-a="deal"${busy ? ' disabled' : ''}>Deal <kbd>Enter</kbd></button>`}`;
  } else if (phase === 'ins') {
    bar.innerHTML = `<button class="btn act${S.mode === 'coach' && tc() >= 3 ? ' book' : ''}" data-a="ins1"${tut() && tc() < 3 ? ' disabled' : ''}>Insure (${fmt(R.hands[0].bet / 2)})</button><button class="btn act${S.mode === 'coach' && tc() < 3 ? ' book' : ''}" data-a="ins0"${tut() && tc() >= 3 ? ' disabled' : ''}>No insurance</button>`;
  } else if (phase === 'play') {
    const o = opts(curHand()), a = S.mode === 'coach' ? advice() : null;
    const lock = tut() && a, b = (m, k, ok = true) => `<button class="btn act${a && a.move === m ? ' book' : ''}" data-m="${m}"${ok && !busy && !(lock && a.move !== m) ? '' : ' disabled'}>${NAMES[m]} <kbd>${k}</kbd></button>`;
    bar.innerHTML = b('H', 'H') + b('S', 'S') + b('D', 'D', o.canDouble) + b('P', 'P', o.canSplit) + (stop().surrender ? b('R', 'R', o.canSurrender) : '');
  } else bar.innerHTML = '<button class="btn act" disabled>Dealer\'s turn…</button>';
}

const unitsFor = t => t >= 4 ? 8 : t === 3 ? 4 : t === 2 ? 2 : 1;
const betUnits = () => tut() && S.tut < 5 ? 1 : unitsFor(tc());
const betTarget = () => Math.min(stop().max, betUnits() * stop().min);
const curBet = () => phase === 'bet' ? S.bets.main : R ? R.hands[0].bet / (R.hands[0].dbl ? 2 : 1) : 0;
const mustBet = () => tut() && !exam() && phase === 'bet' && S.bets.main !== betTarget();
function betCall() {
  const t = tc(), u = betUnits(), tg = betTarget(), cur = curBet();
  const why = tut() && S.tut < 5 ? 'Flat-bet the minimum while you learn.' : `True count ${sgn(t)} means ${u} unit${u > 1 ? 's' : ''}.`;
  if (phase !== 'bet' || !cur) return { cls: '', txt: `Next bet: ${fmt(tg)}`, why };
  if (cur < tg) return { cls: 'up', txt: `Raise your bet to ${fmt(tg)}`, why };
  if (cur > tg) return { cls: 'down', txt: `Lower your bet to ${fmt(tg)}`, why };
  return { cls: '', txt: `Hold at ${fmt(tg)}`, why };
}
function veraTip() {
  const s = stop();
  if (tut()) {
    if (phase === 'bet' && mustBet()) return `Bet ${fmt(betTarget())}. ${S.tut >= 5 ? 'That\'s what the true count says.' : 'Flat bets while you learn.'}`;
    if (phase === 'play') return 'Press the glowing move. Watch the card values as they land.';
    if (phase === 'ins') return 'Insurance only makes sense at a true count of +3 or more.';
    if (exam()) return 'Count silently. Bet by the true count. I\'ll ask soon.';
    return `Running count ${sgn(rc)}, code word ${codeWord(rc)}. Deal when you\'re ready.`;
  }
  if (phase === 'ins') return 'Insurance is a bet that I\'ve got blackjack under this Ace. Off the count, it\'s a sucker bet.';
  if (phase === 'play') return S.mode === 'pro' ? 'You\'re on your own. Play it by the book.' : 'Think about what I\'m likely to have under there. Assume it\'s a ten.';
  if (S.backed === S.stop) return 'They made us. Pay for a disguise, or move on down the route.';
  if (S.heat >= 70) return 'The pit boss just picked up a phone. Flat-bet a few hands, or walk before they walk you.';
  if (S.stop >= 2 && tc() >= 2) return `This shoe is rich in tens. Bet ${unitsFor(tc())} units, but climb a step at a time.`;
  if (S.stop >= 2 && tc() <= -1) return 'The count is negative. Bet the minimum and wait for the shoe to turn.';
  if (S.stop === 0) return 'Every decision has one right answer. Learn the chart in "The book" and the money follows.';
  return s.h17 ? 'Dealer hits soft 17 here. A few doubles against a 2 and an Ace change. Watch for them.' : 'Bet small when the count is low, big when it\'s high. That\'s the whole trick.';
}

function renderCoach() {
  const m = MODES[S.mode];
  let html = '';
  const cv = countVisible(), bc = cv ? betCall() : null, t0 = tc(), ed = edgeAt(t0);
  const more = `<button class="link morebtn" data-a="rail" style="min-height:0;padding:0">${$('#coach').classList.contains('open') ? 'Close' : 'More'}</button>`;
  html += `<div class="card2 prime"><div class="vera">${VERA}<div><b>Vera</b><br>${veraTip()}</div></div>${cv ? `<div class="cw"><span class="word">${sgn(rc)} · ${codeWord(rc)}</span><span>True ${sgn(t0)} · <span class="edge ${ed > 0 ? 'pos' : 'neg'}">${ed > 0 ? `Your edge +${ed}%` : ed === 0 ? 'Dead even' : `House edge ${-ed}%`}</span></span>${more}</div>` : `<div class="cw">${more}</div>`}${cv ? `<div class="betcall ${bc.cls}">${bc.txt} <span class="lbl" style="font-weight:600">${bc.why}</span></div>` : ''}</div>`;
  if (tut()) { const L = LESSONS[S.tut]; html += `<div class="card2 lesson"><span class="kick">${exam() ? 'Final exam' : `Lesson ${S.tut + 1} of 8`}</span><h3 style="margin:0">${L.t}</h3><p style="margin:0">${L.x}</p><div class="bar2"><i style="width:${100 * S.tutHands / L.hands}%"></i></div><span class="lbl">Hand ${Math.min(S.tutHands + 1, L.hands)} of ${L.hands}</span></div>`; }
  if (phase === 'play' || phase === 'ins') {
    if (S.mode === 'coach') {
      if (phase === 'ins') { const t = tc(); html += `<div class="card2"><span class="lbl">Book move</span><div class="move">${t >= 3 ? 'Insure' : 'No insurance'}</div><p style="margin:0">${t >= 3 ? `True count ${sgn(t)}: enough tens left that insurance pays for itself.` : 'Without a true count of +3 or more, insurance loses about 7% of what you put on it.'}</p></div>`; }
      else { const a = advice(); html += `<div class="card2"><span class="lbl">Book move</span><div class="move">${NAMES[a.move]}</div><p style="margin:0">${a.why}</p></div>`; }
    } else if (S.mode === 'practice') {
      html += `<div class="card2"><span class="lbl">Your call</span>${R.hint ? `<div class="move">${R.hint}</div><p class="lbl" style="margin:0">Hinted moves earn no XP.</p>` : '<button class="link" data-a="hint">Show me the book move</button>'}</div>`;
    }
  }
  if (R && R.dec.length && (S.mode !== 'pro' || phase === 'bet')) {
    const list = S.mode === 'pro' ? R.dec : R.dec.slice(-2);
    html += `<div class="card2"><span class="lbl">${phase === 'bet' ? 'Last hand' : 'Your moves'}</span><div class="fb">${list.map(x => `<span class="ic ${x.ok ? 'ok' : 'no'}">${x.ok ? '✓' : '✗'}</span><span>${x.ok ? `${x.you}${x.gain ? `, +${x.gain} XP` : ''}` : `You chose ${x.you}. The book says <b>${x.book}</b>. ${x.why}`}</span>`).join('')}</div>${phase === 'bet' && R.net !== undefined ? `<span class="lbl">Hand result ${R.net >= 0 ? '+' : '−'}${fmt(Math.abs(R.net))}</span>` : ''}</div>`;
  }
  if (cv) {
    html += `<div class="card2"><span class="lbl">Hi-Lo count</span><div class="trio"><div><b>${sgn(rc)}</b><span>Running</span></div><div><b>${E.decksLeft(shoe.length)}</b><span>Decks left</span></div><div><b>${sgn(t0)}</b><span>True</span></div></div><span>Code word: <b>${codeWord(rc)}</b>. ${WHY[Math.min(21, Math.abs(rc))] ? (rc < 0 ? 'Cold means below zero. ' : '') + WHY[Math.min(21, Math.abs(rc))] + '.' : ''}</span><span class="lbl">Each point of true count is worth about half a percent. Bet ramp: +1 or less 1 unit, +2 two, +3 four, +4 and up eight.</span>${tut() ? '' : '<label class="tog"><input type="checkbox" id="cshow" checked> Show the count</label>'}</div>`;
  } else {
    html += `<div class="card2"><span class="lbl">Hi-Lo count</span><p style="margin:0">${exam() ? 'Hidden for the exam. Keep it in your head and bet by it.' : 'Hidden. Keep it in your head.'}</p>${S.mode === 'coach' && !tut() ? '<label class="tog"><input type="checkbox" id="cshow"> Show the count</label>' : ''}${tut() ? '' : `<label class="tog"><input type="checkbox" id="cchk"${S.opts.countChecks ? ' checked' : ''}> Count check every 5 hands</label>`}</div>`;
  }
  const acc = S.stats.dec ? Math.round(100 * S.stats.ok / S.stats.dec) : 0;
  html += `<div class="card2"><div class="trio"><div><b>${acc}%</b><span>Book moves</span></div><div><b>${S.best}</b><span>Best streak</span></div><div><b>${S.skills.spot ? short(idleRate()) : '—'}</b><span>Crew / min</span></div></div><span class="lbl">${m.name}: ${m.desc}</span></div>`;
  $('#coach').innerHTML = html;
}

function render() { theme(); renderTop(); renderTable(); renderDock(); renderCoach(); announce(); }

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
  if (mustBet()) { banner = `Vera: bet ${fmt(betTarget())}, not ${fmt(S.bets.main)}.`; Snd.wrong(); render(); return; }
  if (checkDue()) { askCount(); return; }
  busy = true;
  if (shoe.length < cutAt()) { newShoe(); toast('The cut card came out. Fresh shoe, count back to 0.'); }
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
  if (tut()) lessonTick();
  checkMission();
  rebet(); save(); render();
}

function lessonTick() {
  S.tutHands++;
  const L = LESSONS[S.tut];
  if (S.tutHands < L.hands) return;
  if (exam()) { examCheck(); return; }
  S.tut++; S.tutHands = 0; addXp(40, $('#coach'));
  showLesson();
}
function showLesson() {
  const L = LESSONS[S.tut];
  story(exam() ? 'Final exam' : `Lesson ${S.tut + 1} of 8`, L.t, L.x, exam() ? 'I\'m ready' : 'Got it');
  render();
}
function examCheck() {
  openModal('Final exam', 'What\'s the running count?', 'Three hands, no help. Hi-Lo since the last shuffle.', { input: true, cb: v => {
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

/* ---------- modal: story, count checks ---------- */
let modalCb = null, modalInput = false;
function openModal(kick, title, text, opt) {
  $('#mkick').textContent = kick; $('#mtitle').textContent = title; $('#mtext').textContent = text;
  modalInput = !!opt.input; $('#mrow').hidden = !modalInput; $('#mans').value = '';
  $('#mskip').textContent = opt.button || 'Skip'; $('#mskip').className = modalInput ? 'btn' : 'btn primary';
  modalCb = opt.cb || null; $('#modal').hidden = false;
  (modalInput ? $('#mans') : $('#mskip')).focus();
}
function story(kick, title, text, button, cb) { openModal(kick, title, text, { button, cb: cb ? () => cb() : null }); }
function closeModal(v) { $('#modal').hidden = true; const cb = modalCb; modalCb = null; if (cb) cb(v); }
function askCount() {
  openModal('Count check', 'What\'s the running count?', 'Vera leans in before the next deal. Hi-Lo, since the last shuffle.', { input: true, cb: v => {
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
  S.stop = i; S.chip = STOPS[i].chips[1]; S.heat = 0; S.prevBet = STOPS[i].min; R = null; banner = ''; seen = new Set();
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
  const decks = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5][Math.floor(Math.random() * 10)];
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
  if (t.dataset.skill) {
    const sk = SKILLS.find(s => s.id === t.dataset.skill);
    if (spLeft() < 1 || S.skills[sk.id] >= sk.max) return;
    S.skills[sk.id]++; S.spent++; Snd.level(); pop(t, `${sk.name} ${S.skills[sk.id]}`); save(); renderCrew(); renderTop(); return;
  }
  if (t.id === 'mute') { S.opts.sound = !S.opts.sound; Snd.init(); save(); renderTop(); return; }
  const a = t.dataset.a;
  if (a === 'setbet') { const tg = betTarget(), add = tg - S.bets.main; if (S.bank < add) { toast('Not enough chips.'); return; } S.bank -= add; S.bets.main = tg; Snd.chip(); save(); render(); return; }
  if (a === 'rail') { $('#coach').classList.toggle('open'); renderCoach(); return; }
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
  newShoe(); nextTc(); tab('table');
  if (S.fresh && !S.bets.main) { S.bets.main = 5; S.bank -= 5; S.prevBet = 5; S.chip = 5; }
  render();
  if (S.fresh && !S.prog[0].seen) { S.prog[0].seen = true; story('Stop 1 · ' + STOPS[0].where, STOPS[0].name, STOPS[0].intro, 'Start lesson 1', () => setTimeout(showLesson, 200)); }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
