/* Book Jack: the other rooms. The crew run (watch your people work the floor), the poker room, and the slots.
   Loaded after app.js and uses its globals: S, tables, stop, E, fmt, save, render, Snd, avatar, toast, pop, coins, confetti. */
'use strict';
(function () {
const G = { kind: null, timer: 0 };
window.G = G;
const gunlocked = () => S && S.stage !== 'opener' && S.prog[0].done;
const NICO = { n: 'Nico Lugo', short: 'Nico', c: '#f97316', look: { skin: 2, hair: 'short', hc: '#1a120c', shirt: '#0f172a', tie: '#f97316', build: 1.08, shades: 1 } };
window.NICO = NICO;
const money = (n, label) => { // every room pays into the same bankroll and the casino's goal
  S.bank += n; S.prog[S.stop].profit += n; S.night.net += n;
  if (n && label) tally(n, label);
};

/* ---------- the shell: one full-screen room over the tables ---------- */
function shell() {
  let el = $('#gview');
  if (el) return el;
  el = document.createElement('section'); el.id = 'gview'; el.className = 'gview'; el.hidden = true;
  el.innerHTML = `<header class="ghead"><button class="btn sm" data-g="back" aria-label="Back to the blackjack tables">‹ Tables</button><div class="gtt"><span class="kick" id="gkick"></span><b id="gtitle"></b></div><div class="gbank"><span>Bankroll</span><b id="gbank"></b></div></header><div class="gbody" id="gbody"></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-g]'); if (!b || b.disabled) return;
    Snd.init();
    const a = b.dataset.g;
    if (a === 'back') return closeRoom();
    if (a === 'open') return openRoom(b.dataset.room);
    ROOMS[G.kind] && ROOMS[G.kind].act && ROOMS[G.kind].act(a, b);
  });
  return el;
}
const ROOMS = {};
function bankHUD() { const b = $('#gbank'); if (b) b.textContent = fmt(S.bank); }
window.gBank = bankHUD;
function openRoom(kind) {
  if (!gunlocked()) { toast('Finish training at La Perla first.'); return; }
  if (typeof phase !== 'undefined' && (phase !== 'bet' || busy)) { toast('Finish this hand first.'); return; }
  if (G.kind && ROOMS[G.kind].leave) ROOMS[G.kind].leave();
  refund();
  const el = shell(); el.hidden = false; G.kind = kind; el.dataset.room = kind;
  const r = ROOMS[kind];
  $('#gkick').textContent = `${stop().name} · ${stop().where}`; $('#gtitle').textContent = r.title;
  r.enter(); bankHUD(); save();
}
function closeRoom() {
  if (G.kind && ROOMS[G.kind].leave) ROOMS[G.kind].leave();
  G.kind = null; const el = $('#gview'); if (el) el.hidden = true;
  rebet(); save(); render();
}
window.openRoom = openRoom; window.closeRoom = closeRoom;

/* the picker: every room in the building */
ROOMS.pick = {
  title: 'The rest of the casino',
  enter() {
    const cards = [
      ['crew', 'Crew run', 'Sit at the bar. Your spotters count, Nico bets the hot shoes, and you watch the money come in.', '🕶️'],
      ['poker', 'Poker room', 'Texas Hold\'em. You remember every hand they ever showed you, and they don\'t know it.', '♠️'],
      ['slots', 'Slots', 'Bóveda de Oro. Free spins with a climbing multiplier, and a vault to crack.', '🎰']
    ];
    $('#gbody').innerHTML = `<div class="gpick">${cards.map(([k, t, x, ic]) => `<button class="gcard" data-g="open" data-room="${k}"><span class="gic">${ic}</span><b>${t}</b><span>${x}</span></button>`).join('')}</div>`;
  }
};

/* ============================================================
   CREW RUN: the floor from the bar. Real shoes, real rounds.
   Spotters sit at their tables and count. Nico, the big player, walks to the hottest table,
   bets the count with your money, and walks off when it cools. You just watch.
   ============================================================ */
const CR = { bp: null, take: 0, rounds: 0, log: [] };
window.crewRunOn = () => G.kind === 'crew';
ROOMS.crew = {
  title: 'Crew run',
  enter() {
    CR.bp = { at: -1, bet: 0, walking: false, hands: 0, net: 0 }; CR.take = 0; CR.rounds = 0; CR.log = [];
    tables.forEach(t => { t.sig = null; t.flash = 0; });
    const tbl = tables.map(t => `<div class="ctab" data-k="${t.k}"><div class="cfelt"><div class="cdeal">${avatar(stop().dealer)}</div><div class="ccards" data-cards="${t.k}"></div><div class="cseats" data-seats="${t.k}"></div></div><div class="cinfo"><b>${t.name}</b><span class="ccount" data-count="${t.k}"></span></div><div class="cfx" data-fx="${t.k}"></div></div>`).join('');
    $('#gbody').innerHTML = `<div class="crun">
      <div class="cfloor" id="cfloor">${tbl}<div class="cbarline"><div class="cjack">${avatar(YOU)}<span>Jack · the bar</span></div></div><div class="walker" id="nico">${avatar(NICO)}<span>Nico</span></div></div>
      <aside class="cside">
        <div class="card2 cbar"><div class="sh">${avatar(YOU)}<div><span class="lbl">Jack · at the bar</span><b class="ctake" id="ctake">${fmt(0)}</b><span class="lbl">tonight from the crew</span></div></div></div>
        <div class="card2"><span class="kick">Nico</span><div id="cnico" class="lbl"></div></div>
        <div class="card2"><span class="kick">Heat</span><div class="bar2"><i id="cheat"></i></div><span class="lbl" id="cheatx"></span></div>
        <div class="card2 clog"><span class="kick">The floor</span><div id="clog" class="log"></div></div>
        <div class="cspd seg" role="group" aria-label="Speed">${[1, 2, 4].map(v => `<button data-g="spd" data-v="${v}" aria-pressed="${S.opts.speed === v}">${v}x</button>`).join('')}</div>
      </aside></div>`;
    this.draw();
    clearInterval(G.timer); G.timer = setInterval(() => this.tick(), 300);
    if (!S.nicoMet) { S.nicoMet = true; save(); setTimeout(() => storySeq([
      [BOSS, 'You can\'t sit at every table yourself. Meet my nephew. He calls you the heist man.', 'office'],
      [NICO, 'Primo. I bet what you tell me, I smile at the pit boss, I never look at the cards. My uncle says that\'s the whole job.'],
      [YOU, 'The spotters count. When one of them talks in code, you walk over and bet the number I taught you. When the count dies, you walk away.'],
      [NICO, 'And you?'],
      [YOU, 'I sit at the bar and watch you make us rich.']
    ], null, 'Crew run', 'Nico'), 300); }
  },
  leave() { clearInterval(G.timer); if (CR.bp && CR.bp.at >= 0) addLog(`Nico colors up at ${tables[CR.bp.at].name}.`); },
  act(a, b) {
    if (a === 'spd') { S.opts.speed = +b.dataset.v; $$('.cspd button').forEach(x => x.setAttribute('aria-pressed', x === b)); save(); }
  },
  tick() {
    if (dlgOpen()) return;
    const now = Date.now(), bp = CR.bp;
    for (const t of tables) {
      if (t.shufUntil) { if (now >= t.shufUntil) { freshShoe(t); churn(t); addLog(`${t.name} shuffles. Count back to zero.`); if (bp.at === t.k) walkOff('shuffle'); } continue; }
      if (now < (t.nextAt || 0)) continue;
      t.nextAt = now + 2600 * pace() / 2 * (0.85 + Math.random() * 0.3);
      const idx = t.seats.map((s, i) => s && i !== 3 ? i : -1).filter(i => i >= 0);
      const here = bp.at === t.k && !bp.walking;
      const bets = idx.map(() => 1); if (here) bets.push(bp.bet);
      const r = E.playTable(t.shoe, stop(), bets);
      r.seen.forEach(c => { t.rc += E.hilo(c.r); });
      t.snap = { dealer: r.dealer, hands: r.hands, idx, here };
      CR.rounds++;
      if (here) {
        const net = r.nets[r.nets.length - 1];
        money(net, 'Nico'); CR.take += net; bp.net += net; bp.hands++;
        fx(t.k, net); if (net > 0) { Snd.coins(); } else if (net < 0) Snd.lose();
        if (bp.bet >= 8 * stop().min) addHeat(3, null);
        if (S.heat >= 100) { S.heat = 60; walkOff('heat'); addLog('The pit boss asks Nico for ID. He laughs, tips the dealer and leaves. Heat drops while he lies low.'); }
      }
      if (t.shoe.length < cutOf(t)) t.shufUntil = now + 3000;
      t.flash = now;
    }
    // Nico's brain: leave a dead shoe, walk to the hottest one
    if (!bp.walking) {
      if (bp.at >= 0) {
        const t = tables[bp.at], better = tables.find(x => x !== t && !x.shufUntil && tcOf(x) >= tcOf(t) + 3);
        if (tcOf(t) < 1 || t.shufUntil) walkOff('cold');
        else if (better) { addLog(`${better.name} is hotter. Nico picks up his chips.`); walkTo(better); }
        else bp.bet = kellyBet(tcOf(t));
      }
      if (bp.at < 0) {
        const best = tables.filter(t => !t.shufUntil && tcOf(t) >= hotLine()).sort((a, b) => tcOf(b) - tcOf(a))[0];
        if (best) walkTo(best);
      }
    }
    S.heat = Math.max(0, S.heat - 0.05);
    this.draw();
  },
  draw() {
    if (G.kind !== 'crew') return;
    const bp = CR.bp;
    for (const t of tables) {
      const v = tcOf(t), hot = v >= hotLine();
      const el = $(`.ctab[data-k="${t.k}"]`); if (!el) continue;
      el.classList.toggle('hot', hot && !t.shufUntil); el.classList.toggle('bp', bp.at === t.k && !bp.walking);
      $(`[data-count="${t.k}"]`).innerHTML = t.shufUntil ? 'Shuffling' : `${sgn(t.rc)} · true <b>${sgn(v)}</b>`;
      const sn = t.snap;
      $(`[data-cards="${t.k}"]`).innerHTML = sn ? sn.dealer.map(c => `<i class="minic ${E.red(c.s) ? 'r' : ''}">${c.r}${c.s}</i>`).join('') : '';
      $(`[data-seats="${t.k}"]`).innerHTML = t.seats.map((s, i) => s && i !== 3 ? `<span class="cs${s.crew ? ' crew' : ''}" title="${esc(s.p.short)}">${avatar(s.p)}${s.crew && hot ? `<q>${esc(codeWord(t.rc))}</q>` : ''}</span>` : '').join('');
    }
    const w = $('#nico'), fl = $('#cfloor');
    if (w && fl) {
      const fr = fl.getBoundingClientRect();
      let x = fr.width / 2, y = fr.height - 30;
      if (bp.at >= 0) { const r = $(`.ctab[data-k="${bp.at}"]`).getBoundingClientRect(); x = r.left - fr.left + r.width / 2; y = r.top - fr.top + r.height * 0.62; }
      w.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      w.classList.toggle('walking', bp.walking);
    }
    $('#ctake').textContent = fmt(CR.take);
    $('#ctake').className = 'ctake ' + (CR.take > 0 ? 'pos' : CR.take < 0 ? 'neg' : '');
    $('#cnico').innerHTML = bp.at >= 0 ? `${bp.walking ? 'Walking to' : 'Betting'} at <b>${tables[bp.at].name}</b>, ${fmt(bp.bet)} a hand · ${bp.hands} hands, ${fmt(bp.net)}` : 'At the bar with you, waiting for a spotter to talk.';
    $('#cheat').style.width = Math.min(100, S.heat) + '%';
    $('#cheatx').textContent = S.heat < 40 ? 'Nobody is looking.' : S.heat < 75 ? 'The pit boss is watching Nico\'s bets.' : 'Too hot. One more big run and he walks.';
    $('#clog').innerHTML = CR.log.slice(-8).map(l => `<div>${l}</div>`).join('');
    bankHUD();
  }
};
function addLog(s) { CR.log.push(s); if (CR.log.length > 40) CR.log.shift(); }
function walkTo(t) {
  const bp = CR.bp; bp.at = t.k; bp.walking = true; bp.bet = kellyBet(tcOf(t));
  const who = t.host ? t.host.short : 'The floor';
  addLog(`${who}: “${lineFor(t.rc).replace(/[{}]/g, '')}” Nico walks to ${t.name}.`);
  Snd.signal();
  setTimeout(() => { bp.walking = false; Snd.chip(); ROOMS.crew.draw(); }, 1400 * pace() / 4 + 600);
}
function walkOff(why) {
  const bp = CR.bp; if (bp.at < 0) return;
  addLog(why === 'cold' ? `${tables[bp.at].name} went cold. Nico colors up and walks back.` : why === 'shuffle' ? `Shuffle at ${tables[bp.at].name}. Nico walks.` : `Nico walks out of ${tables[bp.at].name}.`);
  bp.at = -1; bp.walking = false;
}
function fx(k, net) {
  const el = $(`[data-fx="${k}"]`); if (!el || !net) return;
  const s = document.createElement('span'); s.className = 'cpop ' + (net > 0 ? 'pos' : 'neg'); s.textContent = (net > 0 ? '+' : '') + fmt(net);
  el.appendChild(s); setTimeout(() => s.remove(), 1600);
}

/* ============================================================
   POKER: no-limit Texas Hold'em, Jack and three regulars.
   Jack's edge: he remembers every showdown, so he knows what each player held when they bet.
   ============================================================ */
const PR = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], PS = ['♠', '♥', '♦', '♣'];
const rname = v => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[v] || String(v));
const deck = () => { const d = []; for (const s of PS) for (const v of PR) d.push({ v, s }); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
const CAT = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
// best five of up to seven cards, as one comparable number
function score(cards) {
  const cnt = Array(15).fill(0), suits = { '♠': [], '♥': [], '♦': [], '♣': [] };
  for (const c of cards) { cnt[c.v]++; suits[c.s].push(c.v); }
  const straight = vs => { const has = Array(15).fill(false); vs.forEach(v => { has[v] = true; if (v === 14) has[1] = true; }); for (let h = 14; h >= 5; h--) { let ok = true; for (let k = 0; k < 5; k++) if (!has[h - k]) { ok = false; break; } if (ok) return h; } return 0; };
  const pack = (cat, ks) => { let n = cat; for (let i = 0; i < 5; i++) n = n * 15 + (ks[i] || 0); return n; };
  for (const s in suits) if (suits[s].length >= 5) { const sf = straight(suits[s]); if (sf) return pack(8, [sf]); }
  const byCount = [];
  for (let v = 14; v >= 2; v--) if (cnt[v]) byCount.push([cnt[v], v]);
  byCount.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const [a, b] = byCount;
  if (a[0] === 4) return pack(7, [a[1], byCount.filter(x => x[1] !== a[1])[0][1]]);
  if (a[0] === 3 && b && b[0] >= 2) return pack(6, [a[1], b[1]]);
  for (const s in suits) if (suits[s].length >= 5) return pack(5, suits[s].sort((x, y) => y - x).slice(0, 5));
  const st = straight(cards.map(c => c.v)); if (st) return pack(4, [st]);
  const singles = byCount.filter(x => x[0] === 1).map(x => x[1]);
  if (a[0] === 3) return pack(3, [a[1], ...singles.slice(0, 2)]);
  if (a[0] === 2 && b && b[0] === 2) { const rest = byCount.slice(2).map(x => x[1]); return pack(2, [a[1], b[1], Math.max(...rest, 0)]); }
  if (a[0] === 2) return pack(1, [a[1], ...singles.slice(0, 3)]);
  return pack(0, singles.slice(0, 5));
}
const catOf = sc => Math.floor(sc / 759375);
// chance to win (ties count half) against n random hands, by simulation
function equity(hole, board, n, iters = 300) {
  if (n <= 0) return 1;
  const used = new Set([...hole, ...board].map(c => c.v + c.s));
  const rest = []; for (const s of PS) for (const v of PR) if (!used.has(v + s)) rest.push({ v, s });
  let w = 0;
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < 2 * n + 5 - board.length; i++) { const j = i + Math.floor(Math.random() * (rest.length - i)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    let p = 0; const bd = board.concat(rest.slice(2 * n, 2 * n + 5 - board.length));
    const me = score(hole.concat(bd)); let best = 0, ties = 0;
    for (let k = 0; k < n; k++) { const s = score([rest[2 * k], rest[2 * k + 1], ...bd]); if (s > best) { best = s; ties = 0; } if (s === best) ties++; }
    if (me > best) w += 1; else if (me === best) w += 1 / (ties + 1);
  }
  return w / iters;
}
const BOTS = [
  { n: 'Big Earl', loose: 0.55, aggr: 0.35, bluff: 0.18 },
  { n: 'Mr. Tanaka', loose: 0.25, aggr: 0.45, bluff: 0.05 },
  { n: 'Gloria', loose: 0.45, aggr: 0.6, bluff: 0.25 },
  { n: 'Dev', loose: 0.3, aggr: 0.3, bluff: 0.08 },
  { n: 'Marco', loose: 0.7, aggr: 0.7, bluff: 0.35 },
  { n: 'Doris', loose: 0.2, aggr: 0.2, bluff: 0.03 }
].map(b => ({ ...b, p: NPCS.find(x => x.n === b.n) }));
const P = { seats: [], board: [], pot: 0, btn: 0, bb: 50, deck: [], street: 0, turn: -1, toCall: 0, minRaise: 0, live: false, wait: null, msg: '', memo: {} };
const bbOf = () => Math.max(10, stop().min * 2);
ROOMS.poker = {
  title: 'Poker room',
  enter() {
    P.bb = bbOf(); P.live = false;
    const buy = Math.min(S.bank, 100 * P.bb);
    if (buy < 20 * P.bb) { $('#gbody').innerHTML = `<div class="gempty">You need at least ${fmt(20 * P.bb)} to sit down at this game.</div>`; return; }
    S.bank -= buy;
    const pool = [...BOTS].sort(() => Math.random() - 0.5);
    P.seats = [{ me: true, p: YOU, n: 'Jack', stack: buy, buy }, ...pool.slice(0, 3).map(b => ({ bot: b, p: b.p, n: b.n, stack: 100 * P.bb * (0.6 + Math.random() * 0.8) | 0 }))];
    P.pool = pool.slice(3);
    P.btn = Math.floor(Math.random() * 4);
    $('#gbody').innerHTML = `<div class="proom"><div class="ptable" id="ptable"></div><aside class="pside"><div class="card2" id="pread"></div><div class="card2" id="pmem"></div><div class="card2 clog"><span class="kick">The table</span><div id="plog" class="log"></div></div></aside><div class="pbar" id="pbar"></div></div>`;
    P.log = []; plog(`You buy in for ${fmt(buy)}. Blinds ${fmt(P.bb / 2)} / ${fmt(P.bb)}.`);
    if (!S.pokerMet) { S.pokerMet = true; save(); setTimeout(() => storySeq([[VERA, '“Poker isn\'t cards, Jackie. It\'s people. And people repeat themselves. Remember what they had every time they bet, and they\'ll tell you what they have tonight.”']], VERA, 'A memory', 'Poker'), 200); }
    this.next();
  },
  leave() {
    const me = P.seats.find(s => s.me); if (!me) return;
    const net = me.stack - me.buy; S.bank += me.stack; S.prog[S.stop].profit += net; S.night.net += net;
    if (net) tally(net, 'Poker');
    P.seats = []; P.live = false; if (P.wait) { P.wait(null); P.wait = null; }
  },
  act(a) {
    if (a === 'deal') return this.next();
    if (a === 'rebuy') { const me = P.seats[0], add = Math.min(S.bank, 100 * P.bb); S.bank -= add; me.stack += add; me.buy += add; plog(`You add ${fmt(add)} to your stack.`); draw(); return; }
    if (P.wait) { const w = P.wait; P.wait = null; w(a); }
  },
  async next() {
    if (P.live) return;
    const me = P.seats[0];
    if (me.stack < P.bb) { draw(); return; }
    // broke regulars leave; someone new sits down
    P.seats.forEach((s, i) => { if (!s.me && s.stack < P.bb) { const b = P.pool.shift() || BOTS[i]; P.pool.push(s.bot); P.seats[i] = { bot: b, p: b.p, n: b.n, stack: 100 * P.bb }; plog(`${s.n} is out. ${b.n} sits down.`); } });
    P.live = true; P.board = []; P.pot = 0; P.deck = deck(); P.street = 0; P.msg = '';
    P.btn = (P.btn + 1) % 4;
    P.seats.forEach(s => { s.cards = [P.deck.pop(), P.deck.pop()]; s.fold = false; s.bet = 0; s.in = 0; s.all = false; s.show = false; s.say = ''; s.acts = []; });
    const sb = (P.btn + 1) % 4, bb = (P.btn + 2) % 4;
    put(sb, P.bb / 2); put(bb, P.bb); P.toCall = P.bb; P.minRaise = P.bb;
    draw();
    for (let st = 0; st < 4; st++) {
      P.street = st;
      if (st === 1) P.board.push(P.deck.pop(), P.deck.pop(), P.deck.pop());
      if (st > 1) P.board.push(P.deck.pop());
      if (st) { P.seats.forEach(s => { s.bet = 0; if (!s.fold) s.say = ''; }); P.toCall = 0; P.minRaise = P.bb; Snd.card(); }
      draw();
      if (alive().length > 1 && alive().filter(s => !s.all).length > 1) await round(st === 0 ? (bb + 1) % 4 : (P.btn + 1) % 4);
      if (!G.kind || G.kind !== 'poker') return;
      if (alive().length === 1) break;
    }
    // showdown (or everyone folded)
    while (P.board.length < 5 && alive().length > 1) P.board.push(P.deck.pop());
    settle();
    P.live = false; draw();
  }
};
const alive = () => P.seats.filter(s => !s.fold);
function put(i, n) { const s = P.seats[i]; n = Math.min(n, s.stack); s.stack -= n; s.bet += n; s.in += n; P.pot += n; if (!s.stack) s.all = true; }
function plog(t) { P.log.push(t); if (P.log.length > 30) P.log.shift(); }
async function round(first) {
  const acted = new Set();
  let i = first, guard = 0;
  while (guard++ < 40) {
    const s = P.seats[i];
    const done = alive().filter(x => !x.all).every(x => acted.has(x) && x.bet === P.toCall) || alive().length === 1;
    if (done) return;
    if (!s.fold && !s.all) {
      P.turn = i; draw();
      const a = s.me ? await human() : await botMove(s);
      if (a === null) return;
      const owe = P.toCall - s.bet;
      if (a === 'fold') { s.fold = true; s.say = 'Fold'; plog(`${s.n} folds.`); }
      else if (a === 'call') { put(i, owe); s.say = owe ? `Call ${fmt(owe)}` : 'Check'; s.acts.push({ st: P.street, a: owe ? 'call' : 'check' }); plog(`${s.n} ${owe ? 'calls ' + fmt(owe) : 'checks'}.`); Snd.chip(); }
      else { // a raise: 'r:<total bet>'
        const to = Math.min(+a.split(':')[1], s.stack + s.bet), add = to - s.bet;
        const raiseBy = to - P.toCall; if (raiseBy >= P.minRaise) P.minRaise = raiseBy;
        put(i, add); P.toCall = Math.max(P.toCall, s.bet);
        s.say = s.all ? 'All in!' : `Raise to ${fmt(s.bet)}`; s.acts.push({ st: P.street, a: 'raise' }); plog(`${s.n} ${s.all ? 'is all in for ' + fmt(s.in) : 'raises to ' + fmt(s.bet)}.`); Snd.chip(); Snd.chip();
        acted.clear();
      }
      acted.add(s);
    }
    i = (i + 1) % 4;
  }
}
function human() { return new Promise(res => { P.wait = res; draw(); }); }
async function botMove(s) {
  await new Promise(r => setTimeout(r, 500 + Math.random() * 600));
  const b = s.bot, opp = alive().length - 1, owe = P.toCall - s.bet;
  const eq = equity(s.cards, P.board, opp, 160);
  const potOdds = owe / (P.pot + owe || 1);
  const strong = eq > 0.55 + 0.15 * (opp - 1) / 2, bluff = Math.random() < b.bluff * (P.street ? 1 : 0.4);
  const fair = 1 / (opp + 1);
  if ((strong && Math.random() < 0.5 + b.aggr / 2) || (bluff && owe <= P.pot * 0.5)) {
    const size = Math.round((P.pot * (0.5 + Math.random() * 0.5) + P.toCall) / P.bb) * P.bb;
    return 'r:' + Math.max(P.toCall + P.minRaise, size);
  }
  if (owe === 0) return 'call';
  if (eq > potOdds * (1.1 - b.loose * 0.5) || (P.street === 0 && eq > fair * (1 - b.loose * 0.45) && owe <= 3 * P.bb)) return 'call';
  return 'fold';
}
function settle() {
  const live = alive();
  P.seats.forEach(s => { if (!s.fold && live.length > 1) s.show = true; });
  // side pots from what each player put in
  const layers = [...new Set(P.seats.map(s => s.in).filter(Boolean))].sort((a, b) => a - b);
  let prev = 0; const won = P.seats.map(() => 0);
  for (const L of layers) {
    const amt = P.seats.reduce((a, s) => a + Math.max(0, Math.min(s.in, L) - prev), 0);
    const elig = P.seats.map((s, i) => i).filter(i => !P.seats[i].fold && P.seats[i].in >= L);
    if (elig.length) {
      const sc = elig.map(i => [i, live.length > 1 ? score(P.seats[i].cards.concat(P.board)) : 1]);
      const top = Math.max(...sc.map(x => x[1])); const wn = sc.filter(x => x[1] === top).map(x => x[0]);
      wn.forEach(i => { won[i] += amt / wn.length; });
    }
    prev = L;
  }
  P.seats.forEach((s, i) => { s.stack += won[i]; if (won[i]) { const sc = live.length > 1 ? score(s.cards.concat(P.board)) : 0; s.say = `Wins ${fmt(won[i])}`; plog(`${s.n} wins ${fmt(won[i])}${live.length > 1 ? ' with ' + CAT[catOf(sc)].toLowerCase() : ''}.`); } });
  // Jack's memory: what each player held when they raised
  if (live.length > 1) P.seats.forEach(s => {
    if (s.me || s.fold) return;
    const m = P.memo[s.n] = P.memo[s.n] || { raises: 0, strong: 0, seen: 0 };
    m.seen++;
    const sc = score(s.cards.concat(P.board)), good = catOf(sc) >= 2 || (catOf(sc) === 1 && Math.floor(sc / 50625) % 15 >= 11);
    const r = s.acts.filter(x => x.a === 'raise').length; if (r) { m.raises++; if (good) m.strong++; }
  });
  P.pot = 0; P.turn = -1;
  const me = P.seats[0];
  if (won[0] > 0) { Snd.win(); coins($('#ptable'), 8); } else if (!me.fold) Snd.lose();
}
function cardHTML2(c, hide) { return hide ? '<i class="pc back"></i>' : `<i class="pc ${c.s === '♥' || c.s === '♦' ? 'r' : ''}"><b>${rname(c.v)}</b>${c.s}</i>`; }
function draw() {
  if (G.kind !== 'poker' || !$('#ptable')) return;
  const me = P.seats[0];
  $('#ptable').innerHTML = `<div class="pfelt"><div class="pboard">${P.board.map(c => cardHTML2(c)).join('')}${'<i class="pc slot"></i>'.repeat(5 - P.board.length)}</div><div class="ppot">Pot <b>${fmt(P.pot)}</b></div>
    ${P.seats.map((s, i) => `<div class="pseat s${i}${P.turn === i ? ' turn' : ''}${s.fold ? ' fold' : ''}">${i === P.btn ? '<span class="pbtn">D</span>' : ''}<div class="pcards">${(s.cards || []).map(c => cardHTML2(c, !s.me && !s.show)).join('')}</div><div class="pwho">${avatar(s.p)}<div><b>${esc(s.n)}</b><span>${fmt(s.stack)}</span></div></div>${s.bet ? `<span class="pbet">${fmt(s.bet)}</span>` : ''}${s.say ? `<span class="psay">${esc(s.say)}</span>` : ''}</div>`).join('')}</div>`;
  // Jack's read: his exact odds and what his memory says
  const opp = alive().length - 1;
  const eq = me.cards && !me.fold && P.live ? equity(me.cards, P.board, opp, 400) : null;
  const owe = P.toCall - (me.bet || 0), po = owe > 0 ? owe / (P.pot + owe) : 0;
  const hand = me.cards && P.board.length >= 3 ? CAT[catOf(score(me.cards.concat(P.board)))] : me.cards ? (me.cards[0].v === me.cards[1].v ? 'Pocket pair' : 'Two cards') : '';
  $('#pread').innerHTML = `<span class="kick">Your read</span>${eq === null ? '<span class="lbl">Waiting for the deal.</span>' : `<div class="orow"><span>Win chance vs ${opp} player${opp > 1 ? 's' : ''}</span><b>${Math.round(eq * 100)}%</b><div class="bar2"><i style="width:${eq * 100}%"></i></div></div><div class="orow"><span>${esc(hand)}</span><b></b></div>${owe > 0 ? `<div class="orow"><span>Pot odds: you need</span><b>${Math.round(po * 100)}%</b></div><span class="lbl">${eq > po ? 'Calling is profitable.' : 'Calling loses money long-term.'}</span>` : ''}`}`;
  const memo = P.seats.filter(s => !s.me).map(s => { const m = P.memo[s.n]; return `<div class="pm">${avatar(s.p)}<div><b>${esc(s.n)}</b><span class="lbl">${!m || !m.raises ? (m ? `Seen ${m.seen} showdown${m.seen > 1 ? 's' : ''}. Hasn't shown a raise yet.` : 'No showdowns yet. Watch.') : `When ${esc(s.n.split(' ').pop())} raises, you've seen a real hand <b>${m.strong} of ${m.raises}</b> times.`}</span></div></div>`; }).join('');
  $('#pmem').innerHTML = `<span class="kick">Your memory · showdowns</span>${memo}`;
  $('#plog').innerHTML = P.log.slice(-8).map(l => `<div>${l}</div>`).join('');
  // controls
  let bar = '';
  if (P.wait && P.turn === 0) {
    const half = Math.round((P.pot / 2 + P.toCall) / P.bb) * P.bb, pot = Math.round((P.pot + 2 * P.toCall) / P.bb) * P.bb, minTo = P.toCall + P.minRaise, all = me.stack + me.bet;
    const r1 = Math.min(all, Math.max(minTo, half)), r2 = Math.min(all, Math.max(minTo, pot));
    bar = `<button class="btn" data-g="fold">Fold</button><button class="btn primary" data-g="call">${owe > 0 ? `Call ${fmt(Math.min(owe, me.stack))}` : 'Check'}</button>${all > P.toCall ? `<button class="btn" data-g="r:${r1}">Raise ${fmt(r1)}</button>${r2 > r1 ? `<button class="btn" data-g="r:${r2}">Raise ${fmt(r2)}</button>` : ''}<button class="btn" data-g="r:${all}">All in</button>` : ''}`;
  } else if (!P.live) {
    bar = me.stack >= P.bb ? `<button class="btn primary act" data-g="deal">Deal next hand</button>` : `<span class="lbl">You're out of chips.</span>`;
    if (me.stack < 50 * P.bb && S.bank > P.bb * 20) bar += `<button class="btn" data-g="rebuy">Add chips</button>`;
  } else bar = `<span class="lbl">${esc(P.seats[P.turn] ? P.seats[P.turn].n : '')} to act…</span>`;
  $('#pbar').innerHTML = bar;
  bankHUD();
}

/* ============================================================
   SLOTS: Bóveda de Oro. 5 reels, 3 rows, 20 lines.
   Wilds (Walt's book) pay and substitute. Three or more safes: free spins, the multiplier climbs with every win.
   Vault keys on reels 1, 3 and 5: crack the vault, a pick-until-the-alarm bonus.
   ============================================================ */
const SYM = {
  W: { i: '📕', n: 'Wild', c: '#b8f25c', pay: [0, 0, 25, 120, 600] },
  S: { i: '💰', n: 'Safe', c: '#ffd36b', pay: [0, 0, 2, 10, 50] }, // scatter, pays total bet
  K: { i: '🗝️', n: 'Vault key', c: '#5fd3ff', pay: [0, 0, 0, 0, 0] },
  D: { i: '💎', n: 'Diamond', c: '#7dd3fc', pay: [0, 0, 20, 80, 300] },
  T: { i: '🥃', n: 'Tequila', c: '#fbbf24', pay: [0, 0, 15, 50, 200] },
  C: { i: '💀', n: 'Calavera', c: '#f472b6', pay: [0, 0, 12, 40, 150] },
  G: { i: '🎺', n: 'Trumpet', c: '#facc15', pay: [0, 0, 10, 30, 100] },
  P: { i: '🌶️', n: 'Chili', c: '#ef4444', pay: [0, 0, 6, 20, 60] },
  L: { i: '🍋', n: 'Lime', c: '#84cc16', pay: [0, 0, 5, 15, 50] },
  A: { i: 'A', n: 'Ace', c: '#e5e7eb', pay: [0, 0, 3, 10, 30] },
  J: { i: 'J', n: 'Jack', c: '#cbd5e1', pay: [0, 0, 2, 10, 30] }
};
const STRIP = 'JAKLJPGAJCLTWJAPKDJLSGACJPLTAWJGDLPAJ'.split(''); // weights per reel
const REELS = [0, 1, 2, 3, 4].map(r => STRIP.filter(s => s !== 'K' || r % 2 === 0));
const LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [0, 1, 1, 1, 0], [2, 1, 1, 1, 2], [1, 0, 1, 2, 1], [1, 2, 1, 0, 1], [0, 1, 0, 1, 0], [2, 1, 2, 1, 2], [1, 1, 0, 1, 1], [1, 1, 2, 1, 1], [0, 2, 0, 2, 0], [2, 0, 2, 0, 2], [0, 2, 2, 2, 0]];
const SL = { bet: 0, grid: null, spinning: false, free: 0, mult: 1, freeWin: 0, auto: 0, last: null, vault: null };
const betSteps = () => { const m = stop().min; return [m / 5, m / 2, m, m * 2, m * 4, m * 10].map(v => Math.max(1, Math.round(v))); };
const spinGrid = () => [0, 1, 2, 3, 4].map(r => { const st = REELS[r], o = Math.floor(Math.random() * st.length); return [0, 1, 2].map(k => st[(o + k) % st.length]); });
function evalGrid(g, bet) {
  const lb = bet / 20, wins = [];
  LINES.forEach((ln, li) => {
    const syms = ln.map((row, r) => g[r][row]);
    let base = syms.find(s => s !== 'W') || 'W'; if (base === 'S' || base === 'K') base = 'W';
    let n = 0; for (const s of syms) { if (s === base || s === 'W') n++; else break; }
    if (base !== 'W' && syms[0] === 'W') { let wn = 0; for (const s of syms) { if (s === 'W') wn++; else break; } const wp = SYM.W.pay[wn - 1] || 0; if (wp * lb > (SYM[base].pay[n - 1] || 0) * lb) { base = 'W'; n = wn; } }
    const pay = (SYM[base].pay[n - 1] || 0) * lb * (syms.slice(0, n).includes('W') && base !== 'W' ? 2 : 1);
    if (pay > 0) wins.push({ li, n, s: base, pay, cells: ln.slice(0, n).map((row, r) => [r, row]) });
  });
  const sc = []; g.forEach((col, r) => col.forEach((s, k) => { if (s === 'S') sc.push([r, k]); }));
  const scPay = (SYM.S.pay[sc.length - 1] || 0) * bet;
  const keys = [0, 2, 4].every(r => g[r].includes('K'));
  return { wins, sc, scPay, keys, total: wins.reduce((a, w) => a + w.pay, 0) + scPay };
}
ROOMS.slots = {
  title: 'Bóveda de Oro',
  enter() {
    const steps = betSteps(); if (!steps.includes(SL.bet)) SL.bet = steps[2];
    SL.grid = SL.grid || spinGrid(); SL.free = 0; SL.mult = 1; SL.spinning = false; SL.vault = null;
    $('#gbody').innerHTML = `<div class="sroom"><div class="smachine"><div class="stop2"><b>BÓVEDA DE ORO</b><span id="sinfo">20 lines · 3 safes = free spins · keys on 1, 3, 5 = the vault</span></div>
      <div class="sreels" id="sreels">${[0, 1, 2, 3, 4].map(r => `<div class="sreel" data-r="${r}"><div class="sstrip"></div></div>`).join('')}<svg class="slines" id="slines" viewBox="0 0 500 300" preserveAspectRatio="none"></svg></div>
      <div class="swin" id="swin"></div></div>
      <div class="sbar"><div class="sbet"><button class="btn" data-g="bet-">−</button><div><span class="lbl">Bet</span><b id="sbet"></b></div><button class="btn" data-g="bet+">+</button></div><button class="btn primary sspin" data-g="spin" id="sspin">Spin</button><button class="btn" data-g="auto" id="sauto">Auto 10</button></div>
      <details class="spay"><summary>Paytable</summary><div class="sptab">${Object.entries(SYM).map(([k, s]) => `<div><span class="sy" style="--c:${s.c}">${s.i}</span><span>${s.n}</span><b>${k === 'K' ? 'Vault bonus' : k === 'S' ? `3: ${s.pay[2]}× · 4: ${s.pay[3]}× · 5: ${s.pay[4]}× bet + free spins` : s.pay.slice(2).map((p, i) => `${i + 3}: ${p}`).join(' · ')}</b></div>`).join('')}</div><span class="lbl">Line pays are per line bet (total ÷ 20). A wild in a win doubles it.</span></details></div>`;
    this.paint(SL.grid, true); this.ui();
  },
  leave() { SL.auto = 0; },
  act(a) {
    const steps = betSteps(), i = steps.indexOf(SL.bet);
    if (a === 'bet-' && !SL.spinning && !SL.free) { SL.bet = steps[Math.max(0, i - 1)]; this.ui(); }
    if (a === 'bet+' && !SL.spinning && !SL.free) { SL.bet = steps[Math.min(steps.length - 1, i + 1)]; this.ui(); }
    if (a === 'spin') this.spin();
    if (a === 'auto') { SL.auto = SL.auto ? 0 : 10; this.ui(); if (SL.auto) this.spin(); }
    if (a.startsWith('pick:')) vaultPick(+a.slice(5));
  },
  ui() {
    if (G.kind !== 'slots') return;
    $('#sbet').textContent = fmt(SL.bet);
    const sp = $('#sspin'); sp.disabled = SL.spinning || !!SL.vault || (!SL.free && S.bank < SL.bet);
    sp.textContent = SL.free ? `Free spin (${SL.free} left)` : 'Spin';
    $('#sauto').textContent = SL.auto ? `Stop (${SL.auto})` : 'Auto 10';
    $('#sinfo').innerHTML = SL.free ? `<span class="sfree">FREE SPINS · ${SL.free} left · multiplier ×${SL.mult} · won ${fmt(SL.freeWin)}</span>` : '20 lines · 3 safes = free spins · keys on 1, 3, 5 = the vault';
    document.querySelector('.smachine').classList.toggle('free', !!SL.free);
    bankHUD();
  },
  paint(g, now) {
    $$('.sreel').forEach((el, r) => {
      const strip = el.querySelector('.sstrip');
      strip.style.transition = 'none'; strip.style.transform = 'translateY(0)';
      strip.innerHTML = g[r].map(s => tile(s)).join('');
    });
  },
  async spin() {
    if (SL.spinning || SL.vault) return;
    const free = SL.free > 0;
    if (!free) { if (S.bank < SL.bet) { SL.auto = 0; this.ui(); toast('Not enough in the bankroll for that bet.'); return; } money(-SL.bet, ''); }
    else { SL.free--; }
    SL.spinning = true; $('#swin').innerHTML = ''; $('#slines').innerHTML = ''; this.ui();
    const g = spinGrid(); SL.grid = g;
    // a near miss builds suspense: two safes down and the last reels slow right down
    let safes = 0;
    const reels = $$('.sreel');
    for (let r = 0; r < 5; r++) {
      const strip = reels[r].querySelector('.sstrip'), n = 18 + r * 6 + (safes >= 2 ? 14 : 0);
      const filler = Array.from({ length: n }, () => pick(REELS[r]));
      strip.style.transition = 'none';
      strip.innerHTML = [...g[r], ...filler].map(s => tile(s)).join('');
      strip.style.transform = `translateY(-${(n) * 100 / (n + 3)}%)`;
      reels[r].classList.toggle('tease', safes >= 2);
    }
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let r = 0; r < 5; r++) {
      const strip = reels[r].querySelector('.sstrip'), d = 0.55 + r * 0.28 + (reels[r].classList.contains('tease') ? 0.9 : 0);
      strip.style.transition = `transform ${d}s cubic-bezier(.2,.75,.25,1.08)`; strip.style.transform = 'translateY(0)';
    }
    Snd.shuffle();
    for (let r = 0; r < 5; r++) {
      await new Promise(res => setTimeout(res, (r ? 280 : 550) + (safes >= 2 ? 900 : 0)));
      Snd.card(); if (g[r].includes('S')) { safes++; Snd.tick(); if (safes >= 2 && r < 4) { for (let k = r + 1; k < 5; k++) reels[k].classList.add('tease'); } }
    }
    await new Promise(res => setTimeout(res, 350));
    reels.forEach(el => el.classList.remove('tease'));
    SL.spinning = false;
    const ev = evalGrid(g, SL.bet), win = ev.total * (free ? SL.mult : 1);
    showWins(ev, win, free);
    if (win > 0) { money(win, free ? `Free spin ×${SL.mult}` : 'Slots'); if (free) { SL.freeWin += win; SL.mult = Math.min(10, SL.mult + 1); } }
    if (ev.sc.length >= 3) {
      const add = { 3: 8, 4: 12, 5: 20 }[ev.sc.length];
      await banner(free ? `+${add} FREE SPINS` : `${add} FREE SPINS`, `Three safes! Every win in the bonus raises the multiplier.`);
      if (!free) { SL.mult = 1; SL.freeWin = 0; } SL.free += add; Snd.level(); confetti(80);
    }
    if (ev.keys) { await openVault(); }
    if (free && SL.free === 0) await banner(`BONUS OVER`, `Free spins paid ${fmt(SL.freeWin)}.`), SL.mult = 1;
    save(); this.ui();
    if (SL.free > 0) setTimeout(() => this.spin(), 900);
    else if (SL.auto > 0) { SL.auto--; this.ui(); if (SL.auto > 0) setTimeout(() => this.spin(), 700); }
  }
};
function tile(s) { const y = SYM[s]; return `<div class="stile s${s}" style="--c:${y.c}"><span>${y.i}</span></div>`; }
function showWins(ev, win, free) {
  const svg = $('#slines'); if (!svg) return;
  const pal = ['#b8f25c', '#ffd36b', '#5fd3ff', '#ff6fb5', '#f97316', '#a78bfa'];
  svg.innerHTML = ev.wins.map((w, k) => `<polyline points="${LINES[w.li].map((row, r) => `${50 + r * 100},${50 + row * 100}`).join(' ')}" stroke="${pal[k % pal.length]}" />`).join('');
  $$('.stile').forEach(el => el.classList.remove('hit'));
  const reels = $$('.sreel');
  const hit = (r, row) => { const t = reels[r].querySelectorAll('.stile')[row]; if (t) t.classList.add('hit'); };
  ev.wins.forEach(w => w.cells.forEach(([r, row]) => hit(r, row)));
  if (ev.sc.length >= 3) ev.sc.forEach(([r, row]) => hit(r, row));
  if (ev.keys) SL.grid.forEach((col, r) => col.forEach((s, row) => { if (s === 'K') hit(r, row); }));
  const x = win / SL.bet;
  const big = x >= 50 ? 'MEGA WIN' : x >= 15 ? 'BIG WIN' : x >= 5 ? 'NICE WIN' : '';
  $('#swin').innerHTML = win > 0 ? `<div class="swamt${big ? ' big' : ''}">${big ? `<span>${big}</span>` : ''}<b id="scount">${fmt(0)}</b>${free && SL.mult > 1 ? `<i>×${SL.mult}</i>` : ''}</div>` : '';
  if (win > 0) {
    const el = $('#scount'), t0 = performance.now(), dur = big ? 1600 : 500;
    const step = now => { const p = Math.min(1, (now - t0) / dur); el.textContent = fmt(Math.round(win * p * 100) / 100); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    if (big) { Snd.bj(); confetti(big === 'MEGA WIN' ? 160 : 70); } else Snd.win();
    coins($('#sreels'), Math.min(14, 3 + Math.round(x)));
  }
}
function banner(title, text) {
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'sbanner';
    el.innerHTML = `<div><b>${title}</b><span>${text}</span><button class="btn primary">Go</button></div>`;
    $('.smachine').appendChild(el);
    const done = () => { el.remove(); res(); };
    el.querySelector('button').onclick = done; setTimeout(() => el.isConnected && done(), 3500);
  });
}
// The vault: twelve deposit boxes. Pick until you hit the alarm. One box holds the collect-all, one the ×2.
function openVault() {
  return new Promise(res => {
    const boxes = Array.from({ length: 12 }, () => ({ v: pick([2, 3, 5, 5, 8, 10, 15, 25]) }));
    const a1 = Math.floor(Math.random() * 12); boxes[a1] = { alarm: true };
    let a2; do { a2 = Math.floor(Math.random() * 12); } while (a2 === a1); boxes[a2] = { alarm: true };
    let x2; do { x2 = Math.floor(Math.random() * 12); } while (x2 === a1 || x2 === a2); boxes[x2] = { dbl: true };
    SL.vault = { boxes, total: 0, mult: 1, done: res, picks: 0 };
    const el = document.createElement('div'); el.className = 'svault'; el.id = 'svault';
    el.innerHTML = `<div class="vin"><span class="kick">Vault bonus</span><b>Crack Castañeda's vault</b><span class="lbl">Pick boxes. Each pays a multiple of your bet. Two alarms are hidden in there: find one and you run.</span><div class="vgrid">${boxes.map((b, i) => `<button class="vbox" data-g="pick:${i}">🔒</button>`).join('')}</div><div class="vtot">Vault: <b id="vtot">${fmt(0)}</b></div></div>`;
    $('.smachine').appendChild(el); Snd.level(); ROOMS.slots.ui();
  });
}
function vaultPick(i) {
  const V = SL.vault; if (!V) return;
  const btn = $(`.vbox[data-g="pick:${i}"]`); if (!btn || btn.disabled) return;
  const b = V.boxes[i]; btn.disabled = true; V.picks++;
  if (b.alarm) {
    btn.textContent = '🚨'; btn.classList.add('alarm'); Snd.alarm();
    $$('.vbox').forEach((x, k) => { if (!x.disabled) { x.disabled = true; const bb = V.boxes[k]; x.textContent = bb.alarm ? '🚨' : bb.dbl ? '×2' : `${bb.v}×`; x.classList.add('shown'); } });
    const win = V.total * SL.bet * V.mult;
    setTimeout(() => { $('#svault') && $('#svault').remove(); if (win > 0) { money(win, 'Vault'); } const d = V.done; SL.vault = null; banner('VAULT CRACKED', `You got out with ${fmt(win)}.`).then(d); if (win > 0) { confetti(90); Snd.bj(); } ROOMS.slots.ui(); }, 1300);
    return;
  }
  if (b.dbl) { V.mult *= 2; btn.textContent = '×2'; btn.classList.add('gold'); Snd.level(); }
  else { V.total += b.v; btn.textContent = `${b.v}×`; btn.classList.add('open'); Snd.coins(); }
  $('#vtot').textContent = `${fmt(V.total * SL.bet * V.mult)}${V.mult > 1 ? ` (×${V.mult})` : ''}`;
}
window.SLOTS_TEST = { spinGrid, evalGrid, SL };
window.POKER_TEST = { score, equity, CAT, catOf };
})();
