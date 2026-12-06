'use strict';
/* Book Jack: the game. Engine (rules, strategy, odds) lives in engine.js. */
const E = window.HOC;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pace = () => 4 / ((S && S.opts.speed) || 1); // 4x is the old pace; 1x is four times slower, like a real dealer
const wait = ms => new Promise(r => setTimeout(r, RM ? Math.min(ms, 80) : ms * pace()));
const fmt = n => { n = Math.round(n * 100) / 100; return (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
const short = n => Math.abs(n) >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : Math.abs(n) >= 1e5 ? '$' + Math.round(n / 1e3) + 'K' : fmt(Math.floor(n));
const sgn = n => (n > 0 ? '+' : '') + n;
const pick = a => a[Math.floor(Math.random() * a.length)];
const pct = x => (Math.round(x * 1000) / 10).toFixed(1) + '%';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* Monetization hooks. Nothing here takes real money.
   adsEnabled: show [data-ad-slot] placeholders once an ad network is wired in.
   premium: a future membership (no ads, bigger stakes, extra felts).
   stake: later this can play a rewarded ad before Don Severo re-stakes a broke player. */
const Monetize = {
  adsEnabled: false,
  premium: false,
  stake(amount, done) { done(this.premium ? amount * 2 : amount); },
  showSlots() { $$('[data-ad-slot]').forEach(el => { el.hidden = !this.adsEnabled || this.premium; }); }
};

/* ---------- faces ----------
   Every character is drawn from a few traits: skin, hair style and colour, build, clothes, extras. */
const SKIN = ['#f7d9c4', '#efc29c', '#d69c6c', '#ad744c', '#7f5036', '#5a3624'];
function face(l) {
  const sk = SKIN[l.skin || 0], hc = l.hc || '#2a1a12', sh = l.shirt || '#334', b = l.build || 1;
  const w = 20 * b, hx = 11 * (b > 1.25 ? 1.12 : b < 0.92 ? 0.94 : 1), dark = 'color-mix(in oklab,' + sk + ',#000 18%)';
  let back = '', front = '', extra = '';
  const cap = `<path d="M${32 - hx - 1} 28C${32 - hx - 1} 12 ${32 + hx + 1} 12 ${32 + hx + 1} 28C${32 + hx - 3} 20 ${32 - hx + 3} 20 ${32 - hx - 1} 28Z" fill="${hc}"/>`;
  switch (l.hair) {
    case 'long': back = `<path d="M${32 - hx - 3} 26C${32 - hx - 4} 10 ${32 + hx + 4} 10 ${32 + hx + 3} 26L${32 + hx + 4} 50L${32 - hx - 4} 50Z" fill="${hc}"/>`; front = cap; break;
    case 'bob': back = `<path d="M${32 - hx - 3} 26C${32 - hx - 4} 10 ${32 + hx + 4} 10 ${32 + hx + 3} 26L${32 + hx + 3} 38L${32 - hx - 3} 38Z" fill="${hc}"/>`; front = `<path d="M${32 - hx - 1} 27C${32 - hx - 1} 12 ${32 + hx + 1} 12 ${32 + hx + 1} 27L${32 + 4} 22C${32} 20 ${32 - 6} 21 ${32 - hx - 1} 27Z" fill="${hc}"/>`; break;
    case 'curly': front = [-9, -5, 0, 5, 9, -11, 11].map((dx, i) => `<circle cx="${32 + dx}" cy="${i > 4 ? 22 : 16 + Math.abs(dx) / 3}" r="${i > 4 ? 4 : 5}" fill="${hc}"/>`).join(''); back = `<circle cx="32" cy="24" r="${hx + 4}" fill="${hc}"/>`; break;
    case 'bun': front = cap + `<circle cx="32" cy="11" r="5" fill="${hc}"/>`; break;
    case 'buzz': front = `<path d="M${32 - hx} 26C${32 - hx} 14 ${32 + hx} 14 ${32 + hx} 26C${32 + hx - 3} 21 ${32 - hx + 3} 21 ${32 - hx} 26Z" fill="${hc}" opacity=".8"/>`; break;
    case 'mohawk': front = `<path d="M29 24C28 10 36 10 35 24Z" fill="${hc}"/>`; break;
    case 'bald': front = `<path d="M${32 - hx} 30C${32 - hx} 25 ${32 - hx + 2} 24 ${32 - hx + 3} 24L${32 - hx + 2} 31Z M${32 + hx} 30C${32 + hx} 25 ${32 + hx - 2} 24 ${32 + hx - 3} 24L${32 + hx - 2} 31Z" fill="${hc}"/>`; break;
    default: front = cap;
  }
  const body = `<path d="M${32 - w} 66C${32 - w} 50 ${32 - w * 0.55} 45 32 45C${32 + w * 0.55} 45 ${32 + w} 50 ${32 + w} 66Z" fill="${sh}"/>`;
  const neck = `<path d="M28 38h8v8c-2 2-6 2-8 0z" fill="${dark}"/>`;
  let collar = '';
  if (l.tie) collar = `<path d="M26 45l6 7 6-7z" fill="#f4f1ea"/><path d="M31 48h2l1 12-2 3-2-3z" fill="${l.tie === 1 ? '#7f1d1d' : l.tie}"/><path d="M${32 - w * .6} 47l6 17M${32 + w * .6} 47l-6 17" stroke="#0003" stroke-width="2"/>`;
  else if (l.vest) collar = `<path d="M26 45l6 7 6-7z" fill="#f4f1ea"/><path d="M29 47l3 4 3-4" fill="none" stroke="#111" stroke-width="2.5"/>`;
  const head = `<ellipse cx="21" cy="30" rx="2.6" ry="3.4" fill="${sk}"/><ellipse cx="43" cy="30" rx="2.6" ry="3.4" fill="${sk}"/><ellipse cx="32" cy="29" rx="${hx}" ry="12.5" fill="${sk}"/>`;
  const eyes = l.shades ? `<path d="M23.5 26.5h7.5v3.5c0 2-1.5 3-3.7 3s-3.8-1-3.8-3z M33 26.5h7.5v3.5c0 2-1.5 3-3.8 3s-3.7-1-3.7-3z" fill="#111"/><path d="M31 27.5h2" stroke="#111" stroke-width="1.2"/>`
    : `<circle cx="27.5" cy="29" r="1.6" fill="#1b1612"/><circle cx="36.5" cy="29" r="1.6" fill="#1b1612"/><path d="M25 25.5q2.5-1.3 5 0M34 25.5q2.5-1.3 5 0" stroke="${hc}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
  const glasses = l.glasses ? `<rect x="23.5" y="26.2" width="7.4" height="5.6" rx="2.2" fill="#fff2" stroke="#1b1612" stroke-width="1.1"/><rect x="33.1" y="26.2" width="7.4" height="5.6" rx="2.2" fill="#fff2" stroke="#1b1612" stroke-width="1.1"/><path d="M30.9 28.5h2.2" stroke="#1b1612" stroke-width="1.1"/>` : '';
  const nose = `<path d="M32 30.5q-1.2 3 .4 3.6" stroke="${dark}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  const mouth = l.mood === 'flat' ? `<path d="M29 36.5h6" stroke="#6b2a22" stroke-width="1.4" stroke-linecap="round"/>` : `<path d="M28.6 35.6q3.4 2.8 6.8 0" stroke="#6b2a22" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  const beard = l.beard ? `<path d="M${32 - hx + 1} 30c0 9 4 12.5 11 12.5s11-3.5 11-12.5c-2 4-5 5.5-11 5.5s-9-1.5-11-5.5z" fill="${hc}" opacity=".92"/><path d="M28.6 35.6q3.4 2.2 6.8 0" stroke="#6b2a22" stroke-width="1.3" fill="none"/>` : '';
  if (l.ear) extra += `<circle cx="20.5" cy="34.5" r="1.4" fill="#f2c35b"/><circle cx="43.5" cy="34.5" r="1.4" fill="#f2c35b"/>`;
  if (l.hat === 'cowboy') extra += `<ellipse cx="32" cy="18" rx="20" ry="4" fill="#7a5230"/><path d="M22 18c0-9 4-12 10-12s10 3 10 12z" fill="#8b5e36"/><path d="M22 16h20" stroke="#4a301a" stroke-width="2"/>`;
  if (l.hat === 'cap') extra += `<path d="M20 22c0-9 5-12 12-12s12 3 12 12z" fill="${l.hatc || '#1d4ed8'}"/><path d="M30 21h18c0 2-2 3-4 3H30z" fill="${l.hatc || '#1d4ed8'}" opacity=".85"/>`;
  if (l.hat === 'fedora') extra += `<ellipse cx="32" cy="18.5" rx="16" ry="3" fill="#222"/><path d="M23 18c0-7 3-10 9-10s9 3 9 10z" fill="#2b2b2b"/><path d="M23 16h18" stroke="#8b1d1d" stroke-width="2"/>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${back}${body}${neck}${collar}${head}${beard}${eyes}${glasses}${nose}${l.beard ? '' : mouth}${front}${extra}</svg>`;
}
const avatar = (p, cls = '') => `<span class="av ${cls}" style="--sc:${p.c || '#7a6f8a'}">${face(p.look)}</span>`;

/* ---------- the cast ---------- */
// Grandpa Walt taught you the count. He's gone; his voice in your head is the coach.
const VERA = { n: 'Grandpa Walt', short: 'Grandpa', c: '#b8f25c', look: { skin: 0, hair: 'bald', hc: '#e5e2dc', shirt: '#7c5a3a', glasses: 1, beard: 1, build: 1.02 } };
const BOSS = { n: 'Don Severo Lugo', short: 'Don Severo', c: '#ffd36b', look: { skin: 2, hair: 'short', hc: '#3a3a3a', shirt: '#f5f5f4', tie: '#7f1d1d', shades: 1, beard: 1, build: 1.32, mood: 'flat' } };
// People you meet as you rank up. Each one does a job, in the casino or outside it.
const RECRUITS = [
  { id: 'valeria', rank: 2, n: 'Valeria Ríos', short: 'Valeria', c: '#ff6fb5', job: 'Talks the pit boss away from your table. Heat builds 30% slower.', look: { skin: 2, hair: 'long', hc: '#2a1208', shirt: '#be123c', build: 0.88, ear: 1 } },
  { id: 'lucia', rank: 3, n: 'Lucía Vega', short: 'Lucía', c: '#c084fc', memory: true, job: 'A croupier with a memory like yours. She spots Table 3, and at her table you know every card in the shoe.', look: { skin: 2, hair: 'bob', hc: '#1a0f0a', shirt: '#6d28d9', build: 0.9, ear: 1 } },
  { id: 'paloma', rank: 3, n: 'Paloma Ibarra', short: 'Paloma', c: '#34d399', slots: 0.06, spin: 0.12, job: 'A slot tech who knows every machine on the floor by its sound. Slot luck +6%, and she spins for you with +12% more.', look: { skin: 2, hair: 'long', hc: '#3b1d0e', shirt: '#047857', build: 0.9, ear: 1 } },
  { id: 'profe', rank: 4, n: 'Tomás "El Profe" Aranda', short: 'El Profe', c: '#a3e635', job: 'An old pro counter. He spots Table 5 for you.', look: { skin: 3, hair: 'short', hc: '#9ca3af', shirt: '#374151', glasses: 1, beard: 1, build: 1.05 } },
  { id: 'ramiro', rank: 5, n: 'Ramiro "El Suertudo" Peña', short: 'Ramiro', c: '#facc15', slots: 0.08, spin: 0.18, job: 'Won the state lottery twice and never explained it. Slot luck +8%, and when he spins for you, +18% more.', look: { skin: 3, hair: 'short', hc: '#1a1a1a', hat: 'fedora', shirt: '#a16207', tie: '#1c1917', build: 1.15 } },
  { id: 'cuervos', rank: 6, n: 'Chuy, of Los Cuervos', short: 'Chuy', c: '#94a3b8', job: 'His gang watches doors, cars and phones. Casinos forget you twice as fast between visits.', look: { skin: 3, hair: 'buzz', hc: '#111', hat: 'cap', hatc: '#111', shirt: '#1f2937', build: 1.2 } },
  { id: 'silencio', rank: 8, n: 'El Silencio', short: 'Silencio', c: '#e5e7eb', job: 'Never says a word. A back-off no longer costs you a disguise, and that casino cools off.', look: { skin: 1, hair: 'buzz', hc: '#222', shirt: '#0a0a0a', tie: '#0a0a0a', shades: 1, build: 1.25, mood: 'flat' } }
];
const RC = Object.fromEntries(RECRUITS.map(r => [r.id, r]));
// Old-timers across Mexico who knew Walt
const OLD = {
  rosa: { n: 'Rosa', short: 'Rosa', c: '#b8f25c', look: { skin: 2, hair: 'bun', hc: '#d4d4dc', shirt: '#111', vest: 1, build: 0.95, glasses: 1 } },
  chema: { n: 'Don Chema', short: 'Don Chema', c: '#ff8a73', look: { skin: 3, hair: 'bald', hc: '#e5e2dc', shirt: '#f5f5f4', vest: 1, build: 1.15, beard: 1 } },
  lupe: { n: 'Doña Lupe', short: 'Doña Lupe', c: '#5fd3ff', look: { skin: 2, hair: 'bun', hc: '#e5e2dc', shirt: '#1e3a5f', build: 0.92, glasses: 1, ear: 1 } },
  ruiz: { n: 'Capitán Ruiz', short: 'Capitán Ruiz', c: '#ff6fb5', look: { skin: 4, hair: 'short', hc: '#e5e2dc', hat: 'cap', hatc: '#1e3a5f', shirt: '#2e5a6b', build: 1.1, beard: 1 } }
};
// What Jack learns about his grandfather, in order. Unlocked by the story; read again in the menu.
const LORE = [
  { id: 'photo', t: 'The photo', x: 'Walt at a card table in Puerto Ámbar, 1962. Jack found it in his things after the funeral. It\'s why he came to Mexico.' },
  { id: 'partner', t: 'The partner', x: 'Don Severo and Walt ran Mexico\'s casinos together for twenty years: Walt the tables, Severo everything else. One night Walt walked away and never came back.' },
  { id: 'rosa', t: 'Rosa remembers', x: 'Rosa dealt to a young American named Walt at La Perla. He tapped the felt twice before he stood, the way Jack does, and he never once played a hand by feel.' },
  { id: 'chema', t: 'The cardboard suitcase', x: 'Tijuana, 1963. Walt worked the border card rooms with a cardboard suitcase and a borrowed suit. Don Chema poured his drinks: one beer, all night, never finished.' },
  { id: 'lupe', t: 'Elena', x: 'Monterrey, 1966. Doña Lupe backed Walt off at the Imperial. He bowed, came back the next night in a priest\'s collar, and left town with Elena, a croupier. Jack\'s grandmother was named Elena.' },
  { id: 'ruiz', t: 'The night he broke the book', x: 'Mazatlán, 1969. Walt drank, played by feel, and lost everything. Capitán Ruiz gave him a bunk on his boat. After that night Walt wrote every hand down in a little black book.' },
  { id: 'severo', t: 'The black book', x: 'In the Zafiro\'s safe, under Arturo Castañeda\'s ledgers: Walt\'s black book. No secrets, only every hand he ever played. The last page is a letter to Jack: he left because Arturo hurt a man, and he took nothing but his cards.' }
];
const learn = id => { if (S && !S.lore.includes(id)) { S.lore.push(id); toast(`Grandpa's story: ${LORE.find(l => l.id === id).t}`); } };
// Don Severo's businesses. Jack keeps the books, and puts his winnings to work. Each one pays at the end of every night.
const BIZ = [
  { id: 'taco', n: 'Taquería chain', where: 'Puerto Ámbar', cost: 20000, pay: 700, need: 0, x: 'Six stands on the beach road. Cash all day.' },
  { id: 'club', n: 'Beach club', where: 'Puerto Ámbar', cost: 60000, pay: 2200, need: 1, x: 'Cabanas, a DJ, and the best sunset in town.' },
  { id: 'tequila', n: 'Tequila distillery', where: 'Jalisco', cost: 150000, pay: 5600, need: 2, x: 'Blue agave, oak barrels, an export licence.' },
  { id: 'hotel', n: 'Boutique hotel', where: 'Mazatlán', cost: 300000, pay: 11500, need: 3, x: 'Forty rooms on the Malecón. The high rollers stay with you.' },
  { id: 'casino', n: 'Your own casino', where: 'Puerto Ámbar', cost: 750000, pay: 30000, need: 5, x: 'La Perla is for sale. The house always wins. Now you are the house.' }
];
const bizIncome = () => BIZ.filter(b => S.biz.includes(b.id)).reduce((a, b) => a + b.pay, 0);
const cleared = () => S.prog.slice(1).filter(p => p.done).length; // casinos beaten after the test
const has = id => !!(S && S.recruits && S.recruits.includes(id));
// Skills: one point per rank. Jack's memory is the start; the rest are learned.
const SKILLS = [
  { id: 'teach', n: 'Teach the crew', rank: 2, x: 'Maya, Theo, Priya and El Profe learn to remember like you. Join any crew table and you know every card in its shoe, not just the count.' },
  { id: 'insure', n: 'Insurance sense', rank: 2, x: 'When the dealer shows an Ace, you see the exact chance of blackjack. Insurance pays when it is over 33.3%.' },
  { id: 'sides', n: 'Side-bet sense', rank: 3, x: 'Your memory shows the exact chance that Perfect Pairs hits on the next deal.' },
  { id: 'ears', n: 'Sharp ears', rank: 3, x: 'Your crew calls you in at a true count of +1 instead of +2. More signals, more hands with an edge.' },
  { id: 'cool', n: 'Cool head', rank: 4, x: 'You never look excited. Heat builds 20% slower.' },
  { id: 'luck', n: 'Lady Luck', rank: 3, x: 'Slot luck +8%. Luck gives a losing slot spin a free lucky respin, and every other skill you own adds +2% more.' },
  { id: 'face', n: 'Poker face', rank: 5, x: 'Between big bets you look like a tourist again. Heat fades twice as fast.' }
];
const skill = id => !!(S && S.skills && S.skills.includes(id));
const skillPts = () => Math.max(0, levelOf(S.xp) - 1 - S.skills.length);
const hotLine = () => skill('ears') ? 1 : HOT;
// whose table lets you see the whole shoe
const fullMemory = t => t === tables[0] && S.stage === 'opener' || !!(t.host && (t.host.memory || (skill('teach') && t.host !== BOSS)));
const CREW = [
  { n: 'Maya Okafor', short: 'Maya', c: '#ff8a73', look: { skin: 4, hair: 'curly', hc: '#1b1210', shirt: '#c2410c', build: 0.95, ear: 1 } },
  { n: 'Theo Lindqvist', short: 'Theo', c: '#5fd3ff', look: { skin: 0, hair: 'short', hc: '#e8c477', shirt: '#1e3a8a', build: 1.18, beard: 1 } },
  { n: 'Priya Raman', short: 'Priya', c: '#ffd36b', look: { skin: 2, hair: 'long', hc: '#20140f', shirt: '#6d28d9', build: 0.9, ear: 1 } }
];
const YOU = { n: 'Jack', short: 'Jack', c: '#ffffff', look: { skin: 2, hair: 'short', hc: '#1a120c', shirt: '#111827', tie: '#b8f25c', build: 1.05 } };
const PIT = { n: 'Pit boss', short: 'Pit boss', c: '#ff6b6b', look: { skin: 1, hair: 'buzz', hc: '#555', shirt: '#111', tie: 1, build: 1.3, mood: 'flat' } };
/* Other players. style: book (plays the chart), gut (stands on 12 or more), wild (hits to 17, doubles 9 to 11) */
const NPCS = [
  { n: 'Big Earl', c: '#f59e0b', style: 'gut', look: { skin: 1, hair: 'short', hc: '#8a8a8a', hat: 'cowboy', shirt: '#7c2d12', build: 1.38, beard: 1 }, idle: ['Y\'all ever been to Amarillo?', 'Dealer, you\'re killin\' me.', 'Cards are colder than a well digger\'s belt buckle.'] },
  { n: 'Doris', c: '#f472b6', style: 'book', look: { skin: 0, hair: 'bun', hc: '#d4d4dc', shirt: '#be185d', build: 0.95, glasses: 1, ear: 1 }, idle: ['My late husband loved this game.', 'Oh, these cards, dear.', 'I come every Tuesday.'] },
  { n: 'Chad', c: '#22d3ee', style: 'wild', look: { skin: 1, hair: 'short', hc: '#a16207', hat: 'cap', hatc: '#0e7490', shirt: '#0e7490', build: 1.25 }, idle: ['Bro, I\'m due.', 'Let it ride!', 'Who\'s doing shots after this?'] },
  { n: 'Mr. Tanaka', c: '#a3a3a3', style: 'book', look: { skin: 2, hair: 'short', hc: '#111', shirt: '#111827', tie: 1, build: 1, glasses: 1, mood: 'flat' }, idle: ['Patience is a strategy.', 'Hm.', 'The shoe will turn.'] },
  { n: 'Lena', c: '#34d399', style: 'book', look: { skin: 0, hair: 'long', hc: '#b91c1c', shirt: '#047857', build: 0.9, ear: 1 }, idle: ['First time here?', 'Love the music in this place.', 'I\'m only staying one more shoe.'] },
  { n: 'Rocco', c: '#ef4444', style: 'gut', look: { skin: 2, hair: 'buzz', hc: '#222', shirt: '#1f1f1f', tie: '#b91c1c', build: 1.32, beard: 1, mood: 'flat' }, idle: ['I got a system.', 'Don\'t touch my chips.', 'This dealer\'s a robot.'] },
  { n: 'Gloria', c: '#facc15', style: 'book', look: { skin: 5, hair: 'curly', hc: '#111', shirt: '#ca8a04', build: 1.12, ear: 1 }, idle: ['Come on, baby, a little picture card.', 'Honey, you look nervous.', 'I feel a blackjack coming.'] },
  { n: 'Dev', c: '#818cf8', style: 'book', look: { skin: 3, hair: 'short', hc: '#111', shirt: '#4338ca', build: 1, glasses: 1 }, idle: ['Statistically that was fine.', 'I\'m here for a conference. Allegedly.', 'Variance, man.'] },
  { n: 'Sal', c: '#fb923c', style: 'gut', look: { skin: 1, hair: 'bald', hc: '#666', shirt: '#9a3412', build: 1.42 }, idle: ['Forty years I play this game.', 'Ehh, what are you gonna do.', 'Back in my day, single deck.'] },
  { n: 'Birdie', c: '#e879f9', style: 'wild', look: { skin: 0, hair: 'bob', hc: '#f0abfc', shirt: '#1e1b4b', build: 0.86, ear: 1 }, idle: ['Is it rude to scream when I win?', 'Pink chips are lucky. That\'s science.', 'Everybody say cheese!'] },
  { n: 'Hank', c: '#94a3b8', style: 'book', look: { skin: 4, hair: 'short', hc: '#2a1a12', hat: 'fedora', shirt: '#3f3f46', build: 1.15 }, idle: ['Smooth table tonight.', 'I\'ll take a coffee, thanks.', 'Easy does it.'] },
  { n: 'Yuki', c: '#fb7185', style: 'book', look: { skin: 1, hair: 'bob', hc: '#0f0f14', shirt: '#e11d48', build: 0.9 }, idle: ['This shoe is weird.', 'Good luck, everyone.', 'I always sit at third base.'] },
  { n: 'Marco', c: '#fde68a', style: 'wild', look: { skin: 2, hair: 'long', hc: '#3b2416', shirt: '#e5e7eb', build: 1.05, beard: 1, shades: 1 }, idle: ['I don\'t do math. I do vibes.', 'Somebody order champagne.', 'Feeling dangerous tonight.'] },
  { n: 'Bea', c: '#2dd4bf', style: 'book', look: { skin: 3, hair: 'bun', hc: '#4a2c1a', shirt: '#0f766e', build: 1.2, glasses: 1 }, idle: ['Seventeen again. Of course.', 'My grandson taught me the chart.', 'Lovely evening.'] }
].map(p => ({ ...p, short: p.n }));
CREW.forEach(p => { p.style = 'book'; });
RC.profe.style = 'book';
const SAY = {
  win: ['Yes!', 'There it is.', 'Pay me.', 'Finally!', 'Ha! Thank you.'],
  bj: ['Blackjack, baby!', 'Look at that!', 'Twenty-one!'],
  bust: ['Ugh.', 'Too greedy.', 'Every time.', 'Of course.'],
  lose: ['Unreal.', 'Dealer\'s hot.', 'Next one.', 'Come on.'],
  dbust: ['Bust! Bust!', 'Dealer busts!', 'Pay the table!', 'Woo!'],
  bigbet: ['Whoa, big money.', 'Somebody\'s feeling lucky.', 'Now that\'s a bet.', 'Look at the high roller.']
};

/* ---------- the route ---------- */
const CITY = 'Mexico';
const STOPS = [
  { name: 'La Perla', shoes: [6, 6, 2, 6, 8, 6], where: 'Puerto Ámbar', scene: 'perla', decks: 6, h17: false, surrender: false, min: 25, max: 5000, side: 500, felt: '#0f6b43', acc: '#b8f25c', accink: '#10200a', chips: [5, 25, 100, 500, 1000], heat: 0, goal: { lessons: 2, bank: 250000 },
    dealer: { n: 'Rosa', c: '#b8f25c', look: { skin: 2, hair: 'bun', hc: '#d4d4dc', shirt: '#111', vest: 1, build: 0.95, glasses: 1 } },
    intro: [[VERA, `“Six-deck shoes, and one double-deck game by the bar. Fewer decks, the count moves faster. Count every card, bet the count, play the book.”`, 'perla']] },
  { name: 'Casino Frontera', shoes: [8, 6, 6, 2, 8, 6], where: 'Tijuana', scene: 'tijuana', decks: 6, h17: true, surrender: false, min: 25, max: 5000, side: 1000, felt: '#7a1530', acc: '#ff8a73', accink: '#2a0a05', chips: [25, 100, 500, 1000, 5000], heat: 0.6, goal: { profit: 5000 },
    dealer: { n: 'Julio', c: '#ff8a73', look: { skin: 4, hair: 'short', hc: '#111', shirt: '#7a1530', vest: 1, build: 1.05 } },
    intro: [[BOSS, `Tijuana. The Frontera bought my dealers out from under me when Walt left. Take $5,000 off them.`, 'tijuana'], [null, `Across the street, an old bartender stops polishing a glass.`, 'cantina'], [OLD.chema, `Sixty years ago a gringo sat right there. Same face. One beer all night, then he cleaned out the Frontera.`], [YOU, `Walt. My grandfather.`], [VERA, `“They hit soft seventeen here. Bet small until a friend calls.”`, 'tijuana']], lore: 'chema' },
  { name: 'Hotel Imperial', shoes: [6, 2, 6, 6, 6, 8], where: 'Monterrey', scene: 'monterrey', decks: 6, h17: false, surrender: true, min: 25, max: 10000, side: 2500, felt: '#16508f', acc: '#5fd3ff', accink: '#04202c', chips: [25, 100, 500, 1000, 5000], heat: 1, goal: { profit: 10000 },
    dealer: { n: 'Marisol', c: '#5fd3ff', look: { skin: 3, hair: 'long', hc: '#1a0f0a', shirt: '#111', vest: 1, build: 0.92 } },
    intro: [[BOSS, `Monterrey. Old money, old cameras, a sharp pit. $10,000.`, 'monterrey'], [OLD.lupe, `You bet like a ghost I backed off in 1966. Next night he came back dressed as a priest and won nine thousand.`, 'cantina'], [OLD.lupe, `When he left, our best croupier went with him. Elena.`], [YOU, `My grandmother.`], [VERA, `“Late surrender here. Use it. Never the same room three nights running.”`, 'monterrey']], lore: 'lupe' },
  { name: 'El Faro Grand', shoes: [8, 8, 6, 2, 6, 8], where: 'Mazatlán', scene: 'mazatlan', decks: 6, h17: true, surrender: true, min: 100, max: 25000, side: 5000, felt: '#0b5e66', acc: '#ff6fb5', accink: '#2a0618', chips: [25, 100, 500, 1000, 5000], heat: 1.3, goal: { profit: 20000 },
    dealer: { n: 'Víctor', c: '#ff6fb5', look: { skin: 1, hair: 'short', hc: '#3b2416', shirt: '#111', tie: 1, build: 1.1, mood: 'flat' } },
    intro: [[BOSS, `Mazatlán. El Faro: a camera over every felt. $20,000, and don't let them film your face twice.`, 'mazatlan'], [OLD.ruiz, `Walt's grandson! 1969 he played by feel, drunk, and lost every peso. Slept on my boat a month.`], [OLD.ruiz, `After that he wrote every hand in a black book. “The book never gets drunk, Ruiz.”`], [YOU, `He said that every Sunday. I thought it was a joke.`, 'mazatlan']], lore: 'ruiz' },
  { name: 'Club Zafiro', shoes: [6, 6, 2, 8, 6, 6], where: 'Mexico City', scene: 'cdmx', decks: 6, h17: false, surrender: true, min: 500, max: 50000, side: 10000, felt: '#3d2a63', acc: '#ffd36b', accink: '#2a1d02', chips: [100, 500, 1000, 5000, 25000], heat: 1.6, goal: { profit: 40000 },
    dealer: { n: 'Inés', c: '#ffd36b', look: { skin: 0, hair: 'bob', hc: '#7c4a1e', shirt: '#111', vest: 1, build: 0.9 } },
    intro: [[BOSS, `Mexico City. The Zafiro, Arturo Castañeda's casino. He was the third partner.`, 'cdmx'], [BOSS, `One night Arturo took the Zafiro by force. Walt saw it, and was gone by morning, with his book. I always thought he sold me out.`], [BOSS, `Take $40,000 off Arturo. And if that book is in his building, bring it to me.`]] },
  { name: 'The Silver Mesa', shoes: [6, 2, 6, 8, 6, 2], where: 'Las Vegas', scene: 'vegas', epilogue: true, decks: 6, h17: true, surrender: true, min: 100, max: 50000, side: 10000, felt: '#1d2b4f', acc: '#f5c542', accink: '#2a1d02', chips: [100, 500, 1000, 5000, 25000], heat: 2, goal: { profit: 100000 },
    dealer: { n: 'Dana', c: '#f5c542', look: { skin: 1, hair: 'bob', hc: '#c9a24a', shirt: '#111', vest: 1, build: 0.9 } },
    intro: [[VERA, `“Vegas, Jackie. Bigger rooms, same cards.”`, 'vegas'], [CREW[2], `Three hotels, three names. Nobody checks in together, nobody leaves together.`], [YOU, `Spotters on the six- and eight-deck shoes. I take the double-deck games. Small bets until someone calls.`], [BOSS, `Here they don't back you off politely. Keep the heat down.`, 'vegas']] }
];
const CHIP = { 1: ['#f2ede2', '#1b2a4a'], 5: ['#c8102e', '#fff'], 10: ['#2b6fd6', '#fff'], 25: ['#1f8a4c', '#fff'], 100: ['#1b1b1d', '#fff'], 500: ['#6b3fa0', '#fff'], 1000: ['#e2b320', '#2a1b08'], 5000: ['#e0661b', '#fff'], 25000: ['#9fd6e8', '#0d2a33'] };
const chipLabel = v => v >= 1000 ? v / 1000 + 'K' : v;
// XP rewards playing like a pro, not luck. Each hand: betting what the count says is worth the most, every book move
// is worth something win or lose, and winning adds only a little. Then the whole thing is multiplied by the help level.
const XP = { bet: 2, move: 0.5, allBook: 1, win: 0.5, bj: 1 };
const MODES = { coach: { mult: 1, name: 'Full assist' }, practice: { mult: 1.5, name: 'Practice' }, pro: { mult: 2, name: 'Pro' } };
const CREW_XP = 3;
const NAMES = { H: 'Hit', S: 'Stand', D: 'Double', P: 'Split', R: 'Surrender' };

/* Crew code words for the running count, so a spotter can call it across the room without saying numbers */
const WORDS = ['Even', 'Solo', 'Twins', 'Tricycle', 'Clover', 'High five', 'Six-pack', 'Lucky', 'Octopus', 'Cloud nine', 'Perfect', 'Legs', 'Dozen', 'Baker', 'Valentine', 'Quince', 'Sweet', 'Stand', 'Grown-up', 'Nearly', 'Score', 'Blackjack'];
const codeWord = n => Math.abs(n) > 21 ? (n > 0 ? 'Off the chart' : 'Deep freeze') : n < 0 ? 'Cold ' + WORDS[-n].toLowerCase() : WORDS[n];
const LINES = ['', 'Flying {solo} tonight.', 'My sister just had {twins}.', 'My kid crashed his {tricycle} again.', 'Found a four-leaf {clover} in the lot.', 'Somebody give me a {high five}.', 'I could use a {six-pack} right now.', 'Feeling {lucky} tonight.', 'Had {octopus} at the buffet. Wild.', 'Honestly, I\'m on {cloud nine}.', 'This seat is {perfect}.', 'My {legs} are killing me.', 'That\'s about a {dozen} coffees today.', 'My cousin\'s a {baker}, up at four every day.', 'Still haven\'t got a {valentine} gift.', 'My niece\'s {quince} is next week.', 'Ooh, {sweet}. Drinks are coming.', 'I can\'t {stand} this music.', 'Time to act like a {grown-up}.', '{Nearly} time for dinner.', 'What\'s the {score} on the game?', '{Blackjack} is all I ever get here.'];
const lineFor = n => n > 21 ? 'This place is {off the chart}.' : LINES[n];
const HOT = 2; // spotters call you in at a true count of +2

/* The math. A 4-deck game dealt to 75%: perfect basic strategy leaves the house about 0.40% (S17, double after split;
   this engine measures -0.40% over 8 million hands). Hitting soft 17 costs about 0.2%, surrender gives back about 0.08%.
   Each point of true count moves about 0.5% to the player. */
const baseEdge = () => { const s = stop(); return -0.4 - (s.h17 ? 0.2 : 0) + (s.surrender ? 0.08 : 0); };
const edgeAt = t => Math.round((baseEdge() + 0.5 * t) * 10) / 10;
/* The mathematically best bet: Kelly. Bet bankroll x edge / variance (about 1.33 for blackjack), in whole chips.
   No edge: the table minimum. */
function kellyBet(t, bank) {
  const s = stop(), e = edgeAt(t) / 100;
  if (bank === undefined) bank = S.bank + S.bets.main + S.bets.pp + S.bets.t3;
  if (e <= 0) return s.min;
  const step = s.chips[0], raw = bank * e / 1.33;
  return Math.max(s.min, Math.min(s.max, Math.floor(raw / step) * step));
}

/* The first night is Grandpa's rules, no tests. hot: hands only count at a spotter's table. */
const LESSONS = [
  { t: 'Answer the call', hands: 4, hot: true, k: 'Bet the number, play the glowing move', x: '“Sit where the count is. Bet what it tells you. Play every hand by the book.”' },
  { t: 'Walk, then skip', hands: 2, hot: true, walk: true, k: 'Walk the floor, skip to the next call, play it', x: '“Good shoe, you sit down. Bad shoe, you get up. Never fall in love with a chair.”' }
];
const curLesson = () => LESSONS[S.tut] || { hands: 0, hot: false, t: '', k: '', x: '' };
const need = L => 50 * L * (L - 1);
const levelOf = xp => { let L = 1; while (xp >= need(L + 1)) L++; return L; };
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
  shuffle() { for (let i = 0; i < 14; i++) this.hiss(0.03, 0.035, 1500, 7000, i * 0.035); this.tone(110, 0.08, { v: 0.04, at: 0.52 }); },
  signal() { this.bell(988, 0, 0.06, 0.35); this.bell(1319, 0.12, 0.06, 0.5); },
  // chips stacking: one clay clack per chip, each a little higher than the one before, like a stack going up
  stack(n = 8) { for (let i = 0; i < n; i++) { const at = i * 0.07, f = 1500 + i * 140 + Math.random() * 60; this.hiss(0.024, 0.12, 2000, 9000, at, 0.002); this.tone(f, 0.05, { type: 'triangle', v: 0.055, at, atk: 0.002 }); this.tone(f * 1.5, 0.03, { v: 0.02, at: at + 0.004, atk: 0.002 }); } },
  // a loss: a low thud and a falling buzz
  bust() { this.tone(120, 0.3, { v: 0.12, to: 50 }); this.tone(260, 0.34, { type: 'triangle', v: 0.05, at: 0.03, to: 110 }); this.hiss(0.12, 0.04, 300, 1500, 0, 0.004); }
};
/* ---------- music: a procedural hip-hop casino beat, with hype layers for hot tables and streaks ----------
   Nothing is sampled: each kick, snare, chord and bass note is synthesized as it is scheduled. */
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
const PROG = [[60, 63, 67, 70], [65, 68, 72, 75], [56, 60, 63, 67], [55, 59, 62, 65]]; // Cm7, Fm7, AbMaj7, G7: one chord per bar
const BASS = [36, 41, 32, 31];
const TRACKS = {
  menu:   { bpm: 76,  pad: 1, lead: 0.25 },
  story:  { bpm: 70,  pad: 1, lead: 0.4 },
  casino: { bpm: 90,  kick: [0, 10], snare: 1, hat: 1, bass: 1, pad: 0.6 },
  watch:  { bpm: 96,  kick: [0, 10], hat: 1, bass: 0.5, pad: 0.4 },
  hot:    { bpm: 110, kick: [0, 7, 10, 13], snare: 1, hat: 2, bass: 1, pad: 0.7, lead: 0.8, brass: 1 },
  blaze:  { bpm: 126, kick: [0, 6, 10, 13], snare: 1, hat: 2, bass: 1, pad: 0.8, lead: 1, brass: 1 }
};
const Music = {
  bus: null, want: 'menu', cur: TRACKS.menu, step: 0, nextT: 0,
  osc(type, f, t, d, v, to, dst) {
    const c = Snd.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(dst); o.start(t); o.stop(t + d + 0.05);
  },
  noise(t, d, v, f, q) {
    const c = Snd.ctx, s = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
    s.buffer = Snd.nbuf; flt.type = 'bandpass'; flt.frequency.value = f; flt.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(flt).connect(g).connect(this.bus); s.start(t, Math.random() * 0.3); s.stop(t + d + 0.02);
  },
  brass(f, t, d, v) {
    const c = Snd.ctx, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(350, t); lp.frequency.exponentialRampToValueAtTime(2200, t + 0.06); lp.frequency.exponentialRampToValueAtTime(700, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(lp).connect(g).connect(this.bus); o.start(t); o.stop(t + d + 0.05);
  },
  // one sixteenth note of the current track
  play(s, t) {
    const T = this.cur, st = s % 16, bar = (s >> 4) & 3, ch = PROG[bar], D = this.bus;
    if (T.kick && T.kick.includes(st)) this.osc('sine', 140, t, 0.32, 0.5, 45, D);
    if (T.snare && (st === 4 || st === 12)) { this.noise(t, 0.16, 0.2, 1500, 0.8); this.osc('triangle', 190, t, 0.1, 0.08, 120, D); }
    if (T.hat && (T.hat > 1 || st % 2 === 0)) this.noise(t, 0.04, st % 4 === 2 ? 0.05 : 0.03, 9000, 0.6);
    if (T.bass && (st === 0 || st === 3 || st === 8 || st === 11)) this.osc('triangle', mf(BASS[bar]), t, st === 0 ? 0.4 : 0.22, 0.2 * T.bass, null, D);
    if (T.pad && (st === 0 || (st === 10 && T.pad > 0.5))) for (const m of ch) this.osc('sine', mf(m), t, 1.8, 0.03 * T.pad, null, D);
    if (T.brass && st === 0 && bar % 2 === 0) for (const m of ch.slice(0, 3)) this.brass(mf(m + 12), t, 0.4, 0.035);
    if (T.lead && [2, 6, 11, 14].includes(st) && Math.random() < 0.5 * T.lead) {
      const n = ch[Math.floor(Math.random() * 4)] + 12 + (Math.random() < 0.3 ? 12 : 0);
      this.osc('triangle', mf(n), t, 0.6, 0.05 * T.lead, null, D);
    }
  },
  // called every 25 ms: schedules about a quarter second ahead, so the beat never stutters
  tick() {
    const c = Snd.ctx;
    if (!c || !S || c.state !== 'running') return;
    if (!S.opts.sound) { this.nextT = c.currentTime; return; }
    if (!this.bus) { this.bus = c.createGain(); this.bus.gain.value = 0.32; this.bus.connect(Snd.bus); }
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.05; // after a pause, start again without a burst
    while (this.nextT < c.currentTime + 0.25) {
      if (this.step % 16 === 0) { this.want = wantMusic(); this.cur = TRACKS[this.want] || TRACKS.casino; } // changes only on a bar line
      this.play(this.step, this.nextT);
      this.nextT += 60 / this.cur.bpm / 4;
      this.step = (this.step + 1) % 64;
    }
  },
  update() { this.want = wantMusic(); }
};
setInterval(() => Music.tick(), 25);
// which music fits what is happening now
function wantMusic() {
  if (!S || !$('#title').hidden || !tables.length) return 'menu';
  if (dlgOpen() || !$('#modal').hidden) return 'story';
  if (S.heat >= 70) return 'watch';
  const t = tc();
  if (t >= 5 || S.wstreak >= 5) return 'blaze';
  if (t >= HOT || S.wstreak >= 3) return 'hot';
  return 'casino';
}

/* ---------- effects ---------- */
const fx = $('#fx');
function pop(el, text, cls = '') {
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const p = document.createElement('div');
  p.className = 'pop ' + cls; p.textContent = text;
  p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + r.height / 3) + 'px';
  fx.appendChild(p); setTimeout(() => p.remove(), 1150);
}
// A side bet hits: the payout chips drop onto the stack one by one while the amount counts up from the bet to the total.
function sideStack(el, r, bet) {
  if (!el) return;
  const old = el.querySelector('.wstack'); if (old) old.remove();
  const ws = document.createElement('div'); ws.className = 'wstack'; el.appendChild(ws);
  const x = r.win / bet, n = Math.max(4, Math.min(16, Math.round(4 + Math.log2(x) * 2.2))), dur = RM ? 0 : 500 + n * 120;
  const cv = r.win - bet, vals = [5, 25, 100, 500, 1000, 5000, 25000].filter(v => v <= Math.max(5, cv / 3));
  r.shown = bet;
  for (let i = 0; i < n; i++) setTimeout(() => {
    if (!ws.isConnected) return;
    const c = document.createElement('div'); c.className = 'wchip';
    c.innerHTML = chipHTML(vals[Math.min(vals.length - 1, Math.floor(Math.random() * vals.length))] || 5, 'mini');
    c.style.setProperty('--dx', ((Math.random() - 0.5) * 6).toFixed(1) + 'px'); c.style.bottom = (i * 4) + 'px';
    ws.appendChild(c); Snd.chip();
  }, RM ? 0 : 120 + i * 120);
  const t0 = performance.now();
  const step = now => {
    const p = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - p, 2);
    r.shown = Math.round(bet + (r.win - bet) * e);
    const ct = el.querySelector('.amt .ct'); if (ct) ct.textContent = fmt(r.shown);
    if (p < 1 && ws.isConnected) requestAnimationFrame(step);
    else { r.shown = null; pop(el, `+${fmt(r.win - bet)}`, 'money'); setTimeout(() => coins(el, Math.min(14, n)), 400); }
  };
  requestAnimationFrame(step);
}
function coins(fromEl, n = 8) {
  Snd.stack(Math.min(12, Math.max(4, n)));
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

// from: 'you' (your winning hands), 'crew' (a spotter's win at their table) or 'bonus' (end-of-night bonus)
function addXp(n, el, from = 'you') {
  if (!n) return;
  const a = levelOf(S.xp); S.xp += n;
  S.night[from === 'crew' ? 'xpCrew' : from === 'bonus' ? 'xpBonus' : 'xpYou'] += n;
  const b = levelOf(S.xp);
  if (el) pop(el, `+${n} XP`);
  renderTop();
  if (b > a) setTimeout(() => { Snd.level(); confetti(); toast(`Rank ${b}! +1 skill point. Open Skills in the menu.`); renderTop(); setTimeout(meetRecruits, 1200); }, 350);
}

/* ---------- save ---------- */
const KEY = 'hoc.save.v2';
// one night at a casino: from the first hand to the end-of-night summary
const freshNight = () => ({ hands: 0, won: 0, lost: 0, net: 0, dec: 0, ok: 0, xpYou: 0, xpCrew: 0, xpBonus: 0 });
const DEF = {
  name: '', debt: 0, paid: 0, bank: 25000, story: 4, stage: 'train', openN: 0, openStart: 0, recruits: [], skills: [], loc: STOPS.map(() => 0), lore: [], biz: [], xp: 0, mode: 'coach', stop: 0, streak: 0, best: 0, chip: 10,
  bets: { main: 0, pp: 0, t3: 0 }, last: { main: 10, pp: 0, t3: 0 }, prevBet: 10,
  opts: { countChecks: true, sound: true, speed: 1 },
  stats: { dec: 0, ok: 0, hands: 0, won: 0, bigWin: 0, checks: 0 },
  prog: STOPS.map(() => ({ profit: 0, book: 0, checks: 0, done: false, seen: false })),
  heat: 0, backed: -1, since: 0, fresh: true, lastSeen: 0, tut: 0, tutHands: 0, night: freshNight(), wstreak: 0, opener: false, tours: {}, walked: false
};
let S;
const stop = () => STOPS[S.stop];
const SLOTS = 'bookjack.slots.v1';
let slot = -1;
function readSlots() { try { const v = JSON.parse(localStorage.getItem(SLOTS) || 'null'); if (v && Array.isArray(v.slots)) return v; } catch (e) {} return { slots: [null, null, null] }; }
const save = () => {
  if (!S || slot < 0) return;
  S.lastSeen = Date.now();
  try { const v = readSlots(); v.slots[slot] = S; v.active = slot; localStorage.setItem(SLOTS, JSON.stringify(v)); } catch (e) {}
};
const unlocked = i => i === 0 || (STOPS[i].epilogue ? !!S.ended : S.prog[i - 1].done);
const tut = () => S.stop === 0 && !S.prog[0].done;
const exam = () => false;
// Grandpa's two lessons: strict rules (bet his number, walk when it's cold). After them, La Perla is yours to play.
const drill = () => tut() && S.tut < LESSONS.length;
const signalsOn = () => S.stage !== 'opener';
const assist = () => S.mode === 'coach';
const countVisible = () => true; // the exact count is shown at every table, always

/* ---------- tables ----------
   tables[0] is your own seat on the floor; tables[1..3] each have a spotter playing the minimum.
   Seat 3, in the middle, is kept for you. Every table runs a real 4-deck shoe, cut at 75%, with a 10 second shuffle. */
let tables = [], at = 0;
let R = null, phase = 'bet', busy = false, banner = '', seen = new Set(), chat = [];
const T = () => tables[at];
const tc = () => E.trueCount(T().rc, T().shoe.length);
const tcOf = t => E.trueCount(t.rc, t.shoe.length);
// Real shoes: a hand-held double deck, or a 6- or 8-deck shoe. Each has its own cut card, like a real pit:
// about 65% of a double deck is dealt, 75% of a 6-deck shoe, 78% of an 8-deck shoe.
const deckOf = t => (t && t.decks) || stop().decks;
const PEN = { 1: 0.35, 2: 0.35, 4: 0.25, 6: 0.25, 8: 0.22 };
const cutOf = t => Math.round(t.size * (PEN[deckOf(t)] || 0.25));
// rounds until the cut card comes out: cards above the cut ÷ about 2.7 cards per hand, dealer included
const roundsLeft = t => Math.max(0, Math.ceil((t.shoe.length - cutOf(t)) / (2.7 * (t.seats.filter(Boolean).length + (t === T() ? 0 : 0) + 2))));
const shuffling = t => t.shufUntil > Date.now();
const SHUFFLE_MS = 3500; // how long the dealer takes to shuffle; when to shuffle is set by the cut card only
function freshShoe(t) { t.shoe = E.newShoe(deckOf(t)); t.size = t.shoe.length; t.rc = 0; t.mem = Array(12).fill(0); t.shufUntil = 0; t.last = []; t.watched = t === T(); }
function seatPlayers(t, pool) {
  t.seats = Array(7).fill(null);
  if (t.host) t.seats[t.hostSeat] = { p: t.host, bet: stop().min, crew: true };
  const open = [0, 1, 2, 4, 5, 6].filter(i => !t.seats[i]);
  const n = 2 + Math.floor(Math.random() * 2); // two or three other players at a table
  for (let k = 0; k < n && pool.length; k++) {
    const i = open.splice(Math.floor(Math.random() * open.length), 1)[0];
    t.seats[i] = { p: pool.pop(), bet: stop().min * pick([1, 1, 2, 2, 3, 5]) };
  }
}
function initTables() {
  const pool = [...NPCS].sort(() => Math.random() - 0.5);
  tables = [null, CREW[0], has('lucia') ? RC.lucia : null, CREW[1], has('profe') ? RC.profe : null, CREW[2]].map((host, k) => {
    const t = { k, host, decks: (stop().shoes || [])[k] || stop().decks, name: `Table ${k + 1}`, hostSeat: pick([0, 1, 5, 6]), sig: null, nextAt: Date.now() + 1500 + k * 1700 };
    freshShoe(t); seatPlayers(t, pool);
    if (host) for (let i = Math.floor(Math.random() * 50); i > 0; i--) t.rc += E.hilo(t.shoe.pop().r); // shoes already in progress
    return t;
  });
  at = 0; tables[0].watched = true;
}
// El Profe takes Table 5 the moment he joins
function seatRecruit(id, k) {
  const t = tables[k]; if (!t || t.host) return;
  const r = RC[id]; r.style = 'book';
  t.host = r; t.hostSeat = [0, 1, 5, 6].find(i => !t.seats[i]) ?? 0; t.seats[t.hostSeat] = { p: r, bet: stop().min, crew: true };
  render();
}
const seatProfe = () => seatRecruit('profe', 4);
// a player leaves now and then when the shoe is shuffled, and someone new sits down
function churn(t) {
  if (Math.random() > 0.45) return;
  const used = new Set(tables.flatMap(x => x.seats.filter(Boolean).map(s => s.p)));
  const occ = t.seats.map((s, i) => s && !s.crew && i !== 3 ? i : -1).filter(i => i >= 0);
  if (occ.length && Math.random() < 0.6) { const i = pick(occ); if (t === T()) say(i, pick(['Good night, all.', 'That\'s me done.', 'I need a drink.'])); t.seats[i] = null; }
  const others = t.seats.filter(s => s && !s.crew).length, free = [0, 1, 2, 4, 5, 6].filter(i => !t.seats[i]), fresh = NPCS.filter(p => !used.has(p));
  if (others < 3 && free.length > 1 && fresh.length) { const i = pick(free); t.seats[i] = { p: pick(fresh), bet: stop().min * pick([1, 2, 2, 3, 5]) }; if (t === T()) setTimeout(() => say(i, 'Mind if I sit?'), 600); }
}

/* Background tables: a real round every few seconds (slower at 1x), a real shuffle at the cut card. */
function tickTables() {
  if (window.crewRunOn && crewRunOn()) return; // the crew run deals every table itself
  const now = Date.now();
  let changed = false;
  for (const t of tables) {
    if (t === T()) continue;
    if (t.shufUntil) { if (now >= t.shufUntil) { freshShoe(t); churn(t); changed = true; } continue; }
    // the other tables deal one round for each round you play, never on a clock
    if (t.sig || !t.due || now < t.nextAt) continue;
    t.due--; t.nextAt = now + 700 + Math.random() * 900;
    const idx = t.seats.map((s, i) => s && i !== 3 ? i : -1).filter(i => i >= 0);
    const r = E.playTable(t.shoe, stop(), idx.map(() => 1));
    t.snap = { dealer: r.dealer, seats: Object.fromEntries(idx.map((seatI, k) => [seatI, r.hands[k][0]])), at: now };
    r.seen.forEach(c => { t.rc += E.hilo(c.r); });
    t.last = r.seen.slice(-5); changed = true;
    // your crew wins at their own table: that's XP for you
    const hk = idx.indexOf(t.hostSeat);
    if (t.host && hk >= 0 && r.nets[hk] > 0) addXp(CREW_XP, $(`#crew [data-join="${t.k}"]`), 'crew');
    if (t.shoe.length < cutOf(t)) { t.shufUntil = now + SHUFFLE_MS; continue; }
    // any table running above the count you're sitting at gets called in. In the tutorial only the crew's tables do.
    if ((t.host || !tut()) && !t.benched && signalsOn() && !tourQ && tcOf(t) >= hotLine() && tcOf(t) > tc() && !tables.some(x => x.sig) && !(tut() && curLesson().hot && at > 0)) signal(t);
  }
  // Full assist: when your table cools below the +2 threshold, move to the highest-count table that has reached it
  if (assist() && !tut() && phase === 'bet' && !busy && !shuffling(T()) && tc() < HOT && !dlgOpen() && $('#map').hidden && $('#modal').hidden && view !== 'floor') {
    const best = bestTable();
    if (best) { toast(`Switching to ${best.name}: ${sgn(tcOf(best))} true, bet ${fmt(kellyBet(tcOf(best)))}`); join(best.k); }
  }
  const me = T();
  if (me.shufUntil && now >= me.shufUntil) { freshShoe(me); me.watched = true; churn(me); dealerSay('Cards are in. Good luck, everybody.'); Snd.chip(); render(); return; }
  if (changed || me.shufUntil) { renderCrew(); renderFeltTop(); renderFloor(); if (me.shufUntil) renderDock(); }
}
function fastForward() {
  if (phase !== 'bet' || busy) { toast('Finish this hand first.'); return; }
  if (!signalsOn()) { toast('Finish this shoe first.'); return; }
  if (dlgOpen()) return;
  const live = tables.find(x => x.sig && x !== T());
  if (live) { toast(`${live.host ? live.host.short : live.name} is already calling: ${live.name}.`); return; }
  tables.forEach(x => { if (x === T()) x.sig = null; });
  let rounds = 0;
  for (; rounds < 400 && !tables.some(x => x.sig); rounds++) {
    for (const t of tables) {
      if (t === T()) continue;
      if (t.shufUntil) { freshShoe(t); churn(t); continue; }
      const idx = t.seats.map((s2, i) => s2 && i !== 3 ? i : -1).filter(i => i >= 0);
      const r = E.playTable(t.shoe, stop(), idx.map(() => 1));
      t.snap = { dealer: r.dealer, seats: Object.fromEntries(idx.map((seatI, k) => [seatI, r.hands[k][0]])), at: Date.now() };
      r.seen.forEach(c => { t.rc += E.hilo(c.r); });
      t.last = r.seen.slice(-5);
      if (t.shoe.length < cutOf(t)) { t.shufUntil = 1; continue; }
      if ((t.host || !tut()) && !t.benched && tcOf(t) >= hotLine()) { signal(t); break; }
    }
  }
  tables.forEach(t => { if (t.shufUntil === 1) t.shufUntil = Date.now() + 1500; t.nextAt = Date.now() + 2000; });
  Snd.shuffle ? Snd.shuffle() : Snd.chip();
  toast(tables.some(x => x.sig) ? `Fast-forwarded ${rounds} round${rounds === 1 ? '' : 's'} at the other tables.` : 'Nothing hot yet. Try again.');
  render();
}
function bestTable() {
  let best = null;
  for (const t of tables) { if (t === T() || shuffling(t) || t.benched) continue; const v = tcOf(t); if (v >= hotLine() && (!best || v > tcOf(best))) best = t; }
  return best;
}
function signal(t, custom) {
  t.sig = { rc: t.rc, age: 0, line: custom || '' };
  if (t.host) {
    addChat(t.host, custom || lineFor(t.rc).replace(/\{(.+?)\}/, '$1'), 'crewmsg', t.name);
    if (assist() || tut()) veraSay(`${t.host.short} says ${codeWord(t.rc)}: running count ${sgn(t.rc)} at ${t.name}. Bet ${fmt(kellyBet(tcOf(t)))} there.`);
  } else veraSay(`${t.name} is at ${codeWord(t.rc)} (${sgn(t.rc)}), true ${sgn(tcOf(t))}. Bet ${fmt(kellyBet(tcOf(t)))} there.`);
  Snd.signal(); renderCrew(); renderRail(); renderDock(); renderFloor();
}
/* The story's first beat: Maya's drink is "too sweet", the crew's code for a running count of +16 at her table.
   Her count holds at 16 until you sit down, because a table with a live signal is not dealt in the background. */
const OPEN_HANDS = 4;
// Jack has watched this shoe from the shuffle: 104 cards are out, mostly small ones, and he remembers every one.
function rigOpener(t) {
  freshShoe(t);
  const pickOut = (test, n) => { const out = []; for (let i = t.shoe.length - 1; i >= 0 && out.length < n; i--) if (test(E.val(t.shoe[i].r))) out.push(...t.shoe.splice(i, 1)); return out; };
  const gone = [...pickOut(v => v >= 2 && v <= 6, 54), ...pickOut(v => v >= 7 && v <= 9, 20), ...pickOut(v => v >= 10, 30)];
  gone.forEach(c => { t.rc += E.hilo(c.r); t.mem[E.val(c.r)]++; });
  t.watched = true;
  t.seats = t.seats.map((x, i) => i === 3 ? x : null); // an empty table at midnight: just Jack and the dealer
}
/* The opening is stacked: Jack is meant to win big here, so Severo notices him. The cards are only reordered,
   never added, so the memory panel and the odds stay true to what is left in the shoe. Draw order: you, dealer up, you, dealer hole, then hits. */
const OPEN_STACK = [
  [11, 6, 10, 10, 10, 10],     // blackjack
  [10, 5, 10, 10, 10, 10],     // 20 against a 5; the dealer busts
  [6, 6, 5, 10, 10, 10, 10],   // 11 against a 6: double to 21, the dealer busts
  [11, 9, 10, 7, 10, 10]       // blackjack
];
function stackOpener(t) {
  const want = OPEN_STACK[Math.min(S.openN, OPEN_STACK.length - 1)], top = [];
  for (const v of want) { const k = t.shoe.findIndex(c => E.val(c.r) === v); if (k >= 0) top.push(...t.shoe.splice(k, 1)); }
  t.shoe.push(...top.reverse()); // the shoe deals from the end
}
function startOpener() {
  S.stage = 'opener'; S.openN = 0; S.openStart = S.bank;
  rigOpener(tables[0]); at = 0; refund(); rebet(); save(); render();
  dialog([
    { who: YOU, name: 'Jack', kick: 'La Perla · 1:12 AM', text: `Plus ${tables[0].rc}, about ${E.decksLeft(tables[0].shoe.length)} decks left: a true count of plus ${tc()}. I've never seen a shoe this rich.` },
    { who: VERA, name: VERA.n, kick: 'A memory', text: '“When the shoe turns, Jackie, you bet the number.”', btn: 'Bet the number' }
  ], () => countHelp(() => { rebet(); render(); setTimeout(() => tour('bet', [
    { sel: '.stat:not(.debt):not(.heat), .ticker', t: 'Your bankroll', x: 'Every chip you win or lose lands here. Severo will be watching this number too.' },
    { sel: '.prime', t: 'The count', x: 'Higher is better for you. This card turns the count into one number to bet. Tap How it works any time.' },
    { sel: '.memory', t: 'Your memory', x: 'Every card still in the shoe, by rank. Green means more than a fresh shoe would have. Tens and aces are what you want.' },
    { sel: '.spot.main', t: 'Your bet', x: 'Grandpa\'s number is already down. Tap a chip below, then tap here to add it. Clear takes it back.' },
    { sel: '#rack', t: 'Chips', x: 'Pick a chip size. The ×2 button doubles your bet in one tap.' },
    { sel: '[data-a=deal]', t: 'Deal', x: 'Tap Deal.', wait: () => phase !== 'bet' }
  ]), 300); }));
}
/* Counting, in three plain steps. Shown once before the first bet, and any time from the count card. */
function countHelp(after) {
  dialog([
    { who: VERA, name: VERA.n, kick: 'Counting · 1 of 3', text: 'Watch each card that comes out.\nSmall card, 2 to 6: add 1.\nBig card, 10, face or ace: take 1 away.\n7, 8, 9: do nothing.\nThe total is the count.' },
    { who: VERA, name: VERA.n, kick: 'Counting · 2 of 3', text: 'A high count means the small cards are gone and the big ones are still waiting. Big cards give you blackjacks and make the dealer bust.\nCount up: bet more. Count down or zero: bet the minimum.' },
    { who: VERA, name: VERA.n, kick: 'Counting · 3 of 3', text: 'More decks left waters it down, so split the count across them: count ÷ decks left = true count.\nPlus 12 with 4 decks left is true plus 3.\nYou never have to do the math on Full assist: the bet is shown for you.', btn: 'Got it' }
  ], after || null);
}
function openerTick() {
  S.openN++; save();
  if (S.openN < OPEN_HANDS) return;
  setTimeout(kidnap, 900);
}
function kidnap() {
  const won = S.bank + S.bets.main + S.bets.pp + S.bets.t3 - S.openStart;
  refund();
  storySeq([
    [PIT, `Señor. Leave the chips. The owner would like to buy you a drink.`],
    [null, won > 0 ? `Up ${fmt(won)} in four hands. At La Perla, that gets noticed.` : `His bet jumped the second the shoe turned. That gets noticed.`],
    [null, `A van. A hood over his head. Then an office that smells of cigars, and a heavy man eating dinner alone.`, 'office'],
    [BOSS, `People who beat my tables, I find. I don't eat with them. Show me what you did before you stood up.`],
    [null, `Jack taps the desk twice with two fingers, the way he always has. Severo slides over a photo: two young men at a card table. One of them is Walt.`],
    [BOSS, `Tap, tap, and he walked out with my money. Twenty years we were partners. Then he left, and took a little black book with him.`],
    [YOU, `He was my grandfather. He died in April.`],
    [BOSS, `Then you owe me what he owes me. Casinos all over Mexico ate my family alive after he left. You'll take it back for me, at their tables, with my crew.`],
    [YOU, `And if I say no?`],
    [BOSS, `Then the sea was rough the week you visited. Here's $25,000. Make it a quarter of a million at La Perla.`],
    [null, `Before dawn, three people wait at the bar.`, 'perla'],
    [CREW[0], `Maya. I pour the drinks.`], [CREW[1], `Theo. Eleven years a dealer.`], [CREW[2], `Priya. Math degree. Bad brother.`],
    [YOU, `Sit at a table each and keep the count. No hand signals: you talk. I'll teach you the words.`]
  ], null, 'The owner', 'La Perla', () => {
    S.stage = 'train'; S.bank = 25000; S.night = freshNight(); learn('partner'); R = null; banner = '';
    freshShoe(tables[0]); seatPlayers(tables[0], [...NPCS].sort(() => Math.random() - 0.5));
    rebet(); save(); render(); setTimeout(openerSignal, 300);
  });
}
// The first real call: Maya's shoe is dealt deep and the small cards are gone. The cards are real, so every
// odd on the panel is the true chance from what is left in that shoe.
function rigHot(t) {
  freshShoe(t);
  const left = { lo: 14, mid: 34, hi: 50 }, have = { lo: 0, mid: 0, hi: 0 }, keep = [], gone = [];
  const band = c => { const v = E.val(c.r); return v <= 6 ? 'lo' : v <= 9 ? 'mid' : 'hi'; };
  for (const c of t.shoe.sort(() => Math.random() - 0.5)) { const b = band(c); if (have[b] < left[b]) { have[b]++; keep.push(c); } else gone.push(c); }
  t.shoe = keep; gone.forEach(c => { t.rc += E.hilo(c.r); t.mem[E.val(c.r)]++; });
  t.watched = true; t.due = 0;
  t.seats = t.seats.map((x, i) => x && x.crew ? x : null); // just Maya: more hands for you before the cut card
}
function openerSignal() {
  const t = tables[1]; if (!t || !t.host) return;
  rigHot(t);
  S.opener = true;
  signal(t, `This place is off the chart tonight.`);
  setTimeout(() => dialog([
    { who: YOU, name: 'Jack', kick: `${t.name} · ${t.host.short}`, text: `Maya: “off the chart”. Plus ${t.rc}, ${E.decksLeft(t.shoe.length)} decks left: true plus ${tcOf(t)}. She's been feeding me every card, so I know exactly what's left.` },
    { who: VERA, name: VERA.n, kick: 'A memory', text: '“Good shoe, you sit down. Bad shoe, you get up.”', btn: 'Walk over' }
  ], () => setTimeout(() => { showLesson(() => tour('call', [
    { sel: '.card2.signal .btn', t: 'A call', x: 'Maya\'s call shows here. Tap Switch to sit at her table.', wait: () => at !== 0 }
  ])); }, 200)), 700);
}

/* the money at the bottom: what a hand made or cost, big and bright */
function tally(n, label) {
  const el = $('#tkd'); if (!el || !n) return;
  el.textContent = (n > 0 ? '+' : '') + fmt(n);
  el.title = label;
  el.className = 'tk-d ' + (n > 0 ? 'win' : 'loss');
  void el.offsetWidth; el.classList.add('tkhit');
}
function renderTicker() {
  if (!S) return;
  $('#tkbank').textContent = fmt(S.bank);
  const n = S.night.net;
  $('#tkn').textContent = `Tonight ${n > 0 ? '+' : ''}${fmt(n)}`;
}
setInterval(() => { if (S && tables.length && !document.hidden) tickTables(); }, 400);

/* ---------- table talk ---------- */
function addChat(p, text, cls = '', where = '') {
  chat.push({ p, text, cls, where });
  if (chat.length > 40) chat.shift();
  const log = $('#log');
  if (log) { log.insertAdjacentHTML('beforeend', msgHTML(chat[chat.length - 1])); log.scrollTop = log.scrollHeight; }
}
const msgHTML = m => m.p ? `<div class="msg ${m.cls}" style="--sc:${m.p.c}">${avatar(m.p)}<div><b>${esc(m.p.short)}</b>${m.where ? ` <span class="lbl">· ${esc(m.where)}</span>` : ''}<div>${esc(m.text)}</div></div></div>` : `<div class="msg sys">${esc(m.text)}</div>`;
function bubbleAt(el, text, cls = '') {
  if (!el || RM && false) return;
  const r = el.getBoundingClientRect(), b = document.createElement('div');
  b.className = 'bubble ' + cls; b.textContent = text;
  b.style.left = Math.min(innerWidth - 90, Math.max(90, r.left + r.width / 2)) + 'px';
  b.style.top = (cls === 'dealer' ? r.bottom + 8 : r.top - 6) + 'px';
  fx.appendChild(b); setTimeout(() => b.remove(), 3500);
}
function say(i, text) {
  const s = T().seats[i]; if (!s) return;
  addChat(s.p, text);
  if (view === 'table') bubbleAt(document.querySelector(`.npc[data-seat="${i}"] .who`), text);
}
function dealerSay(text) {
  const d = stop().dealer;
  addChat({ ...d, short: d.n + ' (dealer)' }, text);
  if (view === 'table') bubbleAt($('#dtag'), text, 'dealer');
}
function veraSay(text) {
  const felt = $('#felt'); if (!felt) return;
  let w = $('#whisper'); if (!w) { w = document.createElement('div'); w.id = 'whisper'; w.className = 'whisper'; felt.appendChild(w); }
  w.innerHTML = `${avatar(VERA)}<span><b>Grandpa, in your head</b>${esc(text)}</span>`;
  w.classList.remove('on'); void w.offsetWidth; w.classList.add('on');
  clearTimeout(veraSay.h); veraSay.h = setTimeout(() => w.classList.remove('on'), 6500);
}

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
const callouts = [];
function draw(up = true) { const t = T(), c = { ...t.shoe.pop(), up }; if (up) { t.rc += E.hilo(c.r); t.mem[E.val(c.r)]++; callouts.push(c); } Snd.card(); return c; }
function announce() {
  if (!callouts.length) return;
  const list = callouts.splice(0);
  if (countVisible()) setTimeout(() => callout(list), RM ? 0 : 280);
}
function callout(list) {
  for (const c of list) {
    const el = document.querySelector(`[data-cid="${c.id}"]`); if (!el) continue;
    const r = el.getBoundingClientRect(), v = E.hilo(c.r), t = document.createElement('div');
    t.className = 'cval ' + (v > 0 ? 'p' : v < 0 ? 'm' : ''); t.textContent = v > 0 ? '+1' : v < 0 ? '−1' : '0';
    t.style.left = (r.left + r.width * 0.7) + 'px'; t.style.top = (r.top + 2) + 'px';
    fx.appendChild(t); setTimeout(() => t.remove(), 1250);
  }
}

/* ---------- rendering ---------- */
const SEATPOS = { 0: [91, 58], 1: [77, 30], 2: [62, 4], 4: [38, 4], 5: [23, 30], 6: [9, 58] }; // left %, bottom %
function theme() {
  const s = stop(), r = document.documentElement.style;
  r.setProperty('--felt', s.felt); r.setProperty('--acc', s.acc); r.setProperty('--accink', s.accink);
}
function renderTop() {
  const L = levelOf(S.xp), lo = need(L), hi = need(L + 1), p = 100 * (S.xp - lo) / (hi - lo);
  $('#lvl').textContent = L;
  $('#ring').style.setProperty('--p', p.toFixed(1));
  $('#xptxt').textContent = `Rank ${L} · ${S.xp - lo} / ${hi - lo} XP`;
  $('#xpbar').style.width = p + '%';
  $('#cname').textContent = stop().name;
  $('#debt').textContent = short(tut() ? TEST_GOAL : S.debt); $('#debtlbl').textContent = tut() ? 'The test' : S.debt ? 'Owed to boss' : 'Free';
  tweenBank();
  $('#heatbox').hidden = !stop().heat;
  $('#heattxt').textContent = S.heat >= 70 ? 'Heat: watched' : 'Heat';
  $('#heatbar').style.width = Math.min(100, S.heat) + '%';
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === S.mode));
  $$('[data-speed]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.speed === S.opts.speed));
  $('#spdbtn').textContent = S.opts.speed + 'x';
  $('#mute').innerHTML = S.opts.sound
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  $('#mute').setAttribute('aria-label', S.opts.sound ? 'Mute sound' : 'Turn sound on');
}
const countLine = t => `${codeWord(t.rc)} (${sgn(t.rc)})`;
const betLine = t => `Bet ${fmt(kellyBet(tcOf(t)))}`;
function tableStatus(t) {
  const left = Math.ceil((t.shufUntil - Date.now()) / 1000);
  if (t.shufUntil && left > 0) return `<span class="shuf">Shuffling · ${left}s</span>`;
  if (t.benched) return `<span class="cold">${t.host ? esc(t.host.short) + ' is' : ''} benched tonight</span>`;
  const v = tcOf(t);
  return `<span class="${v >= HOT ? 'hot' : v < 0 ? 'cold' : ''}">${countLine(t)} · ${betLine(t)}</span>`;
}

function renderCrew() {
  const idle = phase === 'bet' && !busy, fl = view === 'floor', sig = tables.some(t => t.sig && t !== T());
  const floorBtn = `<button class="tm floorbtn${sig && !fl ? ' sig' : ''}" data-a="${fl ? 'table' : 'floor'}"><span class="av ficon">${fl ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="8" height="7" rx="3"/><rect x="13" y="4" width="8" height="7" rx="3"/><rect x="3" y="14" width="8" height="7" rx="3"/><rect x="13" y="14" width="8" height="7" rx="3"/></svg>'}</span><span class="nm">${fl ? 'Table' : 'Floor'}</span><span class="st">${fl ? esc(T().name) : sig ? 'Signal!' : S.prog[0].done ? 'tables · slots · more' : '6 tables'}</span></button>`;
  // every table, so you can switch from the table view in one tap
  const anySig = tables.some(t => t.sig);
  const ff = signalsOn() ? `<button class="tm ffbtn" data-a="ff"${idle && !anySig ? '' : ' disabled'} aria-label="Fast-forward until a table signals"><span class="av ficon"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5l9 7-9 7zM12 5l9 7-9 7z"/></svg></span><span class="nm">Skip</span><span class="st">${anySig ? 'a call is waiting' : 'to a signal'}</span></button>` : '';
  $('#crew').hidden = S.stage === 'opener'; // Jack doesn't know the crew yet
  $('#crew').innerHTML = floorBtn + ff + tables.map(t => {
    const here = t === T(), lock = S.stage === 'opener', h = t.host;
    const pic = h ? avatar(h) : '<span class="av openav"></span>';
    return `<button class="tm${here ? ' here' : ''}${t.sig && !here ? ' sig' : ''}" style="--sc:${h ? h.c : 'var(--acc)'}" data-join="${t.k}"${here || !idle || lock ? ' disabled' : ''} aria-label="${esc(t.name)}${h ? ', ' + esc(h.short) : ', open seat'}">${pic}<span class="nm">${h ? esc(h.short) + ' ' : ''}T${t.k + 1}${here ? ' · you' : ''}</span><span class="st">${tableStatus(t)}</span></button>`;
  }).join('');
}
const FSEAT = [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 6 * Math.PI; return [(100 + 74 * Math.cos(a)) / 2, (14 + 84 * Math.sin(a)) / 1.2]; });
const mini = cards => cards && cards.length ? `<span class="mc2">${cards.map(c => `<i class="${E.red(c.s) ? 'r' : ''}">${c.r}${c.s}</i>`).join('')}</span>` : '';
const tableHands = t => {
  if (t === T() && R) {
    const seats = {};
    for (const i in R.npc) seats[i] = R.npc[i].hands[0].cards;
    seats[3] = R.hands[0].cards;
    return { dealer: R.dealer, seats };
  }
  return t.snap ? { dealer: t.snap.dealer, seats: t.snap.seats } : { dealer: [], seats: {} };
};
function renderFloor() {
  const el = $('#floor'); if (!el || view !== 'floor') return;
  const idle = phase === 'bet' && !busy, lock = S.stage === 'opener', keep = 25000;
  const pods = tables.map(t => {
    const here = t === T(), v = tcOf(t), left = Math.ceil((t.shufUntil - Date.now()) / 1000), shuf = t.shufUntil && left > 0;
    const seats = t.seats.map((st, i) => {
      const [x, y] = FSEAT[i];
      const hand = tableHands(t).seats[i];
      if (i === 3 && here) return `<span class="fs you" style="left:${x}%;top:${y}%">${avatar(YOU)}${mini(hand)}</span>`;
      if (!st || i === 3) return `<span class="fs empty" style="left:${x}%;top:${y}%"></span>`;
      return `<span class="fs${st.crew ? ' crewm' : ''}" style="left:${x}%;top:${y}%;--sc:${st.p.c}">${avatar(st.p)}${mini(hand)}</span>`;
    }).join('');
    const tag = here ? 'You\'re here' : shuf ? `Shuffling ${left}s` : t.sig ? 'Signal!' : t.host ? t.host.short : 'Open seat';
    return `<button class="ft${here ? ' here' : ''}${t.sig && !here ? ' sig' : ''}${v >= HOT && !shuf ? ' hot' : ''}" data-join="${t.k}"${here || !idle || (lock && t.k) ? ' disabled' : ''} style="--sc:${t.host ? t.host.c : 'var(--acc)'}">
      <span class="fhead"><b>Table ${t.k + 1}</b><span class="ftag">${esc(tag)}</span></span>
      <span class="ftab"><svg viewBox="0 0 200 120" aria-hidden="true"><path d="M8 14H192A92 98 0 0 1 8 14Z" fill="var(--felt)" stroke="#5a3d2b" stroke-width="7"/><path d="M40 14A60 62 0 0 0 160 14" fill="none" stroke="#ffffff30" stroke-width="1.5"/><rect x="88" y="16" width="24" height="10" rx="2" fill="#ffffffaa"/></svg><span class="fs dealer" style="left:50%;top:2%">${avatar(stop().dealer)}${mini(tableHands(t).dealer)}</span>${seats}</span>
      <span class="fcount">${shuf ? 'Count resets to 0' : `<b>${codeWord(t.rc)} (${sgn(t.rc)})</b> · TC ${sgn(v)}`}</span>
      <span class="fbet">${shuf ? '—' : `Bet ${fmt(kellyBet(v))}`}<i>${shuf ? '' : edgeAt(v) > 0 ? ` · edge +${edgeAt(v)}%` : ' · no edge'}</i></span>
    </button>`;
  }).join('');
  const spare = Math.max(0, Math.min(S.debt, Math.floor(S.bank - keep)));
  el.innerHTML = `<div class="fbar"><div><span class="kick">Casino floor · ${esc(stop().name)}</span><span class="lbl">${lock ? 'Learn the count at your own table first.' : 'Tap a table to sit. Every count and best bet is live.'}</span></div>${tut() ? `<div class="debtbox"><span class="lbl">The test</span><b>${fmt(TEST_GOAL)}</b></div>` : `<div class="debtbox"><span class="lbl">${S.debt ? 'Owed to Don Severo' : 'Paid in full'}</span><b>${fmt(S.debt)}</b><button class="btn primary sm" data-a="pay"${spare > 0 && idle ? '' : ' disabled'} title="Pays what you have above a ${fmt(keep)} bankroll">Pay ${fmt(spare)}</button></div>`}</div><div class="pods">${pods}</div>`;
}

function renderFeltTop() {
  const t = T(), left = Math.ceil((t.shufUntil - Date.now()) / 1000);
  $('#fl').innerHTML = `<span class="pill${t.host ? ' seat' : ''}"${t.host ? ` style="background:${t.host.c}"` : ''}>${esc(t.name)}${t.host ? ' · ' + esc(t.host.short) : ''}</span><span class="pill">${countLine(t)} · TC ${sgn(tc())}</span>`;
  $('#shoetxt').innerHTML = t.shufUntil && left > 0 ? `<span class="shuf">Shuffling · ${left}s</span>` : `${deckOf(t) === 2 ? 'Double deck' : deckOf(t) + '-deck shoe'} · ${E.decksLeft(t.shoe.length)} left · ${roundsLeft(t)} round${roundsLeft(t) === 1 ? '' : 's'} to the shuffle`;
  $('#shoem').style.width = (100 * t.shoe.length / t.size) + '%';
  $('#cutm').style.left = (100 * cutOf(t) / t.size) + '%';
  $('#cpill').innerHTML = '';
}

function renderTable() {
  const t = T(), d = stop().dealer;
  $('#dtag').innerHTML = avatar(d) + esc(d.n);
  const dc = R ? R.dealer : [];
  $('#dealer').innerHTML = dc.map(x => cardHTML(x)).join('');
  const dt = $('#dtot');
  if (dc.length) { const vis = dc.filter(x => x.up); dt.hidden = false; dt.textContent = vis.length < dc.length ? `Shows ${vis[0].r === 'A' ? 'A' : E.total(vis).t}` : (E.total(dc).t > 21 ? `Bust (${E.total(dc).t})` : (E.isBJ(dc) ? 'Blackjack' : totalTxt(dc))); } else dt.hidden = true;
  $('#banner').textContent = banner;
  const resTag = h => {
    if (!h.res) return '';
    const m = { win: ['win', `Win ${fmt(h.pay - h.bet)}`], bj: ['win', `Blackjack ${fmt(h.pay - h.bet)}`], push: ['push', 'Push'], lose: ['lose', 'Lose'], bust: ['lose', 'Bust'], surr: ['lose', `Surrender`] }[h.res];
    return m ? `<span class="res ${m[0]}">${m[1]}</span>` : '';
  };
  // the other players
  let seats = '';
  for (const i of [0, 1, 2, 4, 5, 6]) {
    const s = t.seats[i], [l, b] = SEATPOS[i];
    if (!s) { seats += `<div class="npc empty" data-seat="${i}" style="left:${l}%;bottom:${b}%"><div class="who"><span class="av" style="--sc:#0000"></span></div></div>`; continue; }
    const st = R && R.npc[i], h = st && st.hands[0];
    const res = h && h.res ? `<span class="res ${h.res === 'win' || h.res === 'bj' ? 'win' : h.res === 'push' ? 'push' : 'lose'}">${{ win: 'Win', bj: 'BJ', push: 'Push', lose: 'Lose', bust: 'Bust' }[h.res]}</span>` : '';
    const bet = h ? h.bet : s.bet;
    seats += `<div class="npc${R && R.turn === i ? ' turn' : ''}${s.crew ? ' crewm' : ''}" data-seat="${i}" style="left:${l}%;bottom:${b}%;--sc:${s.p.c}"><div class="cards">${h ? h.cards.map(x => cardHTML(x)).join('') : ''}</div><div class="bet">${chipHTML(topChip(bet), 'mini')}${fmt(bet)} ${res}</div><div class="who">${avatar(s.p)}<span>${esc(s.p.short)}</span></div></div>`;
  }
  $('#mid').innerHTML = `<div class="banner" id="banner" aria-live="polite">${esc(banner)}</div>` + seats;
  $('#hands').innerHTML = R ? R.hands.map((h, i) => `<div class="hand${phase === 'play' && i === R.active && R.hands.length > 1 ? ' on' : ''}"><div class="cards">${h.cards.map(x => cardHTML(x)).join('')}</div><div class="hmeta"><span class="tot">${E.isBJ(h.cards) && R.hands.length === 1 ? 'Blackjack' : totalTxt(h.cards)}</span>${R.hands.length > 1 || h.dbl ? `<span class="tot">${fmt(h.bet)}</span>` : ''}${resTag(h)}</div></div>`).join('') : '';
  const amts = phase === 'bet' ? S.bets : { main: R.hands.reduce((a, h) => a + h.bet, 0), pp: R.pp, t3: R.t3 };
  $$('.spot').forEach(b => {
    const k = b.dataset.spot, a = amts[k];
    b.disabled = phase !== 'bet';
    const r = R && phase !== 'bet' && R.side[k] ? R.side[k] : null;
    const shown = r && r.win ? (r.shown != null ? r.shown : r.win) : a;
    b.querySelector('.amt').innerHTML = shown ? chipHTML(topChip(shown), 'mini') + `<span class="ct">${fmt(shown)}</span>` : '';
    b.classList.toggle('hitw', !!(r && r.win));
    const ws = b.querySelector('.wstack'); if (ws && !(r && r.win)) ws.remove();
    b.querySelector('.sres').textContent = r ? (r.win ? `${r.txt} +${fmt(r.win - R[k])}` : r.txt) : '';
  });
}

const betTarget = () => S.stage === 'opener' ? Math.floor(kellyBet(tc()) / 100) * 100 : kellyBet(tc());
const curBet = () => phase === 'bet' ? S.bets.main : R ? R.hands[0].bet / (R.hands[0].dbl ? 2 : 1) : 0;
const atCrew = () => !!T().host;
const cold = () => atCrew() && tc() < 1;
const mustBet = () => drill() && phase === 'bet' && !cold() && S.bets.main !== betTarget();
const mustWalk = () => drill() && phase === 'bet' && cold();
const waitSignal = () => tut() && !exam() && S.stage !== 'opener' && curLesson().hot && !atCrew();
function betCall() {
  const tg = betTarget(), cur = curBet();
  if (cold()) return { cls: 'down', txt: '▼ Count\'s gone. Walk.' };
  if (phase !== 'bet' || !cur) return { cls: '', txt: `Next bet ${fmt(tg)}` };
  if (cur < tg) return { cls: 'up', txt: `▲ Raise to ${fmt(tg)}` };
  if (cur > tg) return { cls: 'down', txt: `▼ Lower to ${fmt(tg)}` };
  return { cls: '', txt: `Hold ${fmt(tg)}` };
}
function tip() {
  if (shuffling(T())) return 'Shuffle. Count goes back to 0.';
  if (phase === 'ins') return 'Insure only at true +3 or more.';
  if (phase === 'play') return S.mode === 'pro' && !tut() ? 'No help. Play the book.' : 'Play the glowing move.';
  if (S.backed === S.stop) return 'They made us. Disguise, or move on.';
  if (mustWalk()) return 'The count dropped. Walk.';
  if (waitSignal()) return 'Watch the crew. Wait for a signal.';
  if (mustBet()) return `Bet ${fmt(betTarget())}.`;
  if (exam()) return 'Count in your head.';
  if (S.heat >= 70) return 'The pit is watching. Flat-bet a while.';
  return 'Deal when ready.';
}
function unseen() { const u = [...T().shoe]; if (R && R.dealer[1] && !R.dealer[1].up) u.push(R.dealer[1]); return u; }
/* Photographic memory: you know exactly which cards you have seen come out of this shoe. Cards dealt before you sat down
   you never saw: you only know how many there were and, from the crew's signal, their running count. So the odds use
   your exact memory plus the most likely mix for the cards you missed, never the real order of the shoe. */
function memComp() {
  const t = T(), D = deckOf(t);
  if (fullMemory(t)) { const u = unseen(), cm = E.comp(u); return { cm, seenN: t.size - u.length, missN: 0, full: true }; }
  const m = t.mem || Array(12).fill(0), grp = v => v <= 6 ? 'L' : v >= 10 ? 'H' : 'N';
  const avail = Array(12).fill(0);
  for (let v = 2; v <= 11; v++) avail[v] = Math.max(0, (v === 10 ? 16 : 4) * D - m[v]);
  const seenN = m.reduce((a, b) => a + b, 0), seenRc = m.reduce((a, c, v) => a + (v < 2 ? 0 : v <= 6 ? c : v >= 10 ? -c : 0), 0);
  const hole = R && R.dealer[1] && !R.dealer[1].up ? 1 : 0;
  const missN = Math.max(0, t.size - t.shoe.length - hole - seenN), missRc = t.rc - seenRc;
  const tot = { L: 0, N: 0, H: 0 }; for (let v = 2; v <= 11; v++) tot[grp(v)] += avail[v];
  const all = tot.L + tot.N + tot.H || 1, cl = (x, hi) => Math.max(0, Math.min(hi, x));
  let N = missN * tot.N / all, L = cl((missN - N + missRc) / 2, tot.L), H = cl((missN - N - missRc) / 2, tot.H);
  N = cl(missN - L - H, tot.N);
  const take = { L, N, H };
  return { cm: avail.map((x, v) => v < 2 ? 0 : tot[grp(v)] ? x - take[grp(v)] * x / tot[grp(v)] : 0), seenN, missN };
}
// what is left in the shoe, card by card, as Jack remembers it
function memoryHTML() {
  const M = memComp(), cm = M.cm, n = cm.reduce((a, b) => a + b, 0) || 1, D = deckOf(T());
  const cells = [11, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => { const left = cm[v], full = (v === 10 ? 16 : 4) * D, r = left / n / (full / (52 * D)); return `<div class="mc ${r > 1.15 ? 'rich' : r < 0.85 ? 'thin' : ''}"><b>${v === 11 ? 'A' : v === 10 ? '10' : v}</b><span>${M.full ? Math.round(left) : '~' + Math.round(left)}</span></div>`; }).join('');
  return `<div class="card2 memory"><span class="kick">Card memory · ${M.full ? 'every card' : 'what you saw'}</span><div class="mgrid2">${cells}</div><span class="lbl">Cards left of each rank. Green: more than a fresh shoe. Red: fewer.</span></div>`;
}
// the exact chance of each move, from the cards Jack remembers
function moveOddsHTML() {
  const h = R && R.hands[R.active]; if (!h || phase !== 'play') return '';
  const cm = memComp().cm, n = cm.reduce((a, b) => a + b, 0); if (!n) return '';
  const dl = E.dealerOdds(R.dealer[0].r, cm, stop().h17);
  const vs = pt => { if (pt > 21) return { w: 0, p: 0, l: 1 }; let w = dl.bust, p = 0; for (const d of [17, 18, 19, 20, 21]) { if (d < pt) w += dl[d]; else if (d === pt) p += dl[d]; } return { w, p, l: Math.max(0, 1 - w - p) }; };
  const st = vs(E.total(h.cards).t);
  let hw = 0, hp = 0, hb = 0;
  for (let v = 2; v <= 11; v++) { if (!cm[v]) continue; const q = cm[v] / n, t = E.total([...h.cards, { r: v === 11 ? 'A' : String(v), s: '♠' }]).t, o = vs(t); hw += q * o.w; hp += q * o.p; if (t > 21) hb += q; }
  const ev = (w, l) => { const e = Math.round((w - l) * 100); return (e > 0 ? '+' : '') + e + '¢'; };
  const row = (k, w, p, note) => `<div class="mrow"><span>${k}</span><b>${pct(w)}</b><i>${note}</i></div>`;
  const hl = Math.max(0, 1 - hw - hp);
  return `<div class="card2 moveodds${S.stage === 'opener' ? ' keep' : ''}"><span class="kick">Your odds this hand</span>${row('Stand', st.w, st.p, `win · ${ev(st.w, st.l)} per $1`)}${row('Hit (one card)', hw, hp, `win · bust ${pct(hb)}`)}${h.cards.length === 2 ? row('Double', hw, hp, `win · ${ev(2 * hw, 2 * hl)} per $1`) : ''}<span class="lbl">Exact, from every card you remember.</span></div>`;
}
function oddsHTML() {
  const M = memComp(), cm = M.cm, n = cm.reduce((a, b) => a + b, 0) || 1;
  const ta = (cm[10] + cm[11]) / n, sm = (cm[2] + cm[3] + cm[4] + cm[5] + cm[6]) / n;
  const bj = n > 1 ? 2 * (cm[11] / n) * (cm[10] / (n - 1)) : 0;
  const row = (name, v, base, note) => `<div class="orow"><span>${name}</span><b>${pct(v)}</b><div class="bar2"><i style="width:${Math.min(100, v * 100 / Math.max(base * 2, v))}%"></i></div><span class="lbl" style="grid-column:span 2">${note}</span></div>`;
  let rows = row('Tens and Aces left', ta, 20 / 52, `about ${Math.round(cm[10] + cm[11])} of ${Math.round(n)} cards · fresh shoe 38.5%`);
  const h = phase === 'play' && R && R.hands[R.active];
  if (h) {
    const bust = E.bustIfHit(h.cards, cm), dl = E.dealerOdds(R.dealer[0].r, cm, stop().h17);
    rows += row('You bust if you hit', bust, 0.5, `from the ${Math.round(n)} cards you haven't seen`);
    rows += row(`Dealer busts with ${R.dealer[0].r} up`, dl.bust, 0.3, 'drawing from this shoe');
  } else {
    rows += row('Small cards left (2–6)', sm, 20 / 52, `fresh shoe 38.5%`);
    rows += row('Blackjack next hand', bj, 0.0475, 'fresh shoe about 4.7%');
  }
  if (!h && skill('sides') && n > 1) { let pp = 0; for (let v = 2; v <= 11; v++) { const per = v === 10 ? 4 : 1; for (let k = 0; k < per; k++) { const c = cm[v] / per; pp += (c / n) * Math.max(0, c - 1) / (n - 1); } } rows += row('Perfect Pairs hits', pp, 0.06, 'skill: side-bet sense'); }
  rows += `<span class="lbl">${M.full ? `Every card is known: ${M.seenN} out, ${Math.round(n)} left.` : `You remember all ${M.seenN} cards you've seen from this shoe.${M.missN ? ` ${M.missN} came out before you sat: you only know their count.` : ''}`}</span>`;
  return `<div class="card2 odds"><span class="kick">Your memory · this shoe</span>${rows}</div>`;
}
function goalHTML(i) {
  const g = STOPS[i].goal, p = S.prog[i], out = [];
  if (g.lessons) out.push([`Training`, Math.min(S.tut, g.lessons), g.lessons, `${Math.min(S.tut, g.lessons)} / ${g.lessons}`]);
  if (g.bank) out.push([`Turn ${fmt(25000)} into ${fmt(g.bank)}`, Math.max(0, S.bank - 25000), g.bank - 25000, `${short(S.bank)} / ${short(g.bank)}`]);
  if (g.profit) out.push(['Take ' + fmt(g.profit) + ' from the house', Math.max(0, p.profit), g.profit, fmt(Math.max(0, Math.floor(p.profit))) + ' / ' + fmt(g.profit)]);
  if (g.book) out.push([`${g.book} book moves`, p.book, g.book, `${Math.min(p.book, g.book)} / ${g.book}`]);
  if (g.hands) out.push([`Play ${g.hands} hands`, p.hands || 0, g.hands, `${Math.min(p.hands || 0, g.hands)} / ${g.hands}`]);
  return out.map(([t, v, n, txt]) => `<div class="goal"><div class="row2"><span>${t}</span><b>${txt}</b></div><div class="bar2"><i style="width:${Math.min(100, 100 * v / n)}%"></i></div></div>`).join('');
}
const sayLine = (rcv, mark) => lineFor(rcv).replace(/\{(.+?)\}/, mark ? '<mark>$1</mark>' : '$1');
function maybePlayTour() {
  if (S.stage !== 'opener' || phase !== 'play' || busy || seenTour('play') || tourQ || dlgOpen()) return;
  tour('play', [
    { sel: '.moveodds', t: 'Your odds', x: 'Because you remember every card, these are exact: your chance to win if you stand, hit or double right now.' },
    { sel: '#bar', t: 'Your move', x: 'Hit, Stand, Double, Split. The glowing button is the book move, the one with the best odds. Play it.' }
  ]);
}
function renderRail() {
  const cv = countVisible(), t0 = tc(), ed = edgeAt(t0), open = $('#rail').classList.contains('open');
  const more = `<button class="link howbtn" data-a="howcount">How it works</button><button class="link morebtn" data-a="rail">${open ? 'Close' : 'Odds & talk'}</button>`;
  let html = '';
  const sg = tables.findIndex((t, i) => t.sig && i !== at);
  if (sg >= 0) {
    const t = tables[sg], src = t.host || VERA;
    const q = t.host ? (t.sig.line ? t.sig.line.replace(/sweet/i, m => assist() ? `<mark>${m}</mark>` : m) : sayLine(t.sig.rc, assist())) : `${codeWord(t.sig.rc)} (${sgn(t.sig.rc)}). Bet ${fmt(kellyBet(tcOf(t)))} there.`;
    html += `<div class="card2 signal" style="--sc:${src.c}"><div class="sh">${avatar(src)}<div><span class="lbl">${esc(src.short)} · ${esc(t.name)}</span><q>${q}</q></div></div><button class="btn primary book" data-join="${sg}"${phase === 'bet' && !busy ? '' : ' disabled'}>Switch to ${esc(t.name)}</button></div>`;
  }
  if (cv) {
    const bc = betCall();
    html += `<div class="card2 prime${S.stage === 'opener' && phase === 'play' ? ' quiet' : ''}"><div class="cw"><span class="word">${sgn(T().rc)} ${codeWord(T().rc)}</span>${more}</div><div class="chips3"><div><b>${sgn(t0)}</b><span>True count</span></div><div><b class="edge ${ed > 0 ? 'pos' : 'neg'}">${ed > 0 ? `+${ed}%` : ed === 0 ? '0%' : `${-ed}%`}</b><span>${ed > 0 ? 'Your edge' : 'House edge'}</span></div><div><b>${E.decksLeft(T().shoe.length)}</b><span>Decks left</span></div></div><div class="betcall ${bc.cls}">${bc.txt}</div><span class="lbl">Best bet (Kelly): ${short(S.bank + S.bets.main + S.bets.pp + S.bets.t3)} × ${ed > 0 ? ed : 0}% ÷ 1.33${ed > 0 ? '' : ' → minimum'}</span></div>`;
    if (assist() || S.stage === 'opener') html += moveOddsHTML() + oddsHTML();
    if (S.mode !== 'pro' || S.stage === 'opener') html += memoryHTML();
    if (phase === 'ins' && skill('insure')) { const cm = memComp().cm, n = cm.reduce((a, b) => a + b, 0) || 1, p10 = cm[10] / n; html += `<div class="card2 moveodds"><span class="kick">Insurance sense</span><div class="mrow"><span>Dealer has blackjack</span><b>${pct(p10)}</b><i>${p10 > 1 / 3 ? 'take it' : 'skip it'}</i></div></div>`; }
  }
  if (S.stage === 'opener') html += `<div class="card2 lesson"><span class="kick">La Perla · hand ${Math.min(S.openN + 1, OPEN_HANDS)} of ${OPEN_HANDS}</span><h3>A shoe you watched from the shuffle</h3><span class="lbl">You remember every card that came out. Bet what the math says, play the move with the best odds.</span><div class="bar2"><i style="width:${100 * S.openN / OPEN_HANDS}%"></i></div></div>`;
  else if (tut()) {
    const L = curLesson();
    if (!L.hands) html += `<div class="card2"><span class="kick">Don Severo's test</span>${goalHTML(0)}<span class="lbl">Keep playing the calls, or end the night to skip ahead.</span></div>`;
    if (L.hands) html += `<div class="card2 lesson"><span class="kick">${exam() ? 'Final exam' : `Training ${S.tut + 1} of ${LESSONS.length}`}</span><h3>${L.t}</h3><div class="key">${L.k}</div><span class="lbl">${L.x}</span><div class="bar2"><i style="width:${100 * S.tutHands / L.hands}%"></i></div></div>`;
  } else html += `<div class="card2"><span class="kick">${esc(stop().name)}</span>${S.prog[S.stop].done ? '<span class="lbl">Mission complete. Play on, or open the map.</span>' : goalHTML(S.stop)}</div>`;
  if ((phase === 'play' || phase === 'ins') && assist() && !tut()) {
    const mv = phase === 'ins' ? (t0 >= 3 ? 'Insure' : 'No insurance') : NAMES[advice().move];
    html += `<div class="card2"><span class="lbl">Book move</span><div class="move">${mv}</div></div>`;
  } else if ((phase === 'play' || phase === 'ins') && S.mode === 'practice' && !tut()) {
    html += `<div class="card2">${R.hint ? `<span class="lbl">Book move</span><div class="move">${R.hint}</div>` : '<button class="link" data-a="hint">Show the book move</button>'}</div>`;
  }
  if (R && R.dec.length && (S.mode !== 'pro' || phase === 'bet')) {
    const bad = R.dec.filter(x => !x.ok), last = bad[bad.length - 1];
    html += last ? `<div class="card2 miss"><span class="lbl">Missed</span><div><b>${last.you}</b> → book says <b>${last.book}</b></div><span class="lbl">${last.why}</span></div>`
      : `<div class="card2 hit"><b>All book moves</b><span class="lbl">${R.dec.length} of ${R.dec.length}</span></div>`;
  }
  $('#rail').innerHTML = html;
  fitRail();
}
// The side panel always fits the screen: when it would overflow, the least important cards step aside.
function fitRail() {
  const rail = $('#rail'); if (!rail || innerWidth <= 900) return;
  const order = ['.memory', '.odds', '.card2.hit, .card2.miss', '.card2.lesson ~ .card2, .card2:last-child:not(.prime):not(.signal):not(.moveodds)'];
  for (const sel of order) {
    if (rail.scrollHeight <= rail.clientHeight + 1) return;
    const el = rail.querySelector(sel); if (el) el.remove();
  }
}
addEventListener('resize', () => { if (typeof S !== 'undefined' && S) fitRail(); });
function renderDock() {
  const c = stop(), t = T();
  $('#rack').innerHTML = c.chips.map(v => `<button class="chip" style="--c:${CHIP[v][0]};--t:${CHIP[v][1]}" data-chip="${v}" aria-pressed="${S.chip === v}" aria-label="${fmt(v)} chip"><span>${chipLabel(v)}</span></button>`).join('');
  $('#rack').hidden = phase !== 'bet' || S.backed === S.stop;
  const bar = $('#bar');
  if (view === 'floor') { $('#rack').hidden = true; bar.innerHTML = `<button class="btn act" data-a="table">Back to ${esc(T().name)}</button><button class="btn" data-a="endnight">End the night</button>`; return; }
  if (phase === 'bet') {
    if (S.backed === S.stop) { bar.innerHTML = `<button class="btn primary" data-a="disguise">Come back in a disguise (${fmt(c.min * 10)})</button><button class="btn" data-a="map">Leave town</button>`; return; }
    if (shuffling(t)) { bar.innerHTML = `<button class="btn act" disabled>Shuffling… ${Math.ceil((t.shufUntil - Date.now()) / 1000)}s</button>${atCrew() ? '<button class="btn" data-a="walk">Back to your seat</button>' : ''}`; return; }
    if (mustWalk()) { bar.innerHTML = `<button class="btn primary act" data-a="walk">Walk: the count's gone</button>`; return; }
    if (waitSignal()) { bar.innerHTML = `<button class="btn act${tables.some(t => t.sig) ? ' book' : ''}" data-a="floor">${tables.some(t => t.sig) ? 'Signal! Open the casino floor' : 'Waiting for a signal…'}</button>`; return; }
    const broke = S.bank + S.bets.main < c.min;
    // a table above your count is running hot: one tap to move there
    const sgI = tables.findIndex((x, i) => x.sig && i !== at), sgBtn = sgI >= 0 ? `<button class="btn primary book" data-join="${sgI}">Switch to ${esc(tables[sgI].name)} · true ${sgn(tcOf(tables[sgI]))}</button>` : '';
    if (!broke && mustBet()) { bar.innerHTML = `${sgBtn}<button class="btn primary act" data-a="setbet">Bet ${fmt(betTarget())} like Grandpa taught you</button>`; return; }
    bar.innerHTML = `${sgBtn}<button class="btn" data-a="clear"${S.bets.main + S.bets.pp + S.bets.t3 ? '' : ' disabled'}>Clear</button>${assist() && !tut() ? `<button class="btn" data-a="setbet">Bet ${fmt(betTarget())}</button>` : `<button class="btn" data-a="x2">×2</button>`}${broke ? `<button class="btn primary" data-a="stake">Call Don Severo</button>` : `<button class="btn primary act" data-a="deal"${busy ? ' disabled' : ''}>Deal <kbd>Enter</kbd></button>`}${atCrew() && !tut() ? `<button class="btn${cold() ? ' book' : ''}" data-a="walk">Walk</button>` : ''}`;
  } else if (phase === 'ins') {
    const hint = S.mode === 'coach' || tut();
    bar.innerHTML = `<button class="btn act${hint && tc() >= 3 ? ' book' : ''}" data-a="ins1"${tut() && tc() < 3 ? ' disabled' : ''}>Insure (${fmt(R.hands[0].bet / 2)})</button><button class="btn act${hint && tc() < 3 ? ' book' : ''}" data-a="ins0"${tut() && tc() >= 3 ? ' disabled' : ''}>No insurance</button>`;
  } else if (phase === 'play') {
    const o = opts(curHand()), a = S.mode === 'coach' || tut() ? advice() : null;
    const lock = tut() && a, b = (m, k, ok = true) => `<button class="btn act${a && a.move === m ? ' book' : ''}" data-m="${m}"${ok && !busy && !(lock && a.move !== m) ? '' : ' disabled'}>${NAMES[m]} <kbd>${k}</kbd></button>`;
    bar.innerHTML = b('H', 'H') + b('S', 'S') + b('D', 'D', o.canDouble) + b('P', 'P', o.canSplit) + (stop().surrender ? b('R', 'R', o.canSurrender) : '');
  } else bar.innerHTML = `<button class="btn act" disabled>${phase === 'others' ? 'Other players…' : 'Dealing…'}</button>`;
}
let view = 'table';
function render() { theme(); renderTop(); renderCrew(); const fl = view === 'floor'; document.body.classList.toggle('onfloor', fl); $('.tablewrap').hidden = fl; $('#floor').hidden = !fl; renderFloor(); renderFeltTop(); renderTable(); renderDock(); renderRail(); announce(); Music.update(); renderTicker(); maybePlayTour(); }

/* ---------- your hand ---------- */
function mkHand(bet) { return { cards: [], bet, done: false, res: '', pay: 0 }; }
function opts(h) {
  const two = h.cards.length === 2, pair = two && E.val(h.cards[0].r) === E.val(h.cards[1].r);
  return { canDouble: two && !h.splitAces && S.bank >= h.bet, canSplit: pair && R.hands.length < 4 && !h.splitAces && S.bank >= h.bet, canSurrender: stop().surrender && two && R.hands.length === 1 };
}
const curHand = () => R && phase === 'play' ? R.hands[R.active] : null;
const advice = () => { const h = curHand(); return h ? E.advise(h.cards, R.dealer[0].r, stop(), opts(h)) : null; };

/* ---------- betting ---------- */
function addBet(k) {
  if (phase !== 'bet' || busy || S.backed === S.stop) return;
  const c = stop(), v = S.chip, cap = k === 'main' ? c.max : c.side;
  if (S.bank < v) { toast('Not enough chips for that one.'); return; }
  if (S.bets[k] + v > cap) { toast(`The limit on that circle is ${fmt(cap)}.`); return; }
  S.bets[k] += v; S.bank -= v; Snd.chip(); save(); render();
}
function refund() { for (const k in S.bets) { S.bank += S.bets[k]; S.bets[k] = 0; } }
function clearBets() { refund(); save(); render(); }
function setBet(tg) { const add = tg - S.bets.main; if (S.bank < add) { toast('Not enough chips.'); return; } S.bank -= add; S.bets.main = tg; Snd.chip(); save(); render(); }
function doubleBets() {
  const c = stop(), sum = S.bets.main + S.bets.pp + S.bets.t3;
  if (!sum) return;
  if (S.bank < sum) { toast('Not enough chips to double.'); return; }
  if (S.bets.main * 2 > c.max || S.bets.pp * 2 > c.side || S.bets.t3 * 2 > c.side) { toast('Over the table limit.'); return; }
  for (const k in S.bets) S.bets[k] *= 2;
  S.bank -= sum; Snd.chip(); save(); render();
}
function rebet() {
  if (drill()) S.last = { main: betTarget(), pp: S.last.pp || 0, t3: S.last.t3 || 0 };
  const c = stop(), l = S.last, sum = l.main + l.pp + l.t3;
  if (S.bets.main + S.bets.pp + S.bets.t3 > 0) return;
  if (l.main < c.min || l.main > c.max || S.backed === S.stop) return;
  if (S.bank >= sum) { S.bets = { ...l }; S.bank -= sum; }
  else if (S.bank >= l.main) { S.bets = { main: l.main, pp: 0, t3: 0 }; S.bank -= l.main; }
}
function addHeat(n, why) {
  const s = stop(); if (!s.heat || n <= 0) return;
  const g = Math.round(n * s.heat * (has('valeria') ? 0.7 : 1) * (skill('cool') ? 0.8 : 1));
  if (g <= 0) return;
  S.heat = Math.min(100, S.heat + g);
  pop($('#heatbox'), `+${g} heat`, 'heat');
  if (why && S.heat >= 40) { addChat(PIT, why); toast(why); }
}

/* ---------- the round ---------- */
const occupied = () => [0, 1, 2, 3, 4, 5, 6].filter(i => i === 3 || T().seats[i]);
const handOf = i => i === 3 ? R.hands[0] : R.npc[i].hands[0];

async function deal() {
  if (phase !== 'bet' || busy || S.backed === S.stop || !$('#modal').hidden || dlgOpen() || !$('#map').hidden || !$('#title').hidden || view === 'floor') return;
  const c = stop(), t = T();
  if (shuffling(t)) return;
  if (S.bets.main < c.min) { banner = `Place at least ${fmt(c.min)} on the Bet circle.`; render(); return; }
  if (mustWalk()) { walkOut(true); return; }
  if (waitSignal()) { banner = 'Grandpa: wait for a signal from the crew.'; render(); return; }
  if (mustBet()) { banner = `Grandpa: bet ${fmt(betTarget())}, not ${fmt(S.bets.main)}.`; Snd.wrong(); render(); return; }
  if (t.shoe.length < cutOf(t)) { startShuffle(); return; }
  tables.forEach(x => { if (x !== t) x.due = Math.min(2, (x.due || 0) + 1); });
  busy = true;
  const ratio = S.bets.main / Math.max(c.min, S.prevBet);
  if (ratio >= 2) addHeat(10 * Math.log2(ratio), 'Pit boss: "Somebody\'s feeling lucky tonight."');
  if (S.bets.main >= 8 * c.min && S.bets.main > S.prevBet) { const n = t.seats.map((s, i) => s && !s.crew ? i : -1).filter(i => i >= 0); if (n.length) setTimeout(() => say(pick(n), pick(SAY.bigbet)), 400); }
  S.prevBet = S.bets.main;
  const tgt = betTarget(), betOK = Math.abs(S.bets.main - tgt) <= Math.max(stop().min, tgt * 0.1);
  R = { betOK, dealer: [], hands: [mkHand(S.bets.main)], active: 0, pp: S.bets.pp, t3: S.bets.t3, side: {}, dec: [], ins: 0, start: S.bank + S.bets.main + S.bets.pp + S.bets.t3, npc: {}, turn: -1 };
  t.seats.forEach((s, i) => { if (s && i !== 3) R.npc[i] = { hands: [mkHand(s.bet)] }; });
  S.last = { ...S.bets }; S.bets = { main: 0, pp: 0, t3: 0 };
  phase = 'deal'; banner = '';
  if (Math.random() < 0.3) dealerSay(pick(['No more bets.', 'Good luck, everybody.', 'Here we go.']));
  if (S.stage === 'opener' && t === tables[0]) stackOpener(t);
  const order = occupied();
  for (let pass = 0; pass < 2; pass++) {
    for (const i of order) { handOf(i).cards.push(draw()); render(); await wait(230); }
    R.dealer.push(draw(pass === 0)); render(); await wait(230);
  }
  sideBets();
  busy = false;
  if (R.dealer[0].r === 'A' && S.bank >= R.hands[0].bet / 2) { phase = 'ins'; dealerSay('Insurance, anyone?'); banner = E.isBJ(R.hands[0].cards) ? 'Blackjack! Even money?' : 'Insurance?'; render(); return; }
  await afterIns();
}
function startShuffle() {
  const t = T();
  if (shuffling(t)) return; // one shuffle per cut card
  t.shufUntil = Date.now() + SHUFFLE_MS; R = null; banner = 'Shuffle. The count starts over at 0.';
  dealerSay('Cut card. Shuffle up.'); Snd.shuffle(); setTimeout(() => Snd.shuffle(), 1200); setTimeout(() => Snd.shuffle(), 2600);
  if (tut() && !exam()) veraSay('Shuffle. Reset your count to zero.');
  render();
}
function sideBets() {
  const p = R.hands[0].cards, u = R.dealer[0];
  if (R.pp) { const r = E.perfectPairs(p[0], p[1]); R.side.pp = r ? { txt: `${r.name} ${r.pay}:1`, win: R.pp * (r.pay + 1) } : { txt: 'No pair', win: 0 }; S.bank += R.side.pp.win; }
  if (R.t3) { const r = E.twentyOnePlus3(p[0], p[1], u); R.side.t3 = r ? { txt: `${r.name} ${r.pay}:1`, win: R.t3 * (r.pay + 1) } : { txt: 'No hand', win: 0 }; S.bank += R.side.t3.win; }
  for (const k of ['pp', 't3']) if (R.side[k] && R.side[k].win) { const el = $(`.spot[data-spot=${k}]`); Snd.win(); tally(R.side[k].win - R[k], 'Side bet'); sideStack(el, R.side[k], R[k]); }
}
// A book move is scored and feeds the streak, but earns no XP: XP comes from hands won. A bust always plays the loss sound.
function record(ok, you, book, why, el, bust = false) {
  S.stats.dec++; S.night.dec++;
  if (ok) { S.stats.ok++; S.night.ok++; S.streak++; S.best = Math.max(S.best, S.streak); S.prog[S.stop].book++; }
  else S.streak = 0;
  if (bust) Snd.bust();
  else if (S.mode !== 'pro') { if (ok) Snd.good(); else { Snd.wrong(); pop(el, 'Not the book', 'bad'); } }
  R.hinted = false; R.hint = '';
  R.dec.push({ ok, you, book, why });
}
async function insurance(take, el) {
  if (phase !== 'ins' || busy) return;
  const t = tc(), book = t >= 3;
  if (tut() && take !== book) { toast(`Grandpa: ${book ? 'take' : 'no'} insurance here.`); return; }
  record(take === book, take ? 'Insure' : 'No insurance', book ? 'Insure' : 'No insurance', book ? `True count ${sgn(t)}. At +3 or more, insurance is a good bet.` : 'Insurance loses about 7% unless the true count is +3 or higher.', el);
  if (take) { R.ins = R.hands[0].bet / 2; S.bank -= R.ins; Snd.chip(); }
  phase = 'deal'; await afterIns();
}
async function reveal() { const h = R.dealer[1]; if (!h.up) { h.up = true; T().rc += E.hilo(h.r); T().mem[E.val(h.r)]++; callouts.push(h); Snd.flip(); render(); await wait(320); } }
async function afterIns() {
  busy = true;
  const up = E.val(R.dealer[0].r), h = R.hands[0];
  if (up >= 10 && E.isBJ(R.dealer)) {
    await reveal();
    if (R.ins) S.bank += R.ins * 3;
    if (E.isBJ(h.cards)) { h.res = 'push'; h.pay = h.bet; S.bank += h.pay; } else h.res = 'lose';
    for (const i in R.npc) { const x = R.npc[i].hands[0]; x.res = E.isBJ(x.cards) ? 'push' : 'lose'; }
    dealerSay('Dealer has blackjack.');
    return finish(R.ins ? 'Dealer blackjack. Insurance pays 2 to 1.' : 'Dealer has blackjack.');
  }
  if (up >= 10) banner = R.ins ? 'No dealer blackjack. Insurance loses.' : 'Dealer peeks: no blackjack.';
  if (E.isBJ(h.cards)) { h.res = 'bj'; h.pay = h.bet * 2.5; S.bank += h.pay; h.done = true; Snd.bj(); pop($('.spot.main'), 'Blackjack!', 'money'); }
  // everyone acts in seat order: first base (your right) to third base (your left)
  for (const i of occupied()) {
    if (i === 3) {
      if (h.res === 'bj') continue;
      phase = 'play'; busy = false; R.turn = 3; render();
      await new Promise(res => { R.youDone = res; });
      phase = 'others';
    } else { phase = 'others'; await npcPlay(+i); }
  }
  R.turn = -1;
  await dealerTurn();
}
function npcMove(p, h, up) {
  const { t, soft } = E.total(h.cards), two = h.cards.length === 2;
  if (p.style === 'gut') return t < 12 || (soft && t < 18) ? 'H' : 'S';
  if (p.style === 'wild') { if (two && t >= 9 && t <= 11) return 'D'; return t < 17 || (soft && t < 19) ? 'H' : 'S'; }
  const m = E.advise(h.cards, up, stop(), { canDouble: two, canSplit: false, canSurrender: false }).move;
  return m === 'P' || m === 'R' ? 'H' : m;
}
async function npcPlay(i) {
  const s = T().seats[i], h = R.npc[i].hands[0];
  if (E.isBJ(h.cards)) { h.res = 'bj'; if (!s.crew) say(i, pick(SAY.bj)); render(); await wait(300); return; }
  R.turn = i; render(); await wait(450);
  for (;;) {
    if (E.total(h.cards).t >= 21) break;
    const m = npcMove(s.p, h, R.dealer[0].r);
    if (m === 'S') break;
    if (m === 'D') { h.bet *= 2; h.dbl = true; Snd.chip(); }
    h.cards.push(draw()); render(); await wait(420);
    if (m === 'D') break;
  }
  if (E.total(h.cards).t > 21) { h.res = 'bust'; if (!s.crew && Math.random() < 0.5) say(i, pick(SAY.bust)); render(); await wait(250); }
}
async function act(m, el) {
  if (phase !== 'play' || busy) return;
  const h = curHand(), o = opts(h);
  if ((m === 'D' && !o.canDouble) || (m === 'P' && !o.canSplit) || (m === 'R' && !o.canSurrender)) return;
  const a = E.advise(h.cards, R.dealer[0].r, stop(), o);
  if (tut() && a.move !== m) { toast(`Grandpa: the book says ${NAMES[a.move]}.`); Snd.wrong(); return; }
  busy = true; banner = '';
  el = el || $(`[data-m=${m}]`);
  if (m === 'H') { h.cards.push(draw()); render(); await wait(220); if (E.total(h.cards).t > 21) { h.res = 'bust'; h.done = true; } }
  else if (m === 'S') h.done = true;
  else if (m === 'D') { S.bank -= h.bet; h.bet *= 2; h.dbl = true; Snd.chip(); h.cards.push(draw()); h.done = true; if (E.total(h.cards).t > 21) h.res = 'bust'; render(); await wait(240); }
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
  record(a.move === m, NAMES[m], NAMES[a.move], a.why, el, h.res === 'bust'); // after the card, so a bust plays the loss
  if (h.res === 'bust') shake();
  busy = false;
  advance();
}
function shake() { if (RM) return; const f = $('#felt'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
function advance() {
  while (R.active < R.hands.length) {
    const h = R.hands[R.active];
    if (!h.done && E.total(h.cards).t >= 21) h.done = true;
    if (!h.done) break;
    R.active++;
  }
  if (R.active >= R.hands.length) { R.active = R.hands.length - 1; phase = 'others'; busy = true; render(); const f = R.youDone; R.youDone = null; if (f) f(); }
  else render();
}
async function dealerTurn() {
  phase = 'dealer'; busy = true; render();
  await reveal();
  const npcH = Object.values(R.npc).map(x => x.hands[0]);
  const live = [...R.hands, ...npcH].some(h => !['bust', 'surr', 'bj'].includes(h.res));
  if (live) for (;;) { const { t, soft } = E.total(R.dealer); if (t < 17 || (stop().h17 && t === 17 && soft)) { R.dealer.push(draw()); render(); await wait(450); } else break; }
  const d = E.total(R.dealer).t;
  for (const h of R.hands) {
    if (h.res === 'bj') continue;
    if (h.res === 'bust') h.pay = 0;
    else if (h.res === 'surr') h.pay = h.bet / 2;
    else { const p = E.total(h.cards).t; if (d > 21 || p > d) { h.res = 'win'; h.pay = h.bet * 2; } else if (p === d) { h.res = 'push'; h.pay = h.bet; } else { h.res = 'lose'; h.pay = 0; } }
    S.bank += h.pay;
  }
  for (const h of npcH) if (!h.res) { const p = E.total(h.cards).t; h.res = d > 21 || p > d ? 'win' : p === d ? 'push' : 'lose'; }
  if (live) dealerSay(d > 21 ? 'Dealer busts. Paying the table.' : `Dealer has ${d}.`);
  finish('');
}
function npcTalk() {
  const t = T(), ids = Object.keys(R.npc).map(Number).filter(i => !t.seats[i].crew);
  if (!ids.length) return;
  const d = E.total(R.dealer).t;
  if (d > 21 && Math.random() < 0.7) { setTimeout(() => say(pick(ids), pick(SAY.dbust)), 500); return; }
  const i = pick(ids), r = R.npc[i].hands[0].res;
  if (Math.random() < 0.45) setTimeout(() => say(i, pick(r === 'win' ? SAY.win : r === 'lose' ? SAY.lose : t.seats[i].p.idle)), 700);
  else if (Math.random() < 0.3) setTimeout(() => say(i, pick(t.seats[i].p.idle)), 900);
}
function finish(msg) {
  busy = false; phase = 'bet';
  R.net = S.bank - R.start;
  const c = stop(), p = S.prog[S.stop];
  p.profit += R.net; p.hands = (p.hands || 0) + 1; S.stats.hands++; S.since++; S.fresh = false;
  if (R.net > 0) { S.stats.won += R.net; S.stats.bigWin = Math.max(S.stats.bigWin, R.net); }
  const main = $('.spot.main');
  const best = R.hands.some(h => h.res === 'bj') ? 'bj' : R.net > 0 ? 'win' : R.net < 0 ? 'lose' : 'push';
  if (best === 'bj') confetti(30); else if (best === 'win') Snd.win(); else if (best === 'push') Snd.push(); else if (!R.hands.some(h => h.res === 'bust')) Snd.lose();
  if (R.net > 0) { pop(main, `+${fmt(R.net)}`, 'money'); { const n = R.net; setTimeout(() => coins(main, Math.min(12, 4 + Math.round(n / c.min))), 260); }; }
  else if (R.net < 0) pop(main, fmt(R.net), 'bad');
  // XP: the right bet for the count is worth the most, book moves count win or lose, and winning adds a little. × the help level.
  const nd = R.dec.length, okd = R.dec.filter(x => x.ok).length;
  const xpBet = R.betOK ? XP.bet : 0, xpBook = okd * XP.move + (nd && okd === nd ? XP.allBook : 0);
  const xpWin = R.hands.reduce((a, h) => a + (h.res === 'bj' ? XP.bj : h.res === 'win' ? XP.win : 0), 0);
  const gained = Math.round((xpBet + xpBook + xpWin) * MODES[S.mode].mult);
  if (gained) addXp(gained, $('#bar'));
  const nt = S.night; nt.hands++; nt.net += R.net; if (R.net > 0) nt.won++; else if (R.net < 0) nt.lost++;
  S.wstreak = R.net > 0 ? S.wstreak + 1 : R.net < 0 ? 0 : S.wstreak; // winning hands in a row: the music turns up
  tally(R.net, 'This hand');
  const n = R.dec.length, ok = R.dec.filter(x => x.ok).length;
  const why = [xpBet && 'right bet', xpBook && `${ok}/${n} book`, xpWin && 'win'].filter(Boolean).join(' · ');
  banner = [msg, gained ? `+${gained} XP (${why}${MODES[S.mode].mult > 1 ? ` · ×${MODES[S.mode].mult} ${MODES[S.mode].name}` : ''}).` : n ? `${ok} of ${n} book moves.` : ''].filter(Boolean).join(' ');
  npcTalk();
  if (R.net >= 10 * c.min) addHeat(6, 'Pit boss: "Nice run you\'re on."');
  if (S.heat >= 100) { backedOff(); return; }
  S.heat = Math.max(0, S.heat - (skill('face') ? 8 : 4));
  tables.forEach(t => { if (t.sig && !tut() && ++t.sig.age >= 3) { t.sig = null; } });
  if (S.stage === 'opener') openerTick(); else if (tut()) lessonTick();
  checkMission();
  if (T().shoe.length < cutOf(T())) setTimeout(() => { if (phase === 'bet' && !busy && !shuffling(T())) startShuffle(); }, 900);
  rebet(); save(); render();
  if (S.stage !== 'opener' && cold()) setTimeout(() => { if (cold()) walkOut(true); }, 1600);
  else maybeEvent();
}

/* ---------- events between hands: casino security closing in, and the story going on around you ----------
   Every 5 to 9 hands, once the crew is working real casinos, something happens and you pick what Jack does.
   Security events come more often as your heat climbs. Nothing here takes your bankroll: the worst is heat. */
const WHALE = { n: 'Don Ricardo', short: 'Ricardo', c: '#f2c35b', look: { skin: 1, hair: 'short', hc: '#cfcfcf', shirt: '#f5f5f4', tie: '#b45309', build: 1.4, mood: 'flat' } };
const WAITER = { n: 'Inés', short: 'Inés', c: '#ff9ed1', look: { skin: 3, hair: 'long', hc: '#1b1210', shirt: '#0f172a', build: 0.9, ear: 1 } };
const SUIT = { n: 'The man in grey', short: 'Grey suit', c: '#a5b4c3', look: { skin: 0, hair: 'buzz', hc: '#777', shirt: '#475569', tie: '#1e293b', build: 1.2, mood: 'flat', shades: 1 } };
const RIVAL = { n: 'The rival team', short: 'Rivals', c: '#9ae6b4', look: { skin: 1, hair: 'curly', hc: '#3b2414', shirt: '#14532d', build: 1.05 } };
let evtLive = null;
const coolBy = n => { S.heat = Math.max(0, S.heat - n); };
const warmBy = n => { const g = Math.round(n * Math.max(0.6, stop().heat || 1)); S.heat = Math.min(100, S.heat + g); return g; };
const odds = p => Math.random() < p;
// a table across the room gets a real run of small cards: they come out of the shoe, so the count is true
function heatUp(t, want) {
  const floor = cutOf(t) + 60;
  for (let i = t.shoe.length - 1; i >= 0 && tcOf(t) < want && t.shoe.length > floor; i--) {
    const v = E.val(t.shoe[i].r); if (v < 2 || v > 6) continue;
    t.shoe.splice(i, 1); t.rc += 1; t.mem[v]++;
  }
  return tcOf(t) >= hotLine();
}
const tipTable = () => tables.filter(t => t !== T() && !shuffling(t) && !t.benched).sort((a, b) => (b.host ? 1 : 0) - (a.host ? 1 : 0) || tcOf(b) - tcOf(a))[0];
const EVENTS = [
  { id: 'eye', sec: 1, who: () => PIT, kick: 'Security', title: 'Eye in the sky',
    text: () => `The black dome above your table turns and stops on you. The pit boss picks up the phone, listens, and looks your way.`,
    opts: () => [
      { l: 'Lay low', c: 'Heat −15. The dealer shuffles and you lose the count.', go: () => { coolBy(15); setTimeout(startShuffle, 300); return `You stretch, yawn, and flat-bet the minimum. Upstairs they get bored. The dealer shuffles early anyway.`; } },
      { l: 'Play the drunk tourist', c: 'Coin flip: heat −25, or +15.', go: () => odds(0.55) ? (coolBy(25), `You knock over a stack of chips and laugh too loud. The camera moves on. Nobody counts cards that badly.`) : `You overdo it. The pit boss writes something down. Heat +${warmBy(15)}.` },
      { l: 'Keep counting', c: 'Half the time nothing happens. Otherwise heat +20.', go: () => odds(0.5) ? `The dome turns away. Whoever was watching found someone more interesting.` : `The phone rings at the podium again. Heat +${warmBy(20)}.` }
    ] },
  { id: 'id', sec: 1, who: () => PIT, kick: 'Security', title: 'A word, sir',
    text: () => `The pit boss leans on the table. "Big night. Could I see your player's card? Some ID?"`,
    opts: () => [
      has('valeria') && { l: 'Send Valeria over', c: 'Heat −35. She has never failed.', go: () => { coolBy(35); return `Valeria spills her drink on his shoes and apologizes for five minutes. He forgets your name before he ever learns it.`; }, who: RC.valeria },
      { l: `Show the fake ID (${fmt(stop().min * 4)})`, c: 'Heat −25. Costs a small bribe to the man who makes them.', ok: () => S.bank >= stop().min * 4, go: () => { S.bank -= stop().min * 4; coolBy(25); return `"Mr. Alan Brightwater, dentist. Welcome." He hands it back. Money well spent.`; } },
      { l: 'Play the tourist', c: 'Good odds: heat −15. Bad odds: heat +15.', go: () => odds(0.6) ? (coolBy(15), `You ask him where the buffet is and whether blackjack is the one with the wheel. He walks away smiling.`) : `He doesn't buy it. "Enjoy your night, sir." Heat +${warmBy(15)}.` },
      { l: 'Color up and walk', c: 'Heat −20. You leave the table for the floor.', go: () => { coolBy(20); evtLive.after = () => walkOut(); return `"Actually, I was just leaving." You color up and drift toward the slots.`; } }
    ].filter(Boolean) },
  { id: 'tail', sec: 1, who: () => SUIT, kick: 'Security', title: 'You\'re being followed',
    text: () => { evtLive.safe = pick([0, 1, 2]); const c = pick(CREW); evtLive.tipper = c; evtLive.right = odds(0.75) ? evtLive.safe : pick([0, 1, 2]); return `On your way to the cage a guard falls in ten steps behind you. Your earpiece clicks. ${c.short}: "${['The bar', 'The slots', 'The restrooms'][evtLive.right]} looks clear from here." Pick a way out.`; },
    opts: () => ['Through the bar', 'Through the slots', 'Into the restrooms'].map((l, i) => ({ l, c: i === evtLive.right ? `${evtLive.tipper.short} says this way.` : 'Your call.', go: () => i === evtLive.safe ? (coolBy(40), `You cut through, swap jackets on the way, and come out the other side a different man. The guard is still looking. Heat −40.`) : `Dead end. The guard nods at you, then says something into his radio. Heat +${warmBy(20)}.` })) },
  { id: 'book', sec: 1, who: () => SUIT, kick: 'Security', title: 'The photo book',
    text: () => `A man in a grey suit stands at the podium flipping through a binder of photos. Faces of counters. He stops on a page and looks around the room.`,
    opts: () => [
      { l: 'Swap jackets with Theo', c: 'Heat −20.', go: () => { coolBy(20); return `Theo walks past, takes your jacket and leaves his. You're a blond man in a blue blazer now. The suit looks right through you.`; }, who: CREW[1] },
      { l: 'Duck out for a while', c: 'Heat −30. You go walk the floor.', go: () => { coolBy(30); evtLive.after = () => walkOut(); return `You find a slot machine with a good view of the podium and wait for him to leave.`; } },
      { l: 'Stay put and smile', c: 'Half the time he skips you. Otherwise heat +25.', go: () => odds(0.5) ? `He turns the page. Not you. Not tonight.` : `He looks at the page, then at you, then at the page. Heat +${warmBy(25)}.` }
    ] },
  { id: 'tip', sec: 0, who: () => ({ n: 'Old dealer', short: 'Dealer', c: '#e5e2dc', look: { skin: 1, hair: 'bald', hc: '#ddd', shirt: '#7f1d1d', tie: '#111', build: 1.1, glasses: 1 } }), kick: 'On her break', title: 'A dealer\'s tip',
    ok: () => !!tipTable(),
    text: () => `An old dealer on her smoke break stops beside you. "My friend at ${tipTable().name} just ran out a stack of little cards. I didn't tell you." She holds out her palm.`,
    opts: () => [
      { l: `Tip her ${fmt(stop().min * 2)}`, c: 'That table runs hot, for real, and your crew calls it.', ok: () => S.bank >= stop().min * 2, go: () => { S.bank -= stop().min * 2; const t = tipTable(); heatUp(t, hotLine() + 2); setTimeout(() => signal(t, `${t.host ? '' : 'Dealer\'s tip: '}small cards all night here.`), 400); return `She pockets it and walks off. ${t.name} is running true ${sgn(tcOf(t))} right now. Go.`; } },
      { l: 'Thank her and stay', c: 'Nothing happens.', go: () => `She shrugs. "Your loss, cariño."` }
    ] },
  { id: 'whale', sec: 0, who: () => WHALE, kick: 'High roller', title: 'Don Ricardo sits down',
    text: () => `A man in a white suit takes the seat next to you with a stack of black chips. "You win a lot, my friend. Mind if I bet the way you bet?"`,
    opts: () => [
      { l: 'Let him follow you', c: `He tips you ${fmt(stop().min * 20)}. A whale betting big draws heat: +10.`, go: () => { S.bank += stop().min * 20; const g = warmBy(10); coins($('#bar'), 10); return `Three hands later he stands up ${fmt(stop().min * 60)} richer and drops a chip in front of you. "For the lesson." Heat +${g}.`; } },
      { l: 'Decline politely', c: 'Nothing happens.', go: () => `"A man who works alone. I respect it." He moves to the craps table.` }
    ] },
  { id: 'rival', sec: 0, who: () => RIVAL, kick: 'Another team', title: 'Amateurs at the next table',
    text: () => `Two kids at the next table are counting with their lips moving and jumping from the minimum to the maximum. The pit boss has noticed. So have you.`,
    opts: () => [
      { l: 'Point the pit at them', c: 'Heat −30 while security is busy with them.', go: () => { coolBy(30); return `A word at the cage, a nod at their table. Four guards walk them out. Nobody looks at you for a long time.`; } },
      { l: 'Warn them', c: '+40 XP. They owe the crew one.', go: () => { addXp(40, $('#bar'), 'bonus'); return `You drop a note on their table: "Bet smaller. They know." They leave quietly. One of them winks.`; } },
      { l: 'Stay out of it', c: 'Nothing happens.', go: () => `Not your fight. They're backed off ten minutes later.` }
    ] },
  { id: 'theo', sec: 0, who: () => CREW[1], kick: 'Crew trouble', title: 'Theo\'s been made',
    ok: () => tables.some(t => t.host === CREW[1] && t !== T() && !t.benched),
    text: () => `Theo, in your earpiece: "The floorman here used to work Tijuana. He's looked at me twice."`,
    opts: () => [
      { l: 'Bench him tonight', c: 'No calls from Theo\'s table until the night ends.', go: () => { const t = tables.find(x => x.host === CREW[1]); t.benched = true; t.sig = null; return `"Copy. Going to the bar to look sad." Theo's table goes quiet.`; } },
      { l: 'Keep him working', c: 'Half the time fine. Otherwise heat +25.', go: () => odds(0.5) ? `Theo grows a sudden interest in keno. The floorman loses interest.` : `The floorman asks Theo where he's from. Then he looks at you. Heat +${warmBy(25)}.` }
    ] },
  { id: 'drink', sec: 0, who: () => WAITER, kick: 'Compliments of the house', title: 'Inés brings drinks',
    text: () => `The cocktail waitress sets down a glass you didn't order. "From the pit boss. He likes players who stay."`,
    opts: () => [
      { l: 'Drink it, play loose', c: 'Heat −10. A drinking man isn\'t counting.', go: () => { coolBy(10); return `You raise the glass to the pit boss. He raises his coffee back.`; } },
      { l: `Tip her ${fmt(stop().min * 2)} and ask`, c: 'Heat −20. She tells you when the pit changes shift.', ok: () => S.bank >= stop().min * 2, go: () => { S.bank -= stop().min * 2; coolBy(20); return `"Shift change in ten minutes," she whispers. "The new one never looks up."`; } },
      { l: 'Water, thanks', c: 'Nothing happens.', go: () => `She takes the glass back. The pit boss notices you didn't drink.` }
    ] }
];
const evtOK = () => S && !tut() && S.stage !== 'opener' && S.backed !== S.stop && view === 'table' && phase === 'bet' && !busy && !tourQ && !dlgOpen() && $('#modal').hidden && $('#map').hidden && $('#title').hidden;
function maybeEvent() {
  if (tut() || S.stage === 'opener') return;
  if (typeof S.evtIn !== 'number') S.evtIn = 3 + Math.floor(Math.random() * 3);
  if (--S.evtIn > 0) return;
  S.evtIn = 5 + Math.floor(Math.random() * 5);
  setTimeout(() => { if (evtOK()) openEvent(); else S.evtIn = 1; }, 1500);
}
function openEvent(id) {
  const secW = stop().heat ? 0.8 + S.heat / 22 : 0;
  const pool = EVENTS.filter(e => (id ? e.id === id : e.id !== S.evtLast && (!e.sec || secW)) && (!e.ok || e.ok()));
  if (!pool.length) return;
  let r = Math.random() * pool.reduce((a, e) => a + (e.sec ? secW : 1), 0), ev = pool[0];
  for (const e of pool) { r -= e.sec ? secW : 1; if (r <= 0) { ev = e; break; } }
  S.evtLast = ev.id; evtLive = { ev };
  const who = ev.who(), text = ev.text(), opts = ev.opts();
  evtLive.opts = opts;
  if (ev.sec) Snd.alarm ? Snd.alarm() : Snd.signal(); else Snd.signal();
  const html = `<div class="evopts">${opts.map((o, i) => `<button type="button" class="evopt" data-evt="${i}"${o.ok && !o.ok() ? ' disabled' : ''}${o.who ? ` style="--sc:${o.who.c}"` : ''}><b>${esc(o.l)}</b><small>${esc(o.c)}</small></button>`).join('')}</div>`;
  openModal(ev.kick + (ev.sec ? ` · heat ${S.heat}` : ''), ev.title, text, { who, html, button: 'Back to the table', cb: () => { const after = evtLive && evtLive.after; evtLive = null; $('#mform').classList.remove('evt'); $('#mskip').hidden = false; if (S.heat >= 100) backedOff(); else if (after) after(); } });
  $('#mform').classList.add('evt'); $('#mskip').hidden = true;
  const b = $('.evopt:not(:disabled)'); if (b) b.focus();
}
function pickEvent(i) {
  if (!evtLive || evtLive.done) return;
  const o = evtLive.opts[i]; if (!o || (o.ok && !o.ok())) return;
  evtLive.done = true;
  const before = S.heat, out = o.go(), d = S.heat - before;
  $('#mtext').textContent = out;
  $('#mextra').innerHTML = `<div class="evres ${d > 0 ? 'bad' : d < 0 ? 'good' : ''}">${d ? `Heat ${d > 0 ? '+' : '−'}${Math.abs(d)} → ${S.heat}` : `Heat ${S.heat}`}${S.heat >= 100 ? ' · they\'re coming over' : ''}</div>`;
  if (d) pop($('#heatbox'), `${d > 0 ? '+' : '−'}${Math.abs(d)} heat`, d > 0 ? 'heat' : 'money');
  $('#mskip').hidden = false; $('#mskip').focus();
  save(); render();
}
window.EVT_TEST = { openEvent, pickEvent, EVENTS, heatUp };

/* ---------- the controls tour: everything dims except the thing being explained ---------- */
let tourQ = null, tourTimer = 0;
const seenTour = id => !!(S.tours && S.tours[id]);
const shown = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const pickEl = sel => [...document.querySelectorAll(sel)].find(shown);
function tour(id, steps, done) {
  if (!S || seenTour(id) || tourQ) { if (done) done(); return; }
  S.tours = { ...(S.tours || {}), [id]: 1 }; save();
  tourQ = { steps, i: 0, done };
  let el = $('#tour');
  if (!el) { el = document.createElement('div'); el.id = 'tour'; document.body.appendChild(el); }
  el.innerHTML = '<div class="tblk"></div><div class="tblk"></div><div class="tblk"></div><div class="tblk"></div><div class="tring"></div><div class="tcap" role="dialog" aria-live="polite"></div>';
  el.hidden = false;
  el.addEventListener('click', tourClick);
  tourStep();
}
function tourClick(e) {
  const b = e.target.closest('[data-tour]'); if (!b) return;
  if (b.dataset.tour === 'next') { tourQ.i++; tourStep(); } else tourEnd();
}
function tourStep() {
  const q = tourQ; if (!q) return;
  while (q.i < q.steps.length && !pickEl(q.steps[q.i].sel)) q.i++;
  if (q.i >= q.steps.length) { tourEnd(); return; }
  const st = q.steps[q.i], n = q.steps.length;
  $('#tour .tcap').innerHTML = `<span class="kick">${q.i + 1} of ${n}</span><b>${st.t}</b><p>${st.x}</p><div class="trow">${st.wait ? '<span class="lbl">Tap the lit-up part to go on</span>' : `<button class="btn primary sm" data-tour="next">${q.i + 1 < n ? 'Next' : 'Got it'}</button>`}<button class="link" data-tour="skip">Skip tour</button></div>`;
  tourPlace();
}
function tourPlace() {
  const q = tourQ; if (!q) return;
  const st = q.steps[q.i], el = pickEl(st.sel);
  if (!el) { q.i++; tourStep(); return; }
  if (st.wait && st.wait()) { q.i++; tourStep(); return; }
  const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, p = 6;
  const x = Math.max(0, r.left - p), y = Math.max(0, r.top - p), x2 = Math.min(W, r.right + p), y2 = Math.min(H, r.bottom + p);
  const [a, b, c, d] = $$('#tour .tblk');
  // four blockers around the hole: clicks outside it do nothing, clicks inside reach the real control
  Object.assign(a.style, { left: '0', top: '0', width: W + 'px', height: y + 'px' });
  Object.assign(b.style, { left: '0', top: y2 + 'px', width: W + 'px', height: Math.max(0, H - y2) + 'px' });
  Object.assign(c.style, { left: '0', top: y + 'px', width: x + 'px', height: (y2 - y) + 'px' });
  Object.assign(d.style, { left: x2 + 'px', top: y + 'px', width: Math.max(0, W - x2) + 'px', height: (y2 - y) + 'px' });
  Object.assign($('#tour .tring').style, { left: x + 'px', top: y + 'px', width: (x2 - x) + 'px', height: (y2 - y) + 'px' });
  const cap = $('#tour .tcap'), ch = cap.offsetHeight || 140, cw = Math.min(340, W - 24);
  const below = y2 + 12 + ch < H, top = below ? y2 + 12 : Math.max(12, y - 12 - ch);
  Object.assign(cap.style, { width: cw + 'px', left: Math.max(12, Math.min(W - cw - 12, (x + x2) / 2 - cw / 2)) + 'px', top: top + 'px' });
  clearTimeout(tourTimer); tourTimer = setTimeout(tourPlace, 250); // follow the control as the page redraws
}
function tourEnd() {
  const q = tourQ; tourQ = null; clearTimeout(tourTimer);
  const el = $('#tour'); if (el) { el.hidden = true; el.removeEventListener('click', tourClick); }
  if (q && q.done) q.done();
}

/* ---------- moving between tables ---------- */
// The count is gone: get up, take the chips back to your own seat, and look over the whole floor for the next hot shoe.
function walkOut(auto) {
  if (phase !== 'bet' || busy || dlgOpen() || !$('#modal').hidden || !$('#map').hidden) return;
  if (at !== 0) join(0);
  view = 'floor'; banner = ''; S.walked = true;
  if (auto) toast('The count is gone. You color up and walk the floor.');
  render(); save();
  if (!seenTour('floor')) { tables.forEach(t => { t.sig = null; }); render(); } // so the first walk teaches the skip
  if (!seenTour('floor')) setTimeout(() => { tables.forEach(t => { t.sig = null; }); render(); } , 480);
  if (!seenTour('floor')) setTimeout(() => tour('floor', [
    { sel: '#floor', t: 'The casino floor', x: 'Every table at once: its count, the best bet, and who from your crew is sitting there. Tap any table to sit down.' },
    { sel: '.ffbtn', t: 'Skip to a signal', x: 'Cold shoes are boring. This deals the other tables fast, for real, until one of your spotters calls. Tap it.', wait: () => tables.some(t => t.sig) },
    { sel: '.card2.signal .btn', t: 'A call', x: 'A spotter just said the count in code. Tap to go to that table.', wait: () => view === 'table' && atCrew() }
  ]), 500);
}
function join(k) {
  const t = tables[k];
  if (phase !== 'bet' || busy || !t || t === T() || !$('#modal').hidden || dlgOpen()) return;
  if (S.stage === 'opener' && k) { toast('Finish this shoe first.'); return; }
  S.opener = false;
  view = 'table';
  const keepSide = { pp: S.bets.pp || S.last.pp || 0, t3: S.bets.t3 || S.last.t3 || 0 };
  refund();
  T().watched = false;
  const said = t.sig ? t.sig.rc : null; t.sig = null;
  at = k; R = null; banner = ''; seen = new Set();
  t.watched = said !== null || t.shoe.length === t.size || shuffling(t);
  S.prevBet = said !== null ? betTarget() : stop().min; // the big player walks up already betting big: no ramp for the pit to see
  // the main bet follows the count you walked in on; the side bets come with you unchanged
  const c0 = stop(), want = said !== null ? Math.max(c0.min, Math.min(c0.max, betTarget())) : c0.min;
  S.last = { main: want, pp: Math.min(c0.side, keepSide.pp), t3: Math.min(c0.side, keepSide.t3) };
  addChat(null, `You take the open seat at ${t.name}${t.host ? `, next to ${t.host.short}` : ''}.`);
  if (Math.random() < 0.6) setTimeout(() => dealerSay(k ? pick(['Welcome. Good luck.', 'Evening. Chips play.', 'Have a seat.']) : 'Welcome back.'), 300);
  rebet();
  Snd.chip(); save(); render();
  if (said === null) return;
  if (!t.host) { veraSay(`${t.name} is ${codeWord(said)} (${sgn(said)}), true ${sgn(tc())}. Bet ${fmt(betTarget())} here.`); return; }
  const auto = assist() || tut();
  if (auto) { veraSay(`${t.host.short} said ${codeWord(said)}: running count ${sgn(said)}, true ${sgn(tc())}. Bet ${fmt(betTarget())}.`); toast(`${codeWord(said)} (${sgn(said)}) · Bet ${fmt(betTarget())}`); return; }
  openModal(`${t.host.short}'s signal`, `“${sayLine(said, false)}”`, auto ? `Autofilled: “${codeWord(said)}” means a running count of ${sgn(said)}.` : 'Decode it. What\'s the running count?', {
    who: t.host, input: true, value: auto ? said : '', ok: auto ? 'Got it' : 'Check', cb: v => {
      const ok = v === said, d = E.decksLeft(T().shoe.length), tt = tc();
      if (v !== null) { if (ok) Snd.good(); else Snd.wrong(); }
      veraSay(`${codeWord(said)}: ${sgn(said)}. ${d} decks left, true ${sgn(tt)}. Bet ${fmt(betTarget())}.`);
      story(ok ? 'Decoded' : 'Here\'s the count', `${codeWord(said)} = ${sgn(said)}`, `${sgn(said)} ÷ ${d} decks = true ${sgn(tt)}\nYour edge at this table: about ${edgeAt(tt) > 0 ? '+' : ''}${edgeAt(tt)}%. Bet ${fmt(betTarget())}, and keep counting from ${sgn(said)}.`, 'Sit down', () => { if (tut()) rebet(); save(); render(); }, VERA);
    }
  });
}

/* ---------- Grandpa's rules: the first night, guided, no tests ---------- */
function lessonTick() {
  const L = curLesson();
  if (L.hot && !atCrew()) return;
  if (L.walk && !S.walked) return;
  S.tutHands++;
  if (S.tutHands < L.hands) return;
  if (exam()) { examCheck(); return; }
  S.tut++; S.tutHands = 0;
  showLesson();
}
function showLesson(after) {
  const L = curLesson();
  if (!L.hands) { render(); checkMission(); return; }
  veraSay(L.k);
  story(`Training ${S.tut + 1} of ${LESSONS.length} · ${L.t}`, 'Grandpa', L.k + '\n' + L.x, 'Got it', L.walk ? () => setTimeout(() => walkOut(true), 300) : after || null, VERA);
  render();
}
function examCheck() {
  openModal('Final exam', 'What\'s the running count?', 'Hi-Lo, since the shuffle.', { who: VERA, input: true, cb: v => {
    const r = T().rc;
    if (v === r) { S.tut = 8; S.tutHands = 0; S.prog[0].checks++; S.stats.checks++; Snd.good(); veraSay(`Exactly ${sgn(r)}. Welcome to the crew.`); checkMission(); }
    else { S.tutHands = 0; Snd.wrong(); toast(`It was ${sgn(r)} (${codeWord(r)}). Three more hands, then I ask again.`); }
    rebet(); save(); render();
  } });
}


/* ---------- modal ---------- */
let modalCb = null, modalInput = false;
function openModal(kick, title, text, opt = {}) {
  $('#mkick').textContent = kick; $('#mtitle').textContent = title; $('#mtext').textContent = text;
  $('#mpor').innerHTML = opt.who ? face(opt.who.look) : ''; $('#mpor').style.setProperty('--sc', opt.who ? opt.who.c : '#0000');
  $('#mextra').innerHTML = opt.html || ''; $('#mform').classList.toggle('wide', !!opt.html);
  modalInput = !!opt.input; $('#mrow').hidden = !modalInput; $('#mans').value = opt.value ?? '';
  $('#mok').textContent = opt.ok || 'Check';
  $('#mskip').textContent = opt.button || 'Skip'; $('#mskip').className = modalInput ? 'btn' : 'btn primary'; $('#mskip').disabled = false;
  modalCb = opt.cb || null; $('#modal').hidden = false;
  (modalInput ? (opt.value !== undefined && opt.value !== '' ? $('#mok') : $('#mans')) : $('#mskip')).focus();
}
/* ---------- story: an RPG text box along the bottom. The words type out; click, Space or Enter goes on. ----------
   The box stays on screen between lines: only its text changes, so nothing flashes or re-animates. */
const NARR_MARK = '<svg class="narr-mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="9" width="13" height="25" rx="2.5" fill="#fcfaf6" transform="rotate(-18 11 21)"/><rect x="22" y="9" width="13" height="25" rx="2.5" fill="#fcfaf6" transform="rotate(18 28 21)"/><rect x="8" y="3" width="24" height="5" rx="2" fill="var(--acc)"/></svg>';
let dlgQ = [], dlgI = 0, dlgDone = null, dlgRaf = 0, dlgPor = null, sceneKey = null, sceneLayer = 0;
// Story scenes draw a full-screen background behind the text box, cross-fading when the place changes
function setScene(k) {
  const el = $('#scene'); if (!el) return;
  if (!k || !window.SCENES || !SCENES[k]) { sceneKey = null; el.classList.remove('on'); return; }
  el.hidden = false; el.classList.add('on');
  if (k === sceneKey) return;
  sceneKey = k; sceneLayer ^= 1;
  const ls = el.querySelectorAll('.sc'), next = ls[sceneLayer], prev = ls[sceneLayer ^ 1];
  next.innerHTML = SCENES[k](); next.classList.add('show'); prev.classList.remove('show');
}
const dlgOpen = () => !$('#dlg').hidden;
const dlgSetFull = on => { const b = $('#dlg'); if (on) b.setAttribute('data-full', ''); else b.removeAttribute('data-full'); b.classList.toggle('talking', !on); };
function dialog(lines, done) {
  let bg = null; lines.forEach(l => { if (l.bg !== undefined) bg = l.bg; l.bg = bg; }); // a scene lasts until the next one
  dlgQ = lines; dlgI = 0; dlgDone = done || null;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // so Space can't press a button underneath
  dlgPor = null; $('#dlg').hidden = false; dlgShow();
}
function dlgShow() {
  const L = dlgQ[dlgI], last = dlgI === dlgQ.length - 1, key = L.who ? L.who.n : '';
  if (key !== dlgPor) { // the portrait changes only when the speaker does
    dlgPor = key; const por = $('#dlgpor');
    por.innerHTML = L.who ? face(L.who.look) : NARR_MARK;
    por.style.setProperty('--sc', L.who ? L.who.c : 'var(--acc)');
    por.classList.toggle('narr', !L.who);
  }
  setScene(L.bg);
  $('#dlgname').textContent = L.name;
  $('#dlgname').style.color = L.who ? L.who.c : 'var(--acc)';
  $('#dlgkick').textContent = L.kick || '';
  $('#dlgnext').textContent = (last ? (L.btn || 'Close') : 'Next') + ' ▸';
  $('#dlgcount').textContent = dlgQ.length > 1 ? `${dlgI + 1} / ${dlgQ.length}` : '';
  dlgType(L.text);
}
function dlgType(text) {
  cancelAnimationFrame(dlgRaf); dlgRaf = 0;
  const out = $('#dlgtext'), rest = $('#dlgrest');
  if (RM) { out.textContent = text; rest.textContent = ''; dlgSetFull(true); return; }
  dlgSetFull(false);
  const t0 = performance.now();
  const step = now => {
    const n = Math.min(text.length, Math.floor((now - t0) * 0.06)); // about 60 letters a second
    out.textContent = text.slice(0, n); rest.textContent = text.slice(n); // the rest is kept in place, hidden, so the box never changes size
    if (n < text.length) dlgRaf = requestAnimationFrame(step);
    else { dlgRaf = 0; dlgSetFull(true); }
  };
  dlgRaf = requestAnimationFrame(step);
}
function dlgNext() {
  if (dlgRaf) { // still typing: finish the line first
    cancelAnimationFrame(dlgRaf); dlgRaf = 0;
    $('#dlgtext').textContent = dlgQ[dlgI].text; $('#dlgrest').textContent = ''; dlgSetFull(true); return;
  }
  if (dlgI + 1 < dlgQ.length) { dlgI++; dlgShow(); return; }
  dlgClose();
}
function dlgClose() {
  cancelAnimationFrame(dlgRaf); dlgRaf = 0;
  const cb = dlgDone; dlgDone = null; dlgQ = [];
  $('#dlg').hidden = true; dlgSetFull(true); setScene(null);
  if (cb) cb();
}
function story(kick, title, text, button, cb, who) { dialog([{ who, name: who ? who.n : title, kick, text, btn: button }], cb ? () => cb() : null); }
function storySeq(lines, who, kick, title, done) {
  dialog(lines.map(l => Array.isArray(l)
    ? { who: l[0], name: l[0] ? l[0].n : 'Narrator', kick, text: l[1], bg: l[2] }
    : { who, name: who ? who.n : 'Narrator', kick, text: l }), done || null);
}
$('#dlg').addEventListener('click', e => { if (!e.target.closest('#dlgskip')) dlgNext(); });
$('#dlgskip').addEventListener('click', e => { e.stopPropagation(); dlgClose(); });
function closeModal(v) { $('#modal').hidden = true; const cb = modalCb; modalCb = null; if (cb) cb(v); }

/* ---------- missions and the route ---------- */
const TEST_GOAL = 250000, FUND = 100000;
// The first night is played for real. The next six weeks of the same system are told, not dealt.
function skipTest() {
  if (phase !== 'bet' || busy) { toast('Finish this hand first.'); return; }
  refund(); S.bank = Math.max(S.bank, TEST_GOAL); save(); checkMission();
}
function timeSkip() {
  storySeq([
    [OLD.rosa, `Señor. Sixty years I've dealt here. One other man tapped the felt like you. Walt.`, 'perla'],
    [YOU, `My grandfather.`],
    [OLD.rosa, `I knew when you sat down. He said he'd come back one day. I suppose this counts.`],
    [null, `Six weeks of calls, walks and quiet wins. ${fmt(25000)} becomes ${fmt(TEST_GOAL)}.`, 'ledger'],
    [BOSS, `A quarter of a million. Now the real work: ${fmt(FUND)} of my money, a crew, and every casino that fed on my family. Tijuana, Monterrey, Mazatlán, Mexico City.`, 'office'],
    [BOSS, `Keep moving. Stay too long anywhere and they learn your face.`]
  ], null, 'Six weeks later', 'The test', () => {
    learn('rosa'); refund(); S.bank = FUND; S.debt = FUND; S.paid = 0; save(); render();
    tour('hud', [
      { sel: '.floorbtn', t: 'The casino floor', x: 'Every game in the building is out there: blackjack, poker, roulette, the slots, and the bar where you watch your crew work. Walk to one and tap it.' },
      { sel: '#mapbtn', t: 'Jack\'s office', x: 'Casinos, crew, skills, businesses and Walt\'s story. Everything after La Perla starts here.' },
      { sel: '.stat.debt', t: 'What you owe', x: 'Don Severo\'s money. Pay it back from the casinos.' },
      { sel: '.stat.heat', t: 'Heat', x: 'Big bet jumps make the pit boss look. Fill this bar and you get backed off. It cools while you play somewhere else.' },
      { sel: '.hud .seg:not(.speedseg)', t: 'Help level', x: 'Full assist shows everything. Practice hides the count: ×1.5 XP. Pro hides it all: ×2 XP. XP comes mostly from betting what the count says and playing the book move, win or lose.' },
      { sel: '.speedseg, #spdbtn', t: 'Deal speed', x: 'Deal faster once you know what you\'re doing.' },
      { sel: '#mute', t: 'Sound', x: 'Music and table sounds.' }
    ], () => openMap('casinos'));
  });
}
function checkEnding() {
  if (STOPS.some((x, k) => !x.epilogue && !S.prog[k].done) || S.ended) return;
  if (S.debt) { storySeq([[BOSS, `Every casino on the list. Good. Now the money you owe me. A man who keeps my books knows exactly how much that is.`, 'office']], BOSS, 'All casinos cleared', 'Don Severo'); return; }
  S.ended = true; save();
  confetti(200);
  learn('severo');
  storySeq([
    [BOSS, `Every casino. Every peso back. My brother would have cried. I don't cry. Sit down.`, 'office'],
    [null, `The night the Zafiro paid its last chip, a dealer who hated Arturo gave Lucía the code to the office safe. Under ten years of ledgers: a small black book, soft as cloth. BOOKJACK on the cover, in Walt's handwriting.`, 'cdmx'],
    [null, `Inside: no names, no accounts, no secrets. Just hands. Every hand Walt ever played, thousands of them, in tiny careful writing. The count, the bet, the result.`, 'ledger'],
    [null, `Folded into the last page, a letter.`],
    [VERA, `“Jackie. If you're reading this, you went looking, and you found the tables. Severo will ask you for this book. Let him read it. There's nothing in it he needs to be afraid of.”`],
    [VERA, `“I left because Arturo hurt a man that night, and I couldn't pretend I hadn't seen it. I took nothing with me but this. Play by the book, and never for anyone but yourself.”`],
    [BOSS, `Fifty years. Fifty years I thought he took my secrets. He took his cards.`, 'office'],
    [BOSS, `Keep it. It was never mine. You came into my house a thief, Jack, and you leave it free. Or you stay, as my partner. Like him.`],
    [null, `Dawn on the beach at Puerto Ámbar, where it started. The book in his jacket pocket.`, 'dawn'],
    [VERA, `“It was never gambling, Jackie. It was the book.”`],
    [null, `Book Jack. The end, for now. The tables are still open.`]
  ], null, 'Ending', 'Book Jack', () => setTimeout(vegasCall, 600));
}
// After Mexico: Arturo's money has run to Las Vegas.
function vegasCall() {
  storySeq([
    [null, `Three months later. A postcard on Jack's desk: the Las Vegas Strip at night. No message. Just a casino circled in red.`, 'vegas'],
    [BOSS, `Arturo ran, and his money ran first. To the Silver Mesa, on the Strip. His son-in-law owns it.`, 'office'],
    [BOSS, `Their pit has seen every team that ever counted. They think nobody does it anymore.`],
    [YOU, `Then they've stopped watching for it.`],
    [BOSS, `$100,000 off the Silver Mesa. Take the whole crew.`]
  ], BOSS, 'One more job', 'Las Vegas', () => { save(); render(); openMap('casinos'); });
}
function vegasDone() {
  storySeq([
    [BOSS, `One hundred thousand from the Silver Mesa. Arturo's son-in-law called me himself, asking who you were.`, 'office'],
    [YOU, `What did you tell him?`],
    [BOSS, `Walt's grandson. He hung up.`],
    [null, `Book Jack. The tables are still open.`, 'vegas']
  ], BOSS, 'Casino cleared', 'The Silver Mesa', () => { save(); render(); });
}
function meetRecruits() {
  if (!S || dlgOpen() || !$('#modal').hidden) return;
  const L = levelOf(S.xp), r = RECRUITS.find(x => x.rank <= L && !S.recruits.includes(x.id));
  if (!r) return;
  S.recruits.push(r.id); save();
  if (r.id === 'profe') seatProfe();
  if (r.id === 'lucia') seatRecruit('lucia', 2);
  const lines = {
    lucia: [[BOSS, `She deals at my card room in the hills. Someone told me she has the same disease as you.`, 'office'], [RC.lucia, `Name any shoe from last week. I'll give you the last forty cards. In order, if you want to be rude about it.`], [YOU, `You remember everything?`], [RC.lucia, `Everything. It isn't a gift, it's a noise that never stops. You know.`], [YOU, `I know.`], [RC.lucia, `Put me on a table. Whatever I see, you'll see.`]],
    valeria: [[BOSS, `The pit bosses are starting to remember your face. That's bad for business. Meet Valeria.`, 'office'], [r, `Hola, cariño. Pit bosses are lonely men. I ask about their mothers, I laugh at their jokes, and they forget there's a table behind them.`], [YOU, `And if they don't forget?`], [r, `Then I cry. Nobody watches a table while a woman is crying.`]],
    profe: [[null, `At the next table, an old man is betting with a ramp that matches Jack's chip for chip.`, 'cantina'], [r, `Don't look so surprised. Forty years I've counted, and nobody ever caught me. Nobody looks at old men.`], [r, `I learned that ramp in 1970, from an American at the Zafiro. He bought me a beer and told me to stop betting with my heart.`], [r, `Walt. You have his hands, boy. Give me a table. For him.`]],
    cuervos: [[BOSS, `Casino security has started following my people to their cars. I'm lending you Los Cuervos.`, 'street'], [r, `We watch the doors, the plates, the guy on the phone in the lobby. You never see us. That's the job.`], [YOU, `What do you want for it?`], [r, `Don Severo pays. You just win, güero.`]],
    paloma: [[null, `A woman in a technician's vest has the back off a slot machine. She closes it, listens to it spin once, and smiles.`, 'cantina'], [r, `You're the one who never loses at the tables. I'm the one who knows which machines are hot tonight.`], [YOU, `Slots are random.`], [r, `Sure. And cards are random too, until somebody remembers them. Let me pull a few handles for you.`]],
    ramiro: [[BOSS, `This is Ramiro. Twice he won the lottery. Twice. I don't ask how, and you won't either.`, 'office'], [r, `People say luck, Jack. I say: stand next to me and see.`], [YOU, `And at the slots?`], [r, `Give me the machine and a cold beer. Go count your cards.`]],
    silencio: [[BOSS, `This is Silencio.`, 'office'], [YOU, `Does he ever...`], [BOSS, `No. He doesn't need to.`], [null, `Silencio nods once. From tonight he stands somewhere near your table, and pit bosses suddenly remember somewhere else they need to be.`]]
  }[r.id];
  storySeq([...lines, [null, `${r.n} joins the crew. ${r.job}`]], r, `Rank ${r.rank} · new crew`, r.n, () => { Snd.level(); render(); setTimeout(meetRecruits, 400); });
}
function backedOff() {
  if (has('silencio')) { S.heat = 30; S.loc[S.stop] = Math.max(0, S.loc[S.stop] - 20); refund(); Snd.alarm(); addChat(PIT, 'Sir, a word...'); save(); render(); story('Security', 'Backed off?', 'The pit boss walks over, sees Silencio standing behind your chair, and remembers somewhere else he needs to be. Keep playing, but keep your bets quieter.', 'Keep playing', null, RC.silencio); return; }
  S.backed = S.stop; S.heat = 0; refund();
  Snd.alarm(); addChat(PIT, 'You\'re done at blackjack tonight.'); save(); render();
  story('Security', 'Backed off', `The pit boss taps your shoulder. "Play anything else you like. Not blackjack." Your chips are safe. Come back in a disguise for ${fmt(stop().min * 10)}, or leave town.`, 'Understood', null, PIT);
}
function checkMission() {
  const i = S.stop, p = S.prog[i], g = STOPS[i].goal;
  if (p.done) return;
  if ((!g.profit || p.profit >= g.profit) && (!g.bank || S.bank >= g.bank) && (!g.lessons || S.tut >= g.lessons) && (!g.book || p.book >= g.book) && (!g.checks || p.checks >= g.checks)) {
    p.done = true; save();
    Snd.level(); confetti(110);
    if (i === 0) { timeSkip(); return; }
    if (STOPS[i].epilogue) { vegasDone(); return; }
    const nx = STOPS.findIndex((x, k) => !S.prog[k].done && !x.epilogue);
    if (nx < 0) { checkEnding(); return; }
    const done = [``, `The Frontera is ${fmt(Math.floor(S.prog[i].profit))} short tonight, and they still can't work out why. My brother would have liked you.`, `${fmt(Math.floor(S.prog[i].profit))} of old Monterrey money. They're watching every tape from the month and finding a tourist who tips badly.`, `El Faro. ${fmt(Math.floor(S.prog[i].profit))}, and a hundred cameras that never saw a thing.`, ``][i] || `${STOPS[i].name} is done. ${fmt(Math.floor(S.prog[i].profit))} of their money.`;
    storySeq([[BOSS, done], [BOSS, `Next, ${STOPS[nx].name} in ${STOPS[nx].where}. Rest a day first. And don't go back to a room that knows your face.`]], BOSS, 'Casino cleared', STOPS[i].name, () => { save(); render(); openMap('casinos'); });
  }
}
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
  return `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${moon}${i === 3 ? boat : out}</svg>`;
}
function renderRoute() {
  $('#route').innerHTML = STOPS.map((s, i) => {
    const un = unlocked(i), p = S.prog[i], cur = i === S.stop;
    const h = cur ? S.heat : S.loc[i] || 0, ht = h >= 60 ? 'Hot: they know your face' : h >= 30 ? 'Warm: they\'ve noticed you' : 'Cool';
    const btn = cur ? '<button class="btn" disabled>You are here</button>' : un ? `<button class="btn primary" data-go="${i}">Go here</button>` : `<button class="btn" disabled>${i === 1 ? 'Pass the test first' : STOPS[i].epilogue ? 'Finish the story first' : `Clear ${esc(STOPS[i - 1].name)} first`}</button>`;
    return `<article class="stop${cur ? ' cur' : ''}${un ? '' : ' lock'}" style="--sf:${s.felt};--sa:${s.acc}"><div class="sky">${skyline(i)}<span class="num">${STOPS[i].epilogue ? 'Epilogue' : i ? `Casino ${i}` : 'The test'}${p.done ? ' · Cleared' : ''}</span></div><div class="bd"><h3>${s.name}</h3><span class="lbl">${s.where} · ${[...new Set(s.shoes || [s.decks])].sort((a, b) => a - b).map(d => d === 2 ? 'double deck' : d + '-deck shoes').join(', ')} · ${s.h17 ? 'hits' : 'stands on'} soft 17${s.surrender ? ' · surrender' : ''} · ${fmt(s.min)} min</span>${i && un ? `<span class="lbl locheat${h >= 60 ? ' hot' : h >= 30 ? ' warm' : ''}">Heat here: ${ht}</span>` : ''}${p.done ? '<span class="lbl">Cleared.</span>' : goalHTML(i)}${btn}</div></article>`;
  }).join('');
}
let menuTab = 'casinos';
const MENU_T = { casinos: ['Casinos', 'Never the same room too long.'], crew: ['Crew', 'Everyone who works for you.'], biz: ['Business', 'You keep Don Severo\'s books. Put the money to work.'], skills: ['Skills', 'One point every rank. Make the gift sharper.'], walt: ['Grandpa Walt', 'What the old-timers remember.'], set: ['Settings', 'Play your way.'] };
function openMap(tab) {
  if (tab) menuTab = tab;
  const open = !tut();
  if (!open && (menuTab === 'crew' || menuTab === 'biz')) menuTab = 'casinos';
  $('#mtabs').innerHTML = Object.entries(MENU_T).map(([k, [n]]) => `<button class="mtab" data-tab="${k}" aria-pressed="${k === menuTab}"${!open && (k === 'crew' || k === 'biz') ? ' disabled title="After the test"' : ''}>${n}${k === 'skills' && skillPts() ? '<i class="dot"></i>' : ''}${k === 'biz' && open && BIZ.some(b => !S.biz.includes(b.id) && cleared() >= b.need && S.bank >= b.cost) ? '<i class="dot"></i>' : ''}</button>`).join('');
  $('#menukick').textContent = 'Jack\'s office'; $('#menutitle').textContent = MENU_T[menuTab][1];
  $('#route').hidden = menuTab !== 'casinos'; $('#mpanel').hidden = menuTab === 'casinos';
  if (menuTab === 'casinos') renderRoute();
  else $('#mpanel').innerHTML = menuTab === 'crew' ? crewHTML() : menuTab === 'biz' ? bizHTML() : menuTab === 'set' ? setHTML() : menuTab === 'skills' ? skillsHTML() : waltHTML();
  $('#map').hidden = false;
  const on = $('#mtabs [aria-pressed=true]'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
}
function crewHTML() {
  const card = (p, role, job, lock) => `<div class="mcard${lock ? ' lock' : ''}" style="--sc:${p.c}">${lock ? '<span class="av openav"></span>' : avatar(p)}<div><b>${esc(lock ? '???' : p.n)}</b><span class="kick">${esc(role)}</span><span class="lbl">${esc(job)}</span></div></div>`;
  return `<div class="mgrid">${card(BOSS, 'The boss', `Walt's old partner. You owe him ${fmt(S.debt)}, and you keep his books.`)}${CREW.map((c, i) => card(c, `Spotter · Table ${[2, 4, 6][i]}${skill('teach') ? ' · card memory' : ''}`, ['Bartender. Signals with drink orders.', 'Card dealer. Signals with poker talk.', 'Trivia queen. Signals with small talk.'][i])).join('')}${RECRUITS.map(r => has(r.id) ? card(r, `Crew · joined at rank ${r.rank}${r.memory || (skill('teach') && r.id === 'profe') ? ' · card memory' : ''}`, r.job) : card({ ...r, c: '#555' }, `Rank ${r.rank}`, 'Someone is watching your play. Rank up to meet them.', true)).join('')}</div>`;
}
function bizHTML() {
  const inc = bizIncome();
  return `<div class="bizhead"><div><span class="lbl">Income every night</span><b>${fmt(inc)}</b></div><div><span class="lbl">Bankroll</span><b>${fmt(S.bank)}</b></div><div><span class="lbl">Owed to Don Severo</span><b>${fmt(S.debt)}</b></div></div><div class="mgrid">${BIZ.map(b => {
    const own = S.biz.includes(b.id), open = cleared() >= b.need, can = open && !own && S.bank >= b.cost && phase === 'bet' && !busy;
    return `<div class="mcard biz${own ? ' own' : ''}${open ? '' : ' lock'}"><div><b>${esc(b.n)}</b><span class="kick">${esc(b.where)} · ${own ? 'Yours' : fmt(b.cost)}</span><span class="lbl">${esc(b.x)}</span><span class="pay">+${fmt(b.pay)} a night</span>${own ? '' : open ? `<button class="btn primary sm" data-buy="${b.id}"${can ? '' : ' disabled'}>${S.bank >= b.cost ? `Buy for ${fmt(b.cost)}` : `Need ${fmt(b.cost)}`}</button>` : `<span class="lbl">Clear ${b.need} casino${b.need > 1 ? 's' : ''} to unlock</span>`}</div></div>`;
  }).join('')}</div>`;
}
function waltHTML() {
  return `<div class="lore">${LORE.map((l, i) => S.lore.includes(l.id) ? `<article><span class="kick">${i + 1}</span><h4>${esc(l.t)}</h4><p>${esc(l.x)}</p></article>` : `<article class="lock"><span class="kick">${i + 1}</span><h4>???</h4><p>Someone in ${esc(['Puerto Ámbar', 'Puerto Ámbar', 'Puerto Ámbar', 'Tijuana', 'Monterrey', 'Mazatlán', 'Mexico City'][i])} remembers him.</p></article>`).join('')}</div>`;
}
function skillsHTML() {
  const L = levelOf(S.xp), pts = skillPts();
  const base = [['Photographic memory', 'Every card you see leaves the shoe in your head. The odds panel is your memory, never a peek at the shoe.'], ['Hi-Lo count', 'Running count, true count, and the Kelly bet.'], ['Move odds', 'The exact chance of winning if you stand, hit or double.']];
  return `<div class="bizhead"><div><span class="lbl">Rank</span><b>${L}</b></div><div><span class="lbl">Skill points</span><b>${pts}</b></div><div><span class="lbl">Next point</span><b>Rank ${L + 1}</b></div></div>
  <div class="mgrid">${base.map(([n, x]) => `<div class="mcard own"><div><b>${n}</b><span class="kick">Jack's gift</span><span class="lbl">${x}</span></div></div>`).join('')}
  ${SKILLS.map(k => { const got = skill(k.id), open = L >= k.rank; return `<div class="mcard${got ? ' own' : ''}${open ? '' : ' lock'}"><div><b>${k.n}</b><span class="kick">${got ? 'Learned' : `Rank ${k.rank}`}</span><span class="lbl">${k.x}</span>${got ? '' : `<button class="btn primary sm" data-learn="${k.id}"${open && pts ? '' : ' disabled'}>${open ? (pts ? 'Learn · 1 point' : 'No points left') : `Reach rank ${k.rank}`}</button>`}</div></div>`; }).join('')}</div>
  <p class="lbl" style="margin-top:10px">Crew with a memory like yours: ${['lucia'].filter(has).map(k => RC[k].n).join(', ') || 'nobody yet. Someone with the same gift is out there (rank 3).'}${skill('teach') ? ' Your spotters have learned it too.' : ''}</p>`;
}
function learnSkill(id) {
  const k = SKILLS.find(x => x.id === id); if (!k || skill(id) || levelOf(S.xp) < k.rank || !skillPts()) return;
  S.skills.push(id); Snd.level(); confetti(50); save(); render(); openMap('skills');
  toast(`Learned: ${k.n}`);
}
function setHTML() {
  const opt = (attr, v, cur, label, sub) => `<button class="setopt" ${attr}="${v}" aria-pressed="${v === cur}"><b>${label}</b><span class="lbl">${sub}</span></button>`;
  return `<div class="sets"><h4>Help level</h4><div class="setrow">${opt('data-mode', 'coach', S.mode, 'Full assist', 'Book moves glow, exact odds, code words filled in.')}${opt('data-mode', 'practice', S.mode, 'Practice', 'Book move on request. You decode the signals.')}${opt('data-mode', 'pro', S.mode, 'Pro', 'No hints. Most XP.')}</div>
  <h4>Deal speed</h4><div class="setrow">${[1, 2, 4].map(v => opt('data-speed', v, S.opts.speed, v + 'x', v === 1 ? 'Relaxed' : v === 2 ? 'Quick' : 'Fast')).join('')}</div>
  <h4>Sound and music</h4><div class="setrow">${opt('data-snd', 'on', S.opts.sound ? 'on' : 'off', 'On', 'Chips, cards and the soundtrack.')}${opt('data-snd', 'off', S.opts.sound ? 'on' : 'off', 'Off', 'Silent.')}</div>
  <h4>Save file</h4><div class="setrow"><button class="btn" data-a="menu">Save and go to the title screen</button></div></div>`;
}
function buyBiz(id) {
  const b = BIZ.find(x => x.id === id); if (!b || S.biz.includes(id) || S.bank < b.cost || cleared() < b.need || phase !== 'bet' || busy) return;
  S.bank -= b.cost; S.biz.push(id); Snd.stack(10); confetti(60); save(); render(); openMap('biz');
  toast(`Don Severo: ${b.n}. Good. Make it pay.`);
}
/* ---------- the end of the night: XP and money from the table, then the bonus ---------- */
function nightBonus() {
  const nt = S.night, out = [];
  if (nt.hands >= 5) out.push(['grind, 1 XP per 5 hands', Math.floor(nt.hands / 5)]);
  if (nt.net > 0) out.push(['winning night', 25]);
  if (nt.dec >= 10 && nt.ok / nt.dec >= 0.8) out.push([`book accuracy ${Math.round(100 * nt.ok / nt.dec)}%`, 15]);
  return out;
}
// Shows the summary, then calls then() (travel, or back to the title). Nothing happens if you played no hands.
function endNight(then) {
  if (phase !== 'bet' || busy) { toast('Finish this hand first.'); return; }
  if (!S.night.hands) { if (then) then(); else toast('No hands played tonight yet.'); return; }
  const nt = S.night, bonus = nightBonus(), extra = bonus.reduce((a, b) => a + b[1], 0), inc = tut() ? 0 : bizIncome();
  if (inc) S.bank += inc;
  if (extra) addXp(extra, null, 'bonus');
  const row = (k, v, cls = '') => `<div class="nrow${cls}"><span>${k}</span><b>${v}</b></div>`;
  const html = `<div class="nsum">
    <div class="ngrid"><div><b>${nt.hands}</b><span>Hands</span></div><div><b>${nt.won}</b><span>Won</span></div><div><b>${nt.lost}</b><span>Lost</span></div><div><b>${nt.dec ? Math.round(100 * nt.ok / nt.dec) : 0}%</b><span>Book</span></div></div>
    ${row('Money won tonight', (nt.net >= 0 ? '+' : '') + fmt(nt.net), ' big')}
    ${inc ? row('Business income', '+' + fmt(inc)) : ''}
    ${row('Bankroll now', fmt(S.bank))}
    <h4>XP</h4>
    ${row('Your winning hands', '+' + nt.xpYou)}
    ${row(`Crew wins (${[...CREW, ...['lucia', 'profe'].filter(has).map(k => RC[k])].map(c => c.short).join(', ')})`, '+' + nt.xpCrew)}
    ${bonus.map(([k, v]) => row(`Bonus · ${k}`, '+' + v)).join('')}
    ${row('Total XP tonight', '+' + (nt.xpYou + nt.xpCrew + nt.xpBonus), ' total')}
  </div>`;
  openModal('End of the night', stop().name, '', { who: VERA, html, button: then ? 'Keep going' : 'Done', cb: () => { S.night = freshNight(); tables.forEach(t => { t.benched = false; }); save(); render(); if (then) then(); } });
}
function travel(i) {
  if (phase !== 'bet' || busy) { toast('Finish this hand first.'); return; }
  if (!unlocked(i)) return;
  $('#map').hidden = true;
  endNight(() => moveTo(i));
}
function moveTo(i) {
  refund();
  // the casino you leave remembers you; the others forget a little each time you go somewhere else
  const prev = S.stop;
  if (prev !== i) {
    S.loc[prev] = Math.min(100, Math.max(S.loc[prev], S.heat) + 20);
    S.loc = S.loc.map((h, k) => k === prev || k === i ? h : Math.max(0, h - (has('cuervos') ? 40 : 20)));
  }
  S.stop = i; S.chip = STOPS[i].chips[1]; S.heat = prev === i ? S.heat : Math.round(S.loc[i] * 0.8); if (S.backed !== i) S.backed = -1; S.prevBet = STOPS[i].min; R = null; banner = ''; seen = new Set(); chat = [];
  initTables(); S.last = { main: STOPS[i].min, pp: 0, t3: 0 }; rebet(); S.since = 0;
  save(); render();
  if (!S.prog[i].seen) { S.prog[i].seen = true; save(); storySeq(STOPS[i].intro, VERA, STOPS[i].where, STOPS[i].name, () => { if (STOPS[i].lore) learn(STOPS[i].lore); save(); }); }
  else toast(S.heat >= 50 ? `${STOPS[i].name} remembers you. Heat starts at ${S.heat}.` : `Back at ${STOPS[i].name}.`);
}

/* ---------- idle table talk ---------- */
setInterval(() => {
  if (!S || !tables.length || phase !== 'bet' || busy || document.hidden || !$('#modal').hidden || dlgOpen() || !$('#title').hidden || view === 'floor' || Math.random() > 0.35) return;
  const t = T(), ids = t.seats.map((s, i) => s && !s.crew && i !== 3 ? i : -1).filter(i => i >= 0);
  if (ids.length) { const i = pick(ids); say(i, pick(t.seats[i].p.idle)); }
}, 9000);
setInterval(() => { if (S) save(); }, 15000);

/* ---------- events ---------- */
document.addEventListener('click', e => {
  Snd.init();
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.evt !== undefined) { pickEvent(+t.dataset.evt); return; }
  if (t.dataset.chip) { S.chip = +t.dataset.chip; Snd.chip(); save(); renderDock(); return; }
  if (t.dataset.spot) { addBet(t.dataset.spot); return; }
  if (t.dataset.m) { act(t.dataset.m, t); return; }
  if (t.dataset.join !== undefined) { join(+t.dataset.join); return; }
  if (t.dataset.go !== undefined) { travel(+t.dataset.go); return; }
  if (t.dataset.tab) { openMap(t.dataset.tab); return; }
  if (t.dataset.buy) { buyBiz(t.dataset.buy); return; }
  if (t.dataset.speed) { S.opts.speed = +t.dataset.speed; save(); renderTop(); toast(`Deal speed ${S.opts.speed}x`); if (!$('#map').hidden) openMap(); return; }
  if (t.dataset.snd) { S.opts.sound = t.dataset.snd === 'on'; Snd.init(); save(); renderTop(); openMap(); return; }
  if (t.dataset.mode) {
    const seg = t.closest('.modeseg');
    if (seg && !seg.classList.contains('open')) { seg.classList.add('open'); return; } // the button shows the current mode; tap it to choose another
    if (seg) seg.classList.remove('open');
    if (t.dataset.mode === S.mode) return;
    if (phase !== 'bet' || busy) { toast('Switch between hands.'); return; }
    S.mode = t.dataset.mode; S.since = 0; save(); render(); if (!$('#map').hidden) openMap(); toast(`${MODES[S.mode].name}: ${S.mode === 'coach' ? 'book moves glow, real odds, code words filled in.' : S.mode === 'practice' ? 'book move on request, decode the code words, ×1.5 XP.' : 'no hints, ×2 XP.'}`); return;
  }
  if (t.id === 'mute') { S.opts.sound = !S.opts.sound; Snd.init(); save(); renderTop(); return; }
  if (t.id === 'mapbtn') { openMap(); return; }
  if (t.id === 'spdbtn') { S.opts.speed = S.opts.speed === 1 ? 2 : S.opts.speed === 2 ? 4 : 1; save(); renderTop(); toast(`Deal speed ${S.opts.speed}x`); return; }
  if (t.id === 'mapclose') { $('#map').hidden = true; return; }
  const a = t.dataset.a;
  if (a === 'howcount') { countHelp(); return; }
  if (a === 'setbet') { setBet(betTarget()); return; }
  if (a === 'ff') { fastForward(); return; }
  if (t.dataset.learn) { learnSkill(t.dataset.learn); return; }
  if (a === 'rail') { $('#rail').classList.toggle('open'); renderRail(); return; }
  if (a === 'walk') { walkOut(); return; }
  if (a === 'games') { R = null; openRoom('pick'); return; }
  if (a === 'map') { openMap(); return; }
  if (a === 'floor') { view = 'floor'; render(); return; }
  if (a === 'table') { view = 'table'; render(); return; }
  if (a === 'pay') { const amt = Math.max(0, Math.min(S.debt, Math.floor(S.bank - 25000))); if (!amt || phase !== 'bet' || tut()) return; S.bank -= amt; S.debt -= amt; S.paid += amt; Snd.level(); confetti(S.debt ? 40 : 160); toast(S.debt ? `Don Severo: ${fmt(amt)} received. You still owe me ${fmt(S.debt)}.` : 'Don Severo: Paid in full. You are a free man.'); if (!S.debt) checkEnding(); save(); render(); return; }
  if (a === 'menu') { if (phase !== 'bet' || busy) { toast('Finish this hand first.'); return; } $('#map').hidden = true; refund(); endNight(() => { save(); showTitle(); }); return; }
  if (a === 'endnight') { if (tut()) { if (drill()) { toast('Finish Grandpa\'s lessons first.'); return; } skipTest(); return; } endNight(null); return; }
  if (a === 'deal') deal();
  else if (a === 'clear') clearBets();
  else if (a === 'x2') doubleBets();
  else if (a === 'ins1') insurance(true, t);
  else if (a === 'ins0') insurance(false, t);
  else if (a === 'hint' && R) { const ad = advice(); if (ad) { R.hinted = true; R.hint = NAMES[ad.move]; renderRail(); } }
  else if (a === 'stake') { const amt = Math.max(1000, stop().min * 40); Monetize.stake(amt, got => { S.bank += got; save(); render(); coins($('#bar'), 12); toast(`Don Severo: another ${fmt(got)}. Last time. Bet the count.`); }); }
  else if (a === 'disguise') {
    const fee = stop().min * 10;
    if (S.bank < fee) { toast('Not enough for a disguise.'); return; }
    S.bank -= fee; S.backed = -1; S.heat = 0; S.prevBet = stop().min; rebet(); save(); render(); veraSay('New jacket, new glasses. Keep your bets quieter.');
  }
});
$('#mform').addEventListener('submit', e => { e.preventDefault(); if (evtLive && !evtLive.done) return; if (!modalInput) { closeModal(); return; } const v = parseInt($('#mans').value, 10); if (Number.isNaN(v)) return; closeModal(v); });
$('#mskip').addEventListener('click', () => closeModal(modalInput ? null : undefined));
$('#map').addEventListener('click', e => { if (e.target.id === 'map') $('#map').hidden = true; });
document.addEventListener('keydown', e => {
  if (tourQ) { if (e.key === 'Escape') tourEnd(); return; } // the tour takes taps, not keys
  if (dlgOpen() && !e.metaKey && !e.ctrlKey) { // the text box takes the keys while it's open
    Snd.init();
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) dlgNext(); }
    else if (e.key === 'Escape') { e.preventDefault(); dlgClose(); }
    return;
  }
  if (e.key === 'Escape' && !$('#map').hidden) { $('#map').hidden = true; return; }
  if (e.target.matches('input,textarea') || !$('#modal').hidden || !$('#map').hidden || !$('#title').hidden || e.metaKey || e.ctrlKey) return;
  Snd.init();
  const k = e.key.toUpperCase();
  if (phase === 'play' && NAMES[k]) { e.preventDefault(); act(k); }
  else if (phase === 'bet' && e.key === 'Enter') { e.preventDefault(); deal(); }
});

/* ---------- boot: save files and the title screen ---------- */
function normalize(saved) {
  const n = Object.assign(structuredClone(DEF), saved || {});
  for (const k of ['opts', 'stats']) n[k] = { ...DEF[k], ...(saved && saved[k]) };
  for (const k of ['recruits', 'lore', 'biz', 'skills']) if (!Array.isArray(n[k])) n[k] = [];
  n.name = 'Jack';
  n.loc = STOPS.map((_, i) => (saved && saved.loc && saved.loc[i]) || 0);
  n.night = { ...freshNight(), ...(saved && saved.night) };
  if (![1, 2, 4].includes(n.opts.speed)) n.opts.speed = 1;
  n.prog = DEF.prog.map((p, i) => ({ ...p, ...(saved && saved.prog && saved.prog[i]) }));
  if (!MODES[n.mode]) n.mode = 'coach';
  if (n.tut > 7) n.tut = 7;
  return n;
}
function migrate() {
  const v = readSlots();
  if (v.slots.some(Boolean)) return;
  try { const old = JSON.parse(localStorage.getItem(KEY) || 'null'); if (old && old.bank !== undefined) { v.slots[0] = { ...old, name: 'Player', debt: 86400, paid: 0, bank: Math.max(old.bank, 10000) }; localStorage.setItem(SLOTS, JSON.stringify(v)); } } catch (e) {}
}
let delArm = -1;
function showTitle() {
  const v = readSlots();
  $('#title').innerHTML = `<div class="tbox"><div class="tlogo"><img src="logo.svg" alt="" width="64" height="61"><h1>Book Jack</h1></div><p class="tag">Kidnapped on vacation. Count cards for your life.</p><div class="slots">${v.slots.map((x, i) => x ? `<div class="slot"><span class="kick">File ${i + 1}</span><b>${esc(x.name || 'Player')}</b><span class="lbl">${esc(STOPS[x.stop || 0].name)} · Rank ${levelOf(x.xp || 0)}</span><span class="lbl">Bankroll ${short(x.bank)}${x.debt ? ` · Owed ${short(x.debt)}` : ''}</span><button class="btn primary" data-slot="${i}">Continue</button><button class="link" data-del="${i}">${delArm === i ? 'Tap again to erase' : 'Erase file'}</button></div>`
    : `<form class="slot empty" data-newform="${i}"><span class="kick">File ${i + 1}</span><b>New game</b><span class="lbl">Jack's story, from the start.</span><button class="btn primary">Start</button></form>`).join('')}</div><p class="lbl" style="text-align:center">Play money only. No real gambling.</p></div>`;
  $('#title').hidden = false;
}
function launch(isNew) {
  $('#title').hidden = true; delArm = -1;
  if (!unlocked(S.stop)) S.stop = 0;
  if (!stop().chips.includes(S.chip)) S.chip = stop().chips[1];
  view = 'table'; R = null; phase = 'bet'; busy = false; banner = ''; chat = []; seen = new Set();
  initTables();
  if (S.bets.main && S.bets.main < stop().min) refund();
  rebet(); render(); save();
  addChat(null, `${stop().name} · ${stop().where}. Four decks, cut at 75%.`);
  if (isNew) {
    const nm = S.name || 'You';
    storySeq([
      [null, `Puerto Ámbar, Mexico. Off-season. Half the beach bars are shut.`, 'resort'],
      [YOU, `Grandpa left me one photo I never understood. Him at a card table, 1962. On the back: “La Perla. Where it started.”`],
      [null, `Walt taught Jack one game: name every card left in the deck. He called it bookjack. Play by the book, and it stops being gambling.`, 'perla'],
      [null, `Two hours at Table 1, betting the minimum, remembering every card. Then the small cards run out. The shoe is all tens and aces, and only Jack knows it.`]
    ], null, 'Prologue', 'Book Jack', () => { S.prog[0].seen = true; learn('photo'); save(); setTimeout(startOpener, 200); });
  } else if (tut() && !curLesson().hands) setTimeout(checkMission, 400);
  else setTimeout(() => dealerSay('Place your bets.'), 700);
}
function loadSlot(i) { const v = readSlots(); if (!v.slots[i]) return; slot = i; S = normalize(v.slots[i]); try { Snd.init(); } catch (e) {} launch(false); }
function newGame(i, name) { slot = i; S = normalize({ name: name.trim().slice(0, 18) || 'Player' }); S.bets = { main: 0, pp: 0, t3: 0 }; S.stage = 'opener'; S.bank = 50000; save(); try { Snd.init(); } catch (e) {} launch(true); }
$('#title').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  Snd.init();
  if (b.dataset.slot !== undefined) loadSlot(+b.dataset.slot);
  else if (b.dataset.del !== undefined) {
    const i = +b.dataset.del;
    if (delArm !== i) { delArm = i; showTitle(); return; }
    const v = readSlots(); v.slots[i] = null; localStorage.setItem(SLOTS, JSON.stringify(v)); delArm = -1; showTitle();
  }
});
$('#title').addEventListener('submit', e => { e.preventDefault(); const f = e.target.closest('form'); if (!f) return; newGame(+f.dataset.newform, 'Jack'); });
function start(data) {
  window.claude?.hot?.snapshot?.(() => S);
  Monetize.showSlots();
  if (data && data.bank !== undefined) { slot = readSlots().active ?? 0; S = normalize(data); launch(false); return; }
  migrate(); showTitle();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
