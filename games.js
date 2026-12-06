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
  el.innerHTML = `<header class="ghead"><button class="btn sm" data-g="back" aria-label="Back to the casino floor">‹ Floor</button><div class="gtt"><span class="kick" id="gkick"></span><b id="gtitle"></b></div><div class="gbank"><span>Bankroll</span><b id="gbank"></b></div></header><div class="gbody" id="gbody"></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-g]'); if (!b || b.disabled) return;
    Snd.init();
    const a = b.dataset.g;
    if (a === 'back') return closeRoom();
    if (a === 'open') return openRoom(b.dataset.room, b.dataset.arg);
    ROOMS[G.kind] && ROOMS[G.kind].act && ROOMS[G.kind].act(a, b);
  });
  return el;
}
const ROOMS = {};
function bankHUD() { const b = $('#gbank'); if (b) b.textContent = fmt(S.bank); }
window.gBank = bankHUD;
function openRoom(kind, arg) {
  if (!gunlocked()) { toast('Finish training at La Perla first.'); return; }
  if (typeof phase !== 'undefined' && (phase !== 'bet' || busy)) { toast('Finish this hand first.'); return; }
  if (G.kind && ROOMS[G.kind].leave) ROOMS[G.kind].leave();
  refund();
  const el = shell(); el.hidden = false; G.kind = kind; el.dataset.room = kind;
  const r = ROOMS[kind];
  $('#gkick').textContent = `${stop().name} · ${stop().where}`;
  r.enter(arg); $('#gtitle').textContent = r.title; bankHUD(); save();
}
function closeRoom() {
  if (G.kind && ROOMS[G.kind].held && ROOMS[G.kind].held()) { toast('Let the bonus finish first.'); return; }
  if (G.kind && ROOMS[G.kind].leave) ROOMS[G.kind].leave();
  G.kind = null; const el = $('#gview'); if (el) el.hidden = true;
  if (typeof view !== 'undefined') view = 'floor';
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
      ['tumble', 'Slots', 'Six machines: tumbling pay-anywhere grids, multiplier stones, 4,096 ways, and the classics. Every one has a bonus you can buy.', '🎰']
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
   SLOTS: three machines on one engine. 5 reels, 3 rows, 20 lines.
   Each has its own bonus, which you can land by spinning or buy outright.
   ============================================================ */
/*CORE*/
const LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [0, 1, 1, 1, 0], [2, 1, 1, 1, 2], [1, 0, 1, 2, 1], [1, 2, 1, 0, 1], [0, 1, 0, 1, 0], [2, 1, 2, 1, 2], [1, 1, 0, 1, 1], [1, 1, 2, 1, 1], [0, 2, 0, 2, 0], [2, 0, 2, 0, 2], [0, 2, 2, 2, 0]];
const MACH = {
  boveda: {
    n: 'Bóveda de Oro', tag: 'Free spins with a climbing multiplier, and Castañeda\'s vault.', c1: '#d4a017', c2: '#3a1d0b',
    wild: 'W', scatter: 'S', strip: 'JAKLJPGAJCLTWJAPKDJLSGACJPLTAWJGDLPAJ', only: { K: [0, 2, 4] },
    sym: {
      W: { i: '📕', n: 'Walt\'s book (wild)', c: '#b8f25c', pay: [0, 0, 25, 120, 600] }, S: { i: '💰', n: 'Safe (scatter)', c: '#ffd36b', pay: [0, 0, 2, 10, 50] },
      K: { i: '🗝️', n: 'Vault key', c: '#5fd3ff', pay: [0, 0, 0, 0, 0] }, D: { i: '💎', n: 'Diamond', c: '#7dd3fc', pay: [0, 0, 20, 80, 300] },
      T: { i: '🥃', n: 'Tequila', c: '#fbbf24', pay: [0, 0, 15, 50, 200] }, C: { i: '💀', n: 'Calavera', c: '#f472b6', pay: [0, 0, 12, 40, 150] },
      G: { i: '🎺', n: 'Trumpet', c: '#facc15', pay: [0, 0, 10, 30, 100] }, P: { i: '🌶️', n: 'Chili', c: '#ef4444', pay: [0, 0, 6, 20, 60] },
      L: { i: '🍋', n: 'Lime', c: '#84cc16', pay: [0, 0, 5, 15, 50] }, A: { i: 'A', n: 'Ace', c: '#e5e7eb', pay: [0, 0, 3, 10, 30] }, J: { i: 'J', n: 'Jack', c: '#cbd5e1', pay: [0, 0, 2, 10, 30] }
    },
    bonus: 'free', buy: 90, buyN: 'Buy 10 free spins', rules: '3 safes anywhere: free spins (8, 12 or 20). Every win in free spins raises the multiplier, up to ×10. Keys on reels 1, 3 and 5: the vault, pick boxes until you find an alarm.'
  },
  coyote: {
    n: 'El Coyote', tag: 'Three casitas, one hungry coyote. Land houses, then he blows them up a size.', c1: '#f97316', c2: '#3b1406',
    wild: 'W', cash: 'M', strip: 'QKMQAHQKBMQSAKQHMKAQBKMAQSKHQAMKB', only: {},
    sym: {
      W: { i: '🐺', n: 'Coyote (wild)', c: '#fb923c', pay: [0, 0, 20, 100, 500] }, M: { i: '🏠', n: 'Money casa', c: '#fde047', pay: [0, 0, 0, 0, 0] },
      H: { i: '🏚️', n: 'Brick house', c: '#f87171', pay: [0, 0, 12, 40, 160] }, B: { i: '🛖', n: 'Straw hut', c: '#fcd34d', pay: [0, 0, 8, 25, 100] },
      S: { i: '🌵', n: 'Cactus', c: '#4ade80', pay: [0, 0, 6, 20, 70] }, A: { i: 'A', n: 'Ace', c: '#fed7aa', pay: [0, 0, 3, 10, 30] },
      K: { i: 'K', n: 'King', c: '#fdba74', pay: [0, 0, 3, 8, 25] }, Q: { i: 'Q', n: 'Queen', c: '#fb923c', pay: [0, 0, 2, 6, 20] }
    },
    bonus: 'hold', buy: 70, buyN: 'Buy Hold & Blow', rules: '6 or more money casas: Hold & Blow. They stick, you get 3 respins, and every new casa resets them to 3. When the coyote lands he huffs and every casa grows a size: value ×2, twice at most. Fill all 15 for a ×100 bonus.'
  },
  catrina: {
    n: 'La Catrina', tag: 'Día de Muertos. Three marigolds spin her wheel.', c1: '#e879f9', c2: '#2a0b33',
    wild: 'W', scatter: 'F', strip: 'QKAQRKVQAFKQCRAKQVKAQWCKQARQKVAQK', only: {},
    sym: {
      W: { i: '💀', n: 'La Catrina (wild)', c: '#f0abfc', pay: [0, 0, 25, 120, 600] }, F: { i: '🌼', n: 'Marigold (scatter)', c: '#fbbf24', pay: [0, 0, 2, 8, 40] },
      C: { i: '🕯️', n: 'Candle', c: '#fde68a', pay: [0, 0, 15, 50, 200] }, V: { i: '🎻', n: 'Violin', c: '#c084fc', pay: [0, 0, 10, 30, 120] },
      R: { i: '🌹', n: 'Rose', c: '#f43f5e', pay: [0, 0, 8, 25, 90] }, A: { i: 'A', n: 'Ace', c: '#f5d0fe', pay: [0, 0, 3, 10, 30] },
      K: { i: 'K', n: 'King', c: '#e9d5ff', pay: [0, 0, 3, 8, 25] }, Q: { i: 'Q', n: 'Queen', c: '#d8b4fe', pay: [0, 0, 2, 6, 20] }
    },
    bonus: 'wheel', buy: 60, buyN: 'Buy a wheel spin', rules: '3 or more marigolds: spin La Catrina\'s wheel for up to ×500 your bet. “Again ×2” spins again and doubles the result.'
  }
};
const rnd = a => a[Math.floor(Math.random() * a.length)];
const reelsOf = m => m.reels || (m.reels = [0, 1, 2, 3, 4].map(r => m.strip.split('').filter(s => !m.only[s] || m.only[s].includes(r))));
const CASHV = [1, 1, 1, 1, 2, 2, 2, 3, 3, 5, 5, 10, 25];
function spinGrid(m) {
  const R = reelsOf(m);
  return [0, 1, 2, 3, 4].map(r => { const st = R[r], o = Math.floor(Math.random() * st.length); return [0, 1, 2].map(k => { const s = st[(o + k) % st.length]; return { s, v: s === m.cash ? rnd(CASHV) : 0 }; }); });
}
function evalGrid(m, g, bet) {
  const lb = bet / 20, wins = [], W = m.wild, S = m.sym;
  const special = x => x === m.scatter || x === m.cash || x === 'K';
  LINES.forEach((ln, li) => {
    const syms = ln.map((row, r) => g[r][row].s);
    let base = syms.find(x => x !== W) || W; if (special(base)) base = W;
    let n = 0; for (const x of syms) { if (x === base || x === W) n++; else break; }
    if (base !== W && syms[0] === W) { let wn = 0; for (const x of syms) { if (x === W) wn++; else break; } if ((S[W].pay[wn - 1] || 0) > (S[base].pay[n - 1] || 0) * 2) { base = W; n = wn; } }
    const pay = (S[base].pay[n - 1] || 0) * lb * (base !== W && syms.slice(0, n).includes(W) ? 2 : 1);
    if (pay > 0) wins.push({ li, n, s: base, pay, cells: ln.slice(0, n).map((row, r) => [r, row]) });
  });
  const sc = [], cash = []; g.forEach((col, r) => col.forEach((c, k) => { if (c.s === m.scatter) sc.push([r, k]); if (c.s === m.cash) cash.push({ i: r * 3 + k, v: c.v }); }));
  const scPay = m.scatter ? (S[m.scatter].pay[sc.length - 1] || 0) * bet : 0;
  const keys = m.only.K ? [0, 2, 4].every(r => g[r].some(c => c.s === 'K')) : false;
  return { wins, sc, scPay, keys, cash, total: wins.reduce((a, w) => a + w.pay, 0) + scPay };
}
// Hold & Blow: houses stick, 3 respins, a new house resets them. The coyote grows every house a size.
function holdSteps(start) {
  const cells = Array(15).fill(null); start.forEach(c => { cells[c.i] = c.v; });
  let level = 0, left = 3; const steps = [];
  while (left > 0 && cells.some(c => c === null)) {
    left--; const landed = []; let huff = false;
    for (let i = 0; i < 15; i++) if (cells[i] === null) {
      const r = Math.random();
      if (r < 0.075) { cells[i] = rnd(CASHV); landed.push(i); }
      else if (r < 0.081 && level < 2 && !huff) huff = true;
    }
    if (huff) { level++; for (let i = 0; i < 15; i++) if (cells[i] !== null) cells[i] *= 2; }
    if (landed.length || huff) left = 3;
    steps.push({ cells: cells.slice(), landed, huff, level, left });
  }
  const full = cells.every(c => c !== null);
  return { steps, total: cells.reduce((a, c) => a + (c || 0), 0) + (full ? 100 : 0), full, level };
}
const WHEEL = [5, 10, 8, 20, 6, 'x2', 12, 50, 8, 15, 6, 100, 10, 25, 5, 'x2', 12, 40, 8, 500];
function wheelSpin() { let mult = 1, seq = []; for (;;) { const k = Math.floor(Math.random() * WHEEL.length); seq.push(k); if (WHEEL[k] === 'x2' && seq.length < 4) { mult *= 2; continue; } const v = WHEEL[k] === 'x2' ? 20 : WHEEL[k]; return { seq, total: v * mult, mult }; } }
function vaultBoxes() {
  const boxes = Array.from({ length: 12 }, () => ({ v: rnd([2, 3, 5, 5, 8, 10, 15, 25]) }));
  const ids = [...Array(12).keys()].sort(() => Math.random() - 0.5); boxes[ids[0]] = { alarm: true }; boxes[ids[1]] = { alarm: true }; boxes[ids[2]] = { dbl: true };
  return boxes;
}
/*ENDCORE*/
const SL = { id: 'boveda', bet: 0, grid: null, spinning: false, free: 0, mult: 1, freeWin: 0, auto: 0, vault: null, buyArm: false, busy: false };
const MM = () => MACH[SL.id];
const betSteps = () => { const m = stop().min; return [m / 5, m / 2, m, m * 2, m * 4, m * 10].map(v => Math.max(1, Math.round(v))); };
const wait = ms => new Promise(r => setTimeout(r, ms));
ROOMS.slots = {
  title: 'Slots',
  enter(id) {
    if (id && MACH[id]) SL.id = id;
    const m = MM(); this.title = m.n;
    const steps = betSteps(); if (!steps.includes(SL.bet)) SL.bet = steps[2];
    SL.grid = spinGrid(m); SL.free = 0; SL.mult = 1; SL.spinning = false; SL.vault = null; SL.busy = false; SL.buyArm = false; SL.auto = 0;
    $('#gbody').innerHTML = `<div class="sroom">${machChips(SL.id)}
      <div class="smachine" style="--c1:${m.c1};--c2:${m.c2}"><div class="stop2"><b>${m.n.toUpperCase()}</b><span id="sinfo">${m.tag}</span></div>
      <div class="sreels" id="sreels">${[0, 1, 2, 3, 4].map(r => `<div class="sreel" data-r="${r}"><div class="sstrip"></div></div>`).join('')}<svg class="slines" id="slines" viewBox="0 0 500 300" preserveAspectRatio="none"></svg></div>
      <div class="swin" id="swin"></div></div>
      <div class="sbar"><div class="sbet"><button class="btn" data-g="bet-" aria-label="Lower bet">−</button><div><span class="lbl">Bet</span><b id="sbet"></b></div><button class="btn" data-g="bet+" aria-label="Raise bet">+</button></div><button class="btn primary sspin" data-g="spin" id="sspin">Spin</button><button class="btn" data-g="auto" id="sauto">Auto 10</button><button class="btn sbuy" data-g="buy" id="sbuy"></button></div>
      <details class="spay"><summary>Paytable and rules</summary><p class="lbl">${m.rules}</p><div class="sptab">${Object.entries(m.sym).map(([k, s]) => `<div><span class="sy">${s.i}</span><span>${s.n}</span><b>${s.pay.some(Boolean) ? s.pay.slice(2).map((p, i) => `${i + 3}: ${p}${k === m.scatter ? '× bet' : ''}`).join(' · ') : 'Bonus'}</b></div>`).join('')}</div><span class="lbl">Line pays are per line bet (total ÷ 20). A wild in a line win doubles it. About a 95% return.</span></details></div>`;
    this.paint(SL.grid); this.ui();
  },
  held: () => SL.spinning || SL.busy || SL.free > 0,
  leave() { SL.auto = 0; },
  act(a) {
    if (a.startsWith('mach:')) { if (!SL.spinning && !SL.busy && !SL.free) { const k = a.slice(5); if (MOD[k]) { SL.auto = 0; G.kind = 'tumble'; $('#gview').dataset.room = 'tumble'; ROOMS.tumble.enter(k); $('#gtitle').textContent = ROOMS.tumble.title; return; } this.enter(k); $('#gtitle').textContent = MM().n; } return; }
    const steps = betSteps(), i = steps.indexOf(SL.bet), idle = !SL.spinning && !SL.busy && !SL.free;
    if (a === 'bet-' && idle) { SL.bet = steps[Math.max(0, i - 1)]; SL.buyArm = false; this.ui(); }
    if (a === 'bet+' && idle) { SL.bet = steps[Math.min(steps.length - 1, i + 1)]; SL.buyArm = false; this.ui(); }
    if (a === 'spin') this.spin();
    if (a === 'auto') { SL.auto = SL.auto ? 0 : 10; this.ui(); if (SL.auto) this.spin(); }
    if (a === 'buy' && idle) { const cost = MM().buy * SL.bet; if (!SL.buyArm) { SL.buyArm = true; this.ui(); setTimeout(() => { SL.buyArm = false; this.ui(); }, 3500); return; } if (S.bank < cost) { toast('Not enough in the bankroll.'); return; } SL.buyArm = false; money(-cost, ''); this.ui(); runBonus(true); }
    if (a.startsWith('pick:')) vaultPick(+a.slice(5));
  },
  ui() {
    if (G.kind !== 'slots' || !$('#sbet')) return;
    const m = MM();
    $('#sbet').textContent = fmt(SL.bet);
    const sp = $('#sspin'); sp.disabled = SL.spinning || SL.busy || (!SL.free && S.bank < SL.bet);
    sp.textContent = SL.free ? `Free spin (${SL.free} left)` : 'Spin';
    $('#sauto').textContent = SL.auto ? `Stop (${SL.auto})` : 'Auto 10';
    const b = $('#sbuy'); b.disabled = SL.spinning || SL.busy || !!SL.free || S.bank < m.buy * SL.bet;
    b.innerHTML = SL.buyArm ? `Tap again: pay ${fmt(m.buy * SL.bet)}` : `${m.buyN} · ${fmt(m.buy * SL.bet)}`;
    b.classList.toggle('arm', SL.buyArm);
    $('#sinfo').innerHTML = SL.free ? `<span class="sfree">FREE SPINS · ${SL.free} left · ×${SL.mult} · won ${fmt(SL.freeWin)}</span>` : m.tag;
    $('.smachine').classList.toggle('free', !!SL.free);
    bankHUD();
  },
  paint(g) { $$('.sreel').forEach((el, r) => { const st = el.querySelector('.sstrip'); st.style.transition = 'none'; st.style.transform = 'translateY(0)'; st.innerHTML = g[r].map(c => tile(c)).join(''); }); },
  async spin() {
    if (SL.spinning || SL.busy) return;
    const m = MM(), free = SL.free > 0;
    const lucky = SL.lucky; SL.lucky = false;
    if (!free && !lucky) { if (S.bank < SL.bet) { SL.auto = 0; this.ui(); toast('Not enough in the bankroll for that bet.'); return; } money(-SL.bet, ''); }
    else if (free) SL.free--;
    SL.spinning = true; $('#swin').innerHTML = ''; $('#slines').innerHTML = ''; this.ui();
    const g = spinGrid(m); SL.grid = g;
    const reels = $$('.sreel'), R = reelsOf(m), hot = c => c.s === m.scatter || c.s === m.cash || c.s === 'K';
    for (let r = 0; r < 5; r++) {
      const strip = reels[r].querySelector('.sstrip'), n = 16 + r * 5;
      strip.style.transition = 'none';
      strip.innerHTML = [...g[r].map(c => tile(c)), ...Array.from({ length: n }, () => tile({ s: rnd(R[r]), v: rnd(CASHV) }))].join('');
      strip.style.transform = `translateY(-${n * 100 / (n + 3)}%)`;
    }
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    let seen = 0, need = m.bonus === 'hold' ? 6 : 3;
    for (let r = 0; r < 5; r++) {
      const tease = seen >= need - 2 && r >= 2;
      if (tease) reels[r].classList.add('tease');
      const d = 0.5 + (tease ? 0.9 : 0);
      const strip = reels[r].querySelector('.sstrip');
      strip.style.transition = `transform ${d}s cubic-bezier(.2,.75,.25,1.08)`; strip.style.transform = 'translateY(0)';
      if (r === 0) Snd.shuffle();
      await wait(d * 1000 * 0.9 + 90);
      Snd.card(); const h = g[r].filter(hot).length; if (h) { seen += h; Snd.tick(); }
    }
    await wait(200);
    reels.forEach(el => el.classList.remove('tease'));
    SL.spinning = false;
    const ev = evalGrid(m, g, SL.bet), win = ev.total * (free ? SL.mult : 1);
    showWins(ev, win, free);
    if (win > 0) { money(win, free ? `Free spin ×${SL.mult}` : m.n); if (free) { SL.freeWin += win; SL.mult = Math.min(10, SL.mult + 1); } }
    if (m.bonus === 'free' && ev.sc.length >= 3) { const add = { 3: 8, 4: 12, 5: 20 }[ev.sc.length]; await banner(free ? `+${add} FREE SPINS` : `${add} FREE SPINS`, 'Three safes! Every win in the bonus raises the multiplier.'); if (!free) { SL.mult = 1; SL.freeWin = 0; } SL.free += add; Snd.level(); confetti(80); }
    if (m.bonus === 'free' && ev.keys) await openVault();
    if (m.bonus === 'hold' && ev.cash.length >= 6) await runBonus(false, ev.cash);
    if (m.bonus === 'wheel' && ev.sc.length >= 3) await runBonus(false);
    if (free && SL.free === 0) { await banner('BONUS OVER', `Free spins paid ${fmt(SL.freeWin)}.`); SL.mult = 1; }
    if (!free && !lucky && win === 0 && !SL.busy && Math.random() < slotLuck()) { SL.lucky = true; $('#swin').innerHTML = '<div class="swamt"><span>🍀 Lucky respin!</span></div>'; Snd.tick(); await wait(700); this.ui(); return this.spin(); }
    save(); this.ui();
    if (SL.free > 0) setTimeout(() => this.spin(), 800);
    else if (SL.auto > 0) { SL.auto--; this.ui(); if (SL.auto > 0) setTimeout(() => this.spin(), 650); }
  }
};
function tile(c) { const m = MM(), y = m.sym[c.s]; return `<div class="stile s${c.s}${c.s === m.wild ? ' wild' : ''}${/^[A-Z0-9]{1,2}$/.test(y.i) ? ' lt' : ''}" style="--c:${y.c}"><span>${y.i}</span>${c.s === m.cash ? `<em>${short(c.v * SL.bet)}</em>` : ''}</div>`; }
async function runBonus(bought, cash) {
  const m = MM(); SL.busy = true; ROOMS.slots.ui();
  if (m.bonus === 'free') { await banner('10 FREE SPINS', 'Bought. Every win raises the multiplier.'); SL.free = 10; SL.mult = 1; SL.freeWin = 0; SL.busy = false; ROOMS.slots.ui(); ROOMS.slots.spin(); return; }
  if (m.bonus === 'hold') {
    if (bought) { const ids = [...Array(15).keys()].sort(() => Math.random() - 0.5).slice(0, 6); cash = ids.map(i => ({ i, v: rnd(CASHV) })); }
    await holdUI(cash);
  }
  if (m.bonus === 'wheel') await wheelUI();
  SL.busy = false; ROOMS.slots.ui();
}
const HOUSE = ['🏠', '🏡', '🏰'];
async function holdUI(start) {
  const run = holdSteps(start), bet = SL.bet;
  const el = document.createElement('div'); el.className = 'shold'; el.id = 'shold';
  const cellsHTML = (cells, landed = [], lv = 0) => cells.map((v, i) => `<div class="hc${v !== null ? ' on' : ''}${landed.includes(i) ? ' new' : ''}">${v !== null ? `<span>${HOUSE[lv]}</span><em>${short(v * bet)}</em>` : ''}</div>`).join('');
  const init = Array(15).fill(null); start.forEach(c => { init[c.i] = c.v; });
  // the grid reads down each reel, like the machine
  const order = cells => [0, 1, 2].flatMap(row => [0, 1, 2, 3, 4].map(r => cells[r * 3 + row]));
  const orderL = landed => landed.map(i => { const r = Math.floor(i / 3), row = i % 3; return row * 5 + r; });
  el.innerHTML = `<div class="hin"><span class="kick">Hold & Blow</span><b>The casas are locked in</b><span class="lbl" id="hleft">3 respins</span><div class="hgrid" id="hgrid">${cellsHTML(order(init))}</div><div class="vtot">Total: <b id="htot">${fmt(init.reduce((a, v) => a + (v || 0), 0) * bet)}</b></div></div>`;
  $('.smachine').appendChild(el); Snd.level();
  await wait(1200);
  for (const st of run.steps) {
    $('#hleft').textContent = 'Spinning…'; Snd.shuffle(); await wait(650);
    if (st.huff) { const h = document.createElement('div'); h.className = 'huff'; h.innerHTML = '🐺💨 HUFF!'; el.appendChild(h); Snd.alarm(); await wait(900); h.remove(); }
    $('#hgrid').innerHTML = cellsHTML(order(st.cells), orderL(st.landed), st.level);
    if (st.landed.length) Snd.coins(); else Snd.tick();
    $('#htot').textContent = fmt(st.cells.reduce((a, v) => a + (v || 0), 0) * bet);
    $('#hleft').textContent = `${st.left} respin${st.left === 1 ? '' : 's'} left${st.level ? ` · casas ×${2 ** st.level}` : ''}`;
    await wait(500);
  }
  const win = run.total * bet;
  await wait(500);
  el.remove();
  money(win, 'Hold & Blow'); confetti(win / bet >= 30 ? 140 : 60); Snd.bj();
  await banner(run.full ? 'FULL HOUSE! +100×' : 'HOLD & BLOW', `The casas paid ${fmt(win)}.`);
}
async function wheelUI() {
  const res = wheelSpin(), bet = SL.bet, n = WHEEL.length, seg = 360 / n;
  const el = document.createElement('div'); el.className = 'swheel'; el.id = 'swheel';
  const cols = ['#be185d', '#7e22ce', '#0e7490', '#b45309'];
  const slices = WHEEL.map((v, k) => { const a0 = (k * seg - 90 - seg / 2) * Math.PI / 180, a1 = ((k + 1) * seg - 90 - seg / 2) * Math.PI / 180, mid = (k * seg - 90) * Math.PI / 180;
    return `<path d="M100 100 L${100 + 96 * Math.cos(a0)} ${100 + 96 * Math.sin(a0)} A96 96 0 0 1 ${100 + 96 * Math.cos(a1)} ${100 + 96 * Math.sin(a1)}Z" fill="${v === 'x2' ? '#16a34a' : v >= 100 ? '#d4a017' : cols[k % 4]}" stroke="#0006"/><text x="${100 + 72 * Math.cos(mid)}" y="${100 + 72 * Math.sin(mid)}" transform="rotate(${k * seg} ${100 + 72 * Math.cos(mid)} ${100 + 72 * Math.sin(mid)})" text-anchor="middle" dominant-baseline="middle">${v === 'x2' ? 'AGAIN ×2' : '×' + v}</text>`; }).join('');
  el.innerHTML = `<div class="win2"><span class="kick">La Catrina's wheel</span><div class="wwrap"><svg viewBox="0 0 200 200" class="wsvg" id="wsvg"><g id="wrot">${slices}<circle cx="100" cy="100" r="16" fill="#2a0b33" stroke="#f0abfc" stroke-width="3"/><text x="100" y="101" text-anchor="middle" dominant-baseline="middle" class="wc">💀</text></g></svg><div class="wptr">▼</div></div><b id="wres">Spinning…</b></div>`;
  $('.smachine').appendChild(el); Snd.level();
  let rot = 0;
  for (let i = 0; i < res.seq.length; i++) {
    const k = res.seq[i];
    rot += 360 * (4 + i) + (360 - ((rot % 360) + k * seg) % 360);
    const g = $('#wrot'); g.style.transition = 'transform 3.2s cubic-bezier(.15,.7,.2,1)'; g.style.transformOrigin = '100px 100px'; g.style.transform = `rotate(${rot}deg)`;
    for (let t = 0; t < 16; t++) setTimeout(() => Snd.tick(), t * t * 13);
    await wait(3400);
    const v = WHEEL[k];
    $('#wres').textContent = v === 'x2' && i < res.seq.length - 1 ? `AGAIN ×2! Spinning again…` : `×${v === 'x2' ? 20 : v}${res.mult > 1 ? ` × ${res.mult}` : ''}`;
    await wait(900);
  }
  const win = res.total * bet;
  el.remove(); money(win, 'La Catrina'); confetti(res.total >= 50 ? 150 : 70); Snd.bj();
  await banner(`×${res.total}`, `La Catrina pays ${fmt(win)}.`);
}
function showWins(ev, win, free) {
  const svg = $('#slines'); if (!svg) return;
  const pal = ['#b8f25c', '#ffd36b', '#5fd3ff', '#ff6fb5', '#f97316', '#a78bfa'];
  svg.innerHTML = ev.wins.map((w, k) => `<polyline points="${LINES[w.li].map((row, r) => `${50 + r * 100},${50 + row * 100}`).join(' ')}" stroke="${pal[k % pal.length]}" />`).join('');
  const reels = $$('.sreel');
  const hit = (r, row) => { const t = reels[r].querySelectorAll('.stile')[row]; if (t) t.classList.add('hit'); };
  ev.wins.forEach(w => w.cells.forEach(([r, row]) => hit(r, row)));
  ev.sc.forEach(([r, row]) => { if (ev.sc.length >= 3) hit(r, row); });
  if (ev.cash.length >= 6) ev.cash.forEach(c => hit(Math.floor(c.i / 3), c.i % 3));
  if (ev.keys) SL.grid.forEach((col, r) => col.forEach((c, row) => { if (c.s === 'K') hit(r, row); }));
  const x = win / SL.bet, big = x >= 50 ? 'MEGA WIN' : x >= 15 ? 'BIG WIN' : x >= 5 ? 'NICE WIN' : '';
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
    const box = $('.smachine') || $('.tmach') || $('#gbody');
    const el = document.createElement('div'); el.className = 'sbanner';
    el.innerHTML = `<div><b>${title}</b><span>${text}</span><button class="btn primary">Go</button></div>`;
    box.appendChild(el);
    const done = () => { if (el.isConnected) el.remove(); res(); };
    el.querySelector('button').onclick = done; setTimeout(done, 3200);
  });
}
// The vault: twelve deposit boxes. Pick until you hit an alarm. One box doubles everything.
function openVault() {
  return new Promise(res => {
    const boxes = vaultBoxes();
    SL.vault = { boxes, total: 0, mult: 1, done: res }; SL.busy = true;
    const el = document.createElement('div'); el.className = 'svault'; el.id = 'svault';
    el.innerHTML = `<div class="vin"><span class="kick">Vault bonus</span><b>Crack Castañeda's vault</b><span class="lbl">Pick boxes. Each pays a multiple of your bet. Two alarms are hidden in there: find one and you run.</span><div class="vgrid">${boxes.map((b, i) => `<button class="vbox" data-g="pick:${i}">🔒</button>`).join('')}</div><div class="vtot">Vault: <b id="vtot">${fmt(0)}</b></div></div>`;
    $('.smachine').appendChild(el); Snd.level(); ROOMS.slots.ui();
  });
}
function vaultPick(i) {
  const V = SL.vault; if (!V) return;
  const btn = $(`.vbox[data-g="pick:${i}"]`); if (!btn || btn.disabled) return;
  const b = V.boxes[i]; btn.disabled = true;
  if (b.alarm) {
    btn.textContent = '🚨'; btn.classList.add('alarm'); Snd.alarm();
    $$('.vbox').forEach((x, k) => { if (!x.disabled) { x.disabled = true; const bb = V.boxes[k]; x.textContent = bb.alarm ? '🚨' : bb.dbl ? '×2' : `${bb.v}×`; x.classList.add('shown'); } });
    const win = V.total * SL.bet * V.mult;
    setTimeout(() => { $('#svault') && $('#svault').remove(); if (win > 0) money(win, 'Vault'); const d = V.done; SL.vault = null; SL.busy = false; banner('VAULT CRACKED', `You got out with ${fmt(win)}.`).then(d); if (win > 0) { confetti(90); Snd.bj(); } ROOMS.slots.ui(); }, 1300);
    return;
  }
  if (b.dbl) { V.mult *= 2; btn.textContent = '×2'; btn.classList.add('gold'); Snd.level(); }
  else { V.total += b.v; btn.textContent = `${b.v}×`; btn.classList.add('open'); Snd.coins(); }
  $('#vtot').textContent = `${fmt(V.total * SL.bet * V.mult)}${V.mult > 1 ? ` (×${V.mult})` : ''}`;
}
window.SLOTS_TEST = { MACH, spinGrid, evalGrid, holdSteps, wheelSpin, SL };
/*CORE2*/
// Three modern machines. Two tumble games that pay anywhere (8 or more of a kind on a 6×5 grid),
// and a 6-reel, 4-row ways game (4,096 ways). Tuned to pay back a little MORE than you put in.
const MOD = {
  pinata: {
    n: 'Piñata Fiesta', kind: 'scatter', cols: 6, rows: 5, c1: '#f472b6', c2: '#3b0a2a', bg: 'linear-gradient(#ff9ecf,#ffb86b)',
    tag: 'Pays anywhere: 8 or more of a kind. Wins tumble away. Rockets in free spins multiply everything.',
    sym: {
      R: { i: '🌶️', n: 'Chile', w: 7, pay: [10, 25, 50] }, Y: { i: '🌽', n: 'Elote', w: 9, pay: [2.5, 10, 25] }, G: { i: '🥑', n: 'Aguacate', w: 11, pay: [2, 5, 15] },
      P: { i: '🥭', n: 'Mango', w: 13, pay: [1.5, 2, 12] }, L: { i: '🍋', n: 'Lima', w: 15, pay: [1, 1.5, 10] }, W: { i: '🍉', n: 'Sandía', w: 17, pay: [0.8, 1.2, 8] },
      T: { i: '🌮', n: 'Taco', w: 19, pay: [0.5, 1, 5] }, C: { i: '🍬', n: 'Dulce', w: 21, pay: [0.4, 0.9, 4] }, B: { i: '🫘', n: 'Frijol', w: 23, pay: [0.25, 0.75, 2] }
    },
    sc: { i: '🪅', n: 'Piñata (scatter)', w: 2.3, need: 4, pay: { 4: 3, 5: 5, 6: 100 }, spins: 10, re: 3, reAdd: 5 },
    bomb: { i: '🎆', n: 'Rocket', w: 2.2, base: false, vals: [2, 2, 3, 3, 4, 5, 5, 6, 8, 10, 12, 15, 20, 25, 50, 100], sticky: false },
    k: 3.17, buy: 100, rules: 'Any symbol 8 or more times anywhere on the grid pays. Winning symbols explode and new ones fall in, so one spin can win again and again. 4+ piñatas: 10 free spins. In free spins, rockets land with ×2 to ×100, and at the end of a tumble chain they add up and multiply the whole chain. 3 piñatas in free spins: +5 spins.'
  },
  sol: {
    n: 'Templo del Sol', kind: 'scatter', cols: 6, rows: 5, c1: '#fbbf24', c2: '#1e1b4b', bg: 'linear-gradient(#312e81,#7c2d12)',
    tag: 'The sun god throws multiplier stones on any spin. In free spins they stack, and stay.',
    sym: {
      E: { i: '🦅', n: 'Eagle', w: 7, pay: [10, 25, 50] }, S: { i: '🐍', n: 'Serpent', w: 9, pay: [2.5, 10, 25] }, J: { i: '🐆', n: 'Jaguar', w: 11, pay: [2, 5, 15] },
      V: { i: '🏺', n: 'Urn', w: 13, pay: [1.5, 2, 12] }, M: { i: '🗿', n: 'Mask', w: 15, pay: [1, 1.5, 10] }, r: { i: '🔴', n: 'Ruby', w: 17, pay: [0.8, 1.2, 8] },
      g: { i: '🟢', n: 'Jade', w: 19, pay: [0.5, 1, 5] }, b: { i: '🔵', n: 'Sapphire', w: 21, pay: [0.4, 0.9, 4] }, y: { i: '🟡', n: 'Topaz', w: 23, pay: [0.25, 0.75, 2] }
    },
    sc: { i: '☀️', n: 'Sun (scatter)', w: 2.3, need: 4, pay: { 4: 3, 5: 5, 6: 100 }, spins: 15, re: 3, reAdd: 5 },
    bomb: { i: '🌞', n: 'Sun stone', w: 0.6, fsW: 3, base: true, vals: [2, 2, 2, 3, 3, 4, 5, 5, 6, 8, 10, 12, 15, 20, 25, 50, 100], sticky: true },
    k: 1.05, buy: 85, rules: 'Any symbol 8 or more times anywhere pays, and wins tumble. Sun stones (×2 to ×500) can land on any spin: if the tumble chain wins, they add up and multiply it. 4+ suns: 15 free spins, where every sun stone in a winning chain is added to a total multiplier that stays for the rest of the bonus. 3 suns in free spins: +5.'
  },
  estampida: {
    n: 'Estampida', kind: 'ways', cols: 6, rows: 4, c1: '#fb923c', c2: '#1c1917', bg: 'linear-gradient(#f97316,#7c2d12)',
    tag: '4,096 ways. Wilds on reels 2–5, and in free spins they carry ×2, ×3 or ×5.',
    sym: {
      X: { i: '🐂', n: 'Toro', w: 4, pay: [0.6, 1.2, 2, 4] }, H: { i: '🐎', n: 'Mustang', w: 5, pay: [0.4, 0.8, 1.5, 3] }, F: { i: '🐺', n: 'Lobo', w: 5, pay: [0.3, 0.6, 1.2, 2] },
      A: { i: '🦅', n: 'Águila', w: 6, pay: [0.2, 0.4, 0.8, 1.6] }, D: { i: '🦌', n: 'Venado', w: 6, pay: [0.2, 0.4, 0.8, 1.6] },
      a: { i: 'A', n: 'Ace', w: 8, pay: [0.1, 0.2, 0.3, 0.6] }, k: { i: 'K', n: 'King', w: 8, pay: [0.1, 0.2, 0.3, 0.6] }, q: { i: 'Q', n: 'Queen', w: 9, pay: [0.05, 0.1, 0.2, 0.4] }, j: { i: 'J', n: 'Jack', w: 9, pay: [0.05, 0.1, 0.2, 0.4] }, t: { i: '10', n: 'Ten', w: 10, pay: [0.05, 0.1, 0.2, 0.4] }
    },
    wild: { i: '🌵', n: 'Saguaro wild', w: 3, reels: [1, 2, 3, 4], fsVals: [2, 3, 5] },
    sc: { i: '🌕', n: 'Moon (scatter)', w: 1.5, need: 3, pay: { 3: 2, 4: 5, 5: 20, 6: 50 }, spins: { 3: 8, 4: 12, 5: 15, 6: 20 }, re: 2, reAdd: 5 },
    k: 14.6, buy: 24, rules: 'Pays left to right on adjacent reels, any position: 4,096 ways. Saguaro wilds land on reels 2–5. 3+ moons anywhere: 8, 12, 15 or 20 free spins. In free spins every wild carries ×2, ×3 or ×5, and the multipliers of all wilds in a way multiply together. 2 moons in free spins: +5.'
  }
};
const wpick = list => { let s = 0; for (const x of list) s += x[1]; let r = Math.random() * s; for (const x of list) { r -= x[1]; if (r < 0) return x[0]; } return list[list.length - 1][0]; };
const bag = (m, fs, col) => {
  const l = Object.entries(m.sym).map(([k, s]) => [k, s.w]);
  l.push(['*', m.sc.w * (fs ? 0.8 : 1)]);
  if (m.bomb && (fs || m.bomb.base)) l.push(['x', m.bomb.w * (fs ? (m.bomb.fsW || 1.6) : 1)]);
  if (m.wild && m.wild.reels.includes(col)) l.push(['w', m.wild.w]);
  return l;
};
function cellOf(m, fs, col) {
  const s = wpick(bag(m, fs, col)), c = { s, id: Math.random().toString(36).slice(2, 8) };
  if (s === 'x') c.v = m.bomb.vals[Math.floor(Math.random() * m.bomb.vals.length)];
  if (s === 'w' && fs) c.v = m.wild.fsVals[Math.floor(Math.random() * m.wild.fsVals.length)];
  return c;
}
const freshGrid = (m, fs) => Array.from({ length: m.cols }, (_, c) => Array.from({ length: m.rows }, () => cellOf(m, fs, c)));
const scatterCount = g => g.flat().filter(c => c.s === '*').length;
const bucket = n => n >= 12 ? 2 : n >= 10 ? 1 : 0;
// One paid spin of a pay-anywhere tumble game: every step of the chain, ready to animate.
function playScatter(m, fs, bet) {
  let g = freshGrid(m, fs); const steps = []; let chain = 0;
  for (;;) {
    const cnt = {}; g.flat().forEach(c => { if (m.sym[c.s]) cnt[c.s] = (cnt[c.s] || 0) + 1; });
    const hits = Object.keys(cnt).filter(k => cnt[k] >= 8);
    if (!hits.length) { steps.push({ g, hit: [], win: 0 }); break; }
    const win = hits.reduce((a, k) => a + m.sym[k].pay[bucket(cnt[k])] * bet * m.k, 0); chain += win;
    steps.push({ g, hit: hits, win, cnt });
    g = g.map((col, c) => { const keep = col.filter(x => !hits.includes(x.s)); return [...Array.from({ length: m.rows - keep.length }, () => cellOf(m, fs, c)), ...keep]; });
  }
  const last = steps[steps.length - 1].g, sc = scatterCount(last);
  const bombs = m.bomb ? last.flat().filter(c => c.s === 'x').map(c => c.v) : [];
  const bsum = bombs.reduce((a, v) => a + v, 0);
  return { steps, chain, sc, scPay: (m.sc.pay[Math.min(6, sc)] || 0) * bet * m.k, bombs, bsum, grid: last };
}
// One spin of the ways game.
function playWays(m, fs, bet) {
  const g = freshGrid(m, fs), wins = [];
  for (const k of Object.keys(m.sym)) {
    let ways = 1, mult = 1, n = 0; const cells = [];
    for (let c = 0; c < m.cols; c++) {
      const here = g[c].map((x, r) => [x, r]).filter(([x]) => x.s === k || x.s === 'w');
      if (!here.length) break;
      n++; let colSum = 0;
      here.forEach(([x, r]) => { colSum += x.s === 'w' && x.v ? x.v : 1; cells.push([c, r]); });
      ways *= colSum;
    }
    if (n >= 3) { const p = m.sym[k].pay[n - 3] * bet * m.k / 20 * ways; if (p > 0) wins.push({ s: k, n, ways, pay: p, cells }); }
  }
  const sc = scatterCount(g);
  return { grid: g, wins, chain: wins.reduce((a, w) => a + w.pay, 0), sc, scPay: (m.sc.pay[Math.min(6, sc)] || 0) * bet * m.k };
}
const fsAward = (m, sc) => typeof m.sc.spins === 'number' ? m.sc.spins : m.sc.spins[Math.min(6, sc)];
// A whole bonus, start to finish, for the simulator (the room plays the same rules one spin at a time).
function simBonus(m, bet) {
  let left = fsAward(m, m.kind === 'ways' ? 3 : m.sc.need), total = 0, carry = 0;
  while (left > 0) {
    left--;
    if (m.kind === 'ways') { const r = playWays(m, true, bet); total += r.chain + r.scPay; if (r.sc >= m.sc.re) left += m.sc.reAdd; continue; }
    const r = playScatter(m, true, bet);
    let w = r.chain;
    if (w > 0 && r.bsum) { if (m.bomb.sticky) { carry += r.bsum; w *= carry; } else w *= r.bsum; }
    else if (w > 0 && carry) w *= carry;
    total += w + r.scPay;
    if (r.sc >= m.sc.re) left += m.sc.reAdd;
  }
  return total;
}
function simSpin(m, bet) {
  const r = m.kind === 'ways' ? playWays(m, false, bet) : playScatter(m, false, bet);
  let w = r.chain; if (r.bsum && w > 0) w *= r.bsum;
  w += r.scPay;
  if (r.sc >= m.sc.need) w += simBonus(m, bet);
  return { w, bonus: r.sc >= m.sc.need };
}
/*ENDCORE2*/
/* ---------- luck: skills and crew tilt the slots your way ---------- */
const SPINNERS = () => (typeof RECRUITS !== 'undefined' ? RECRUITS : []).filter(r => r.spin && has(r.id));
function slotLuck(spinner) {
  let L = (S.skills || []).length * 0.02 + (skill('luck') ? 0.08 : 0);
  (typeof RECRUITS !== 'undefined' ? RECRUITS : []).forEach(r => { if (r.slots && has(r.id)) L += r.slots; });
  if (spinner) L += spinner.spin;
  return Math.min(0.45, L);
}
window.slotLuck = slotLuck;
const luckBadge = sp => { const l = Math.round(slotLuck(sp) * 100); return l ? `🍀 Luck ${l}%` : '🍀 Luck 0%'; };

/* ---------- the modern machines' room ---------- */
const TM = { id: 'pinata', bet: 0, free: 0, carry: 0, fsWin: 0, auto: 0, spinner: null, busy: false, buyArm: false, grid: null, lucky: false };
const MD = () => MOD[TM.id];
const twait = ms => new Promise(r => setTimeout(r, RM ? Math.min(ms, 60) : ms * (TM.spinner ? 0.55 : 1)));
const ALLM = () => [...Object.entries(MOD).map(([k, x]) => [k, x, 'tumble']), ...Object.entries(MACH).map(([k, x]) => [k, x, 'slots'])];
const machChips = cur => `<div class="smach">${ALLM().map(([k, x, room]) => `<button class="chipt${k === cur ? ' on' : ''}" data-g="mach:${k}" style="--c:${x.c1}">${x.n}${room === 'tumble' ? ' <i>new</i>' : ''}</button>`).join('')}</div>`;
function cellHTML(m, c, cls = '') {
  if (c.s === '*') return `<div class="tc sc ${cls}" data-id="${c.id}"><span>${m.sc.i}</span></div>`;
  if (c.s === 'x') return `<div class="tc bx ${cls}" data-id="${c.id}"><span>${m.bomb.i}</span><em>×${c.v}</em></div>`;
  if (c.s === 'w') return `<div class="tc wd ${cls}" data-id="${c.id}"><span>${m.wild.i}</span>${c.v ? `<em>×${c.v}</em>` : '<b>WILD</b>'}</div>`;
  const y = m.sym[c.s]; return `<div class="tc ${/^[A-Z0-9]{1,2}$/.test(y.i) ? 'lt' : ''} ${cls}" data-id="${c.id}" data-s="${c.s}"><span>${y.i}</span></div>`;
}
const tw = () => $('#twin') || document.createElement('div');
// a number that counts up instead of jumping
function countTo(el, from, to, ms, fmtf) {
  return new Promise(res => {
    if (!el || RM) { if (el) el.innerHTML = fmtf(to); return res(); }
    const t0 = performance.now(); el.classList.add('tcount');
    const step = now => { const p = Math.min(1, (now - t0) / (ms * (TM.spinner ? 0.55 : 1))), e = 1 - Math.pow(1 - p, 3); el.innerHTML = fmtf(Math.round((from + (to - from) * e) * 100) / 100); if (p < 1) requestAnimationFrame(step); else { el.classList.remove('tcount'); res(); } };
    requestAnimationFrame(step);
  });
}
// a "+$12.50" tag over the cells that paid
function tpop(cells, text, sub) {
  const box = $('.tmach'); if (!box) return;
  const b = box.getBoundingClientRect(); let x = 0, y = 0;
  cells.forEach(c => { const r = c.getBoundingClientRect(); x += r.left + r.width / 2; y += r.top + r.height / 2; });
  const el = document.createElement('div'); el.className = 'tpop';
  el.innerHTML = `<b>${text}</b><i>${sub}</i>`;
  el.style.left = (x / cells.length - b.left) + 'px'; el.style.top = (y / cells.length - b.top) + 'px';
  box.appendChild(el); setTimeout(() => el.remove(), 1300);
}
// a multiplier orb leaves its cell and flies into the multiplier counter
function flyTo(fromEl, toEl, html) {
  return new Promise(res => {
    const box = $('.tmach'); if (!box || !fromEl || !toEl || RM) return res();
    const b = box.getBoundingClientRect(), f = fromEl.getBoundingClientRect(), t = toEl.getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'tfly'; el.innerHTML = html;
    el.style.left = (f.left + f.width / 2 - b.left) + 'px'; el.style.top = (f.top + f.height / 2 - b.top) + 'px';
    box.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translate(${t.left + t.width / 2 - f.left - f.width / 2}px, ${t.top + t.height / 2 - f.top - f.height / 2}px) translate(-50%, -50%) scale(.8)`; }));
    setTimeout(() => { el.remove(); res(); }, TM.spinner ? 380 : 650);
  });
}
ROOMS.tumble = {
  title: 'Slots',
  enter(id) {
    if (id && MOD[id]) TM.id = id;
    const m = MD(); this.title = m.n;
    const steps = betSteps(); if (!steps.includes(TM.bet)) TM.bet = steps[2];
    TM.gen = (TM.gen || 0) + 1;
    Object.assign(TM, { free: 0, carry: 0, fsWin: 0, auto: 0, spinner: null, busy: false, buyArm: false, lucky: false });
    TM.grid = freshGrid(m, false);
    const sp = SPINNERS();
    $('#gbody').innerHTML = `<div class="sroom">${machChips(TM.id)}
      <div class="tmach" style="--c1:${m.c1};--c2:${m.c2};--bg:${m.bg}">
        <div class="ttop"><b>${m.n.toUpperCase()}</b><span id="tinfo">${m.tag}</span></div>
        <div class="tgrid" id="tgrid" style="--cols:${m.cols};--rows:${m.rows}"></div>
        <div class="tside"><span class="tluck" id="tluck"></span><span class="tmult" id="tmult"></span><span class="twin" id="twin"></span></div>
        <div class="tspin" id="tspinner" hidden></div>
      </div>
      <div class="sbar"><div class="sbet"><button class="btn" data-g="bet-" aria-label="Lower bet">−</button><div><span class="lbl">Bet</span><b id="tbet"></b></div><button class="btn" data-g="bet+" aria-label="Raise bet">+</button></div><button class="btn primary sspin" data-g="spin" id="tspinb">Spin</button><button class="btn" data-g="auto" id="tauto">Auto 10</button><button class="btn sbuy" data-g="buy" id="tbuy"></button></div>
      ${sp.length ? `<div class="tcrew">${sp.map(r => `<button class="btn tsend" data-g="send:${r.id}" style="--sc:${r.c}">${avatar(r)}<span>${r.short} spins for you <i>+${Math.round(r.spin * 100)}% luck · 25 spins</i></span></button>`).join('')}</div>` : `<p class="lbl tcrewlock">Rank up to meet crew with lucky hands: Paloma (rank 3) and Ramiro (rank 5) will spin for you.</p>`}
      <details class="spay"><summary>Paytable and rules</summary><p class="lbl">${m.rules}</p><div class="sptab">${Object.values(m.sym).map(s => `<div><span class="sy">${s.i}</span><span>${s.n}</span><b>${m.kind === 'ways' ? s.pay.map((p, i) => `${i + 3}: ${+(p * m.k / 20).toFixed(2)}×`).join(' · ') : ['8–9', '10–11', '12+'].map((l, i) => `${l}: ${+(s.pay[i] * m.k).toFixed(2)}×`).join(' · ')}</b></div>`).join('')}<div><span class="sy">${m.sc.i}</span><span>${m.sc.n}</span><b>${Object.entries(m.sc.pay).map(([n, p]) => `${n}: ${+(p * m.k).toFixed(1)}×`).join(' · ')}</b></div>${m.bomb ? `<div><span class="sy">${m.bomb.i}</span><span>${m.bomb.n}</span><b>×${m.bomb.vals[0]} to ×${m.bomb.vals[m.bomb.vals.length - 1]}</b></div>` : ''}${m.wild ? `<div><span class="sy">${m.wild.i}</span><span>${m.wild.n}</span><b>Substitutes</b></div>` : ''}</div><span class="lbl">Pays are multiples of your total bet${m.kind === 'ways' ? ' per way' : ''}. This machine pays back about 105%: the house is on your side here. Luck gives a dead spin a free respin.</span></details></div>`;
    this.draw(TM.grid, true); this.ui();
  },
  held: () => TM.busy || TM.free > 0,
  leave() { TM.auto = 0; TM.spinner = null; TM.gen = (TM.gen || 0) + 1; },
  act(a) {
    const idle = !TM.busy && !TM.free;
    if (a.startsWith('mach:')) { if (!idle) return; const k = a.slice(5); if (MOD[k]) { this.enter(k); $('#gtitle').textContent = MD().n; } else { G.kind = 'slots'; $('#gview').dataset.room = 'slots'; ROOMS.slots.enter(k); $('#gtitle').textContent = ROOMS.slots.title; } return; }
    const steps = betSteps(), i = steps.indexOf(TM.bet);
    if (a === 'bet-' && idle) { TM.bet = steps[Math.max(0, i - 1)]; TM.buyArm = false; this.ui(); }
    if (a === 'bet+' && idle) { TM.bet = steps[Math.min(steps.length - 1, i + 1)]; TM.buyArm = false; this.ui(); }
    if (a === 'spin') this.spin();
    if (a === 'auto') { TM.auto = TM.auto ? 0 : 10; if (!TM.auto) TM.spinner = null; this.ui(); if (TM.auto) this.spin(); }
    if (a.startsWith('send:')) { if (TM.spinner) { TM.spinner = null; TM.auto = 0; this.ui(); return; } TM.spinner = RC[a.slice(5)]; TM.auto = 25; this.ui(); if (!TM.busy) this.spin(); }
    if (a === 'buy' && idle) { const m = MD(), cost = m.buy * TM.bet; if (!TM.buyArm) { TM.buyArm = true; this.ui(); setTimeout(() => { TM.buyArm = false; this.ui(); }, 3500); return; } if (S.bank < cost) { toast('Not enough in the bankroll.'); return; } TM.buyArm = false; money(-cost, ''); this.startFree(fsAward(m, m.sc.need + (m.kind === 'ways' ? 0 : 0)), true); }
  },
  ui() {
    if (G.kind !== 'tumble' || !$('#tbet')) return;
    const m = MD();
    $('#tbet').textContent = fmt(TM.bet);
    const sp = $('#tspinb'); sp.disabled = TM.busy || (!TM.free && S.bank < TM.bet);
    sp.textContent = TM.free ? `Free spins: ${TM.free}` : 'Spin';
    $('#tauto').textContent = TM.auto && !TM.spinner ? `Stop (${TM.auto})` : 'Auto 10';
    const b = $('#tbuy'); b.disabled = TM.busy || !!TM.free || S.bank < m.buy * TM.bet;
    b.innerHTML = TM.buyArm ? `Tap again: pay ${fmt(m.buy * TM.bet)}` : `Buy free spins · ${fmt(m.buy * TM.bet)}`;
    b.classList.toggle('arm', TM.buyArm);
    $('#tluck').textContent = luckBadge(TM.spinner);
    $('#tmult').textContent = TM.free && TM.carry ? `×${TM.carry}` : '';
    $('#tinfo').innerHTML = TM.free ? `<span class="sfree">FREE SPINS · ${TM.free} left · won ${fmt(TM.fsWin)}</span>` : m.tag;
    $('.tmach').classList.toggle('free', !!TM.free);
    const s = $('#tspinner');
    if (TM.spinner) { s.hidden = false; s.innerHTML = `${avatar(TM.spinner)}<span><b>${TM.spinner.short} is spinning for you</b><i>${TM.auto} spins left · tap to stop</i></span>`; s.onclick = () => this.act('send:x'); }
    else s.hidden = true;
    $$('.tsend').forEach(x => { x.disabled = !!TM.free; x.classList.toggle('on', !!TM.spinner && x.dataset.g === `send:${TM.spinner.id}`); });
    bankHUD();
  },
  draw(g, all, prev) {
    const m = MD(), el = $('#tgrid'); if (!el) return;
    const old = new Set(prev ? prev.flat().map(c => c.id) : []);
    el.innerHTML = g.map((col, c) => `<div class="tcol">${col.map((x, r) => cellHTML(m, x, all || !old.has(x.id) ? 'drop' : '')).join('')}</div>`).join('');
    el.querySelectorAll('.tcol').forEach((col, c) => col.querySelectorAll('.tc.drop').forEach((t, r) => { t.style.animationDelay = `${(all ? c * 70 : 0) + (m.rows - r) * 25}ms`; }));
  },
  mark(sel, cls) { $$('#tgrid .tc').forEach(t => { if (sel(t)) t.classList.add(cls); }); },
  async spin() {
    if (TM.busy) return;
    const m = MD(), free = TM.free > 0, lucky = TM.lucky;
    if (!free && !lucky) { if (S.bank < TM.bet) { TM.auto = 0; TM.spinner = null; this.ui(); toast('Not enough in the bankroll for that bet.'); return; } money(-TM.bet, ''); }
    if (free) TM.free--;
    TM.lucky = false; TM.busy = true; tw().textContent = ''; this.ui();
    const bet = TM.bet;
    let res, total = 0;
    Snd.shuffle();
    if (m.kind === 'ways') {
      res = playWays(m, free, bet);
      this.draw(res.grid, true); await twait(700);
      if (res.wins.length) {
        const ids = new Set(); res.wins.forEach(w => w.cells.forEach(([c, r]) => ids.add(res.grid[c][r].id)));
        this.mark(t => ids.has(t.dataset.id), 'hit'); Snd.win();
        total = res.chain; tw().textContent = `${fmt(total)} · ${res.wins.map(w => `${m.sym[w.s].i}×${w.ways}`).join(' ')}`;
        await twait(900);
      }
    } else {
      res = playScatter(m, free, bet);
      let prev = null, run = 0;
      for (const st of res.steps) {
        this.draw(st.g, !prev, prev); await twait(prev ? 420 : 650);
        if (st.hit.length) {
          this.mark(t => st.hit.includes(t.dataset.s), 'hit'); Snd.coins();
          // each winning symbol shows what it paid, right where it landed
          st.hit.forEach(k => {
            const cells = $$(`#tgrid .tc[data-s="${k}"]`), amt = m.sym[k].pay[bucket(st.cnt[k])] * bet * m.k;
            if (cells.length) tpop(cells, `+${fmt(amt)}`, `${st.cnt[k]}× ${m.sym[k].i}`);
          });
          await countTo(tw(), run, run + st.win, 520, v => `<span class="tstep">TUMBLE WIN</span>${fmt(v)}`);
          run += st.win;
          await twait(420);
          this.mark(t => st.hit.includes(t.dataset.s), 'boom'); await twait(260);
        }
        prev = st.g;
      }
      total = res.chain;
      const sticky = free && m.bomb && m.bomb.sticky;
      if (total > 0 && (res.bsum || (free && TM.carry))) {
        // the multipliers fly up to the win one by one and add up, then the win jumps
        let mult = sticky ? TM.carry : 0;
        const side = $('#tmult');
        const show = () => { side.textContent = `×${mult}`; side.classList.remove('bump'); void side.offsetWidth; side.classList.add('bump'); };
        if (mult) show();
        for (const el of $$('#tgrid .tc.bx')) {
          const v = +el.querySelector('em').textContent.slice(1);
          el.classList.add('hit'); Snd.level();
          await flyTo(el, side, `×${v}`);
          mult += v; show(); await twait(160);
        }
        if (sticky) TM.carry = mult;
        total = res.chain * mult;
        Snd.bj();
        await countTo(tw(), res.chain, total, 1400, v => `<span class="tstep">${fmt(res.chain)} × ${mult}</span>${fmt(v)}`);
        await twait(500);
      }
    }
    total = Math.round((total + res.scPay) * 100) / 100;
    if (res.sc >= (free ? m.sc.re : m.sc.need)) this.mark(t => t.classList.contains('sc'), 'hit');
    if (total > 0) {
      money(total, free ? `${m.n} free spin` : m.n); if (free) TM.fsWin += total;
      const x = total / bet, big = x >= 50 ? 'MEGA WIN' : x >= 15 ? 'BIG WIN' : x >= 5 ? 'NICE WIN' : '';
      tw().innerHTML = `${big ? `<span class="tbig">${big}</span>` : ''}${fmt(total)}`;
      if (big) { Snd.bj(); confetti(big === 'MEGA WIN' ? 160 : 70); } else Snd.win();
      coins($('#tgrid'), Math.min(14, 3 + Math.round(x)));
    }
    TM.busy = false;
    // the bonus
    if (!free && res.sc >= m.sc.need) { await twait(500); await this.startFree(fsAward(m, res.sc), false); return; }
    if (free && res.sc >= m.sc.re) { TM.free += m.sc.reAdd; await banner(`+${m.sc.reAdd} FREE SPINS`, `${m.sc.i} Retrigger!`); }
    if (free && TM.free === 0) { await banner('BONUS OVER', `Free spins paid ${fmt(TM.fsWin)}${TM.carry ? ` (multiplier reached ×${TM.carry})` : ''}.`); TM.carry = 0; TM.fsWin = 0; }
    // luck: a dead paid spin can get a free respin
    if (!free && !lucky && total === 0 && Math.random() < slotLuck(TM.spinner)) {
      TM.lucky = true; const who = TM.spinner ? TM.spinner.short : 'Lady Luck';
      tw().innerHTML = `<span class="tlucky">🍀 ${who}: lucky respin!</span>`; Snd.tick(); await twait(700);
      this.ui(); return this.spin();
    }
    save(); this.ui();
    if (TM.free > 0) { const g = TM.gen; setTimeout(() => { if (g === TM.gen && G.kind === 'tumble') this.spin(); }, 700); }
    else if (TM.auto > 0) { TM.auto--; if (!TM.auto) TM.spinner = null; this.ui(); if (TM.auto > 0) { const g = TM.gen; setTimeout(() => { if (g === TM.gen && G.kind === 'tumble') this.spin(); }, TM.spinner ? 350 : 600); } }
  },
  async startFree(n, bought) {
    const m = MD(); TM.busy = true; this.ui();
    await banner(`${n} FREE SPINS`, bought ? 'Bought. Let\'s see what falls.' : `${m.sc.i} Bonus!`);
    Snd.level(); confetti(80);
    TM.free = n; TM.carry = 0; TM.fsWin = 0; TM.busy = false; this.ui();
    { const g = TM.gen; setTimeout(() => { if (g === TM.gen) this.spin(); }, 400); }
  }
};
window.MOD_TEST = { MOD, playScatter, playWays, simSpin, simBonus, TM };
/* ============================================================
   ROULETTE: single zero. Straight numbers, dozens, columns and the even-money bets.
   The storm: about one spin in five, lightning hits 1 to 5 numbers and a straight-up bet there pays ×50 to ×500.
   You can buy the storm for the next spin.
   ============================================================ */
const WORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const rcol = n => n === 0 ? 'g' : REDS.has(n) ? 'r' : 'b';
const STORM = { p: 1 / 5, mults: [50, 50, 75, 100, 100, 150, 200, 250, 300, 500], buy: 0.25 };
const OUT = { red: ['Red', 1, n => REDS.has(n)], black: ['Black', 1, n => n && !REDS.has(n)], odd: ['Odd', 1, n => n % 2 === 1], even: ['Even', 1, n => n && n % 2 === 0], low: ['1–18', 1, n => n >= 1 && n <= 18], high: ['19–36', 1, n => n >= 19],
  d1: ['1st 12', 2, n => n >= 1 && n <= 12], d2: ['2nd 12', 2, n => n >= 13 && n <= 24], d3: ['3rd 12', 2, n => n >= 25], c1: ['2:1', 2, n => n && n % 3 === 1], c2: ['2:1', 2, n => n && n % 3 === 2], c3: ['2:1', 2, n => n && n % 3 === 0] };
function rouletteWin(bets, n, storm) {
  let win = 0;
  for (const k in bets) {
    const v = bets[k]; if (!v) continue;
    if (k[0] === 'n') { const x = +k.slice(1); if (x === n) { const s = storm.find(z => z.n === n); win += v * ((s ? s.m : 35) + 1); } }
    else if (OUT[k][2](n)) win += v * (OUT[k][1] + 1);
  }
  return win;
}
function makeStorm(forced) {
  if (!forced && Math.random() >= STORM.p) return [];
  const k = 1 + Math.floor(Math.random() * 5), out = [];
  while (out.length < k) { const n = Math.floor(Math.random() * 37); if (!out.some(z => z.n === n)) out.push({ n, m: STORM.mults[Math.floor(Math.random() * STORM.mults.length)] }); }
  return out;
}
const RL = { ball: null, bets: {}, last: {}, chip: 0, spinning: false, hist: [], rot: 0, buyStorm: false, hist2: [] };
const rTotal = b => Object.values(b).reduce((a, v) => a + v, 0);
const rStraight = b => Object.entries(b).filter(([k]) => k[0] === 'n').reduce((a, [, v]) => a + v, 0);
const stormCost = () => Math.max(stop().min, Math.round(STORM.buy * rStraight(RL.bets)));
function wheelSVG() {
  const seg = 360 / 37; let p = '';
  WORDER.forEach((n, i) => {
    const a0 = (i * seg - 90 - seg / 2) * Math.PI / 180, a1 = (i * seg - 90 + seg / 2) * Math.PI / 180, mid = i * seg;
    p += `<path d="M100 100L${100 + 92 * Math.cos(a0)} ${100 + 92 * Math.sin(a0)}A92 92 0 0 1 ${100 + 92 * Math.cos(a1)} ${100 + 92 * Math.sin(a1)}Z" fill="${{ g: '#15803d', r: '#c8102e', b: '#141414' }[rcol(n)]}" stroke="#d4a01766" stroke-width=".6"/><text x="100" y="17" transform="rotate(${mid} 100 100)" text-anchor="middle" class="rwn">${n}</text>`;
  });
  return `<svg viewBox="0 0 200 200" class="rwsvg"><circle cx="100" cy="100" r="99" fill="#5a3d2b"/><g id="rwrot">${p}<circle cx="100" cy="100" r="58" fill="#3b2a1c" stroke="#d4a017" stroke-width="2"/><circle cx="100" cy="100" r="40" fill="#5a3d2b"/>${[0, 45, 90, 135].map(a => `<rect x="97" y="62" width="6" height="76" rx="3" fill="#d4a017" transform="rotate(${a} 100 100)"/>`).join('')}<circle cx="100" cy="100" r="10" fill="#d4a017"/></g><circle id="rball" cx="100" cy="22" r="5" fill="#fff" stroke="#0005"/></svg>`;
}
function boardHTML(tall) {
  // place every cell on a grid: wide boards run left to right, tall ones run down the phone
  const cell = (key, label, cls, r, c, rs = 1, cs = 1) => `<button class="rb ${cls}" data-g="rb:${key}" data-k="${key}" style="grid-area:${r} / ${c} / span ${rs} / span ${cs}"><span>${label}</span><i class="rchip"></i><em class="rstorm"></em></button>`;
  let h = '';
  if (!tall) {
    h += cell('n0', '0', 'g', 1, 1, 3, 1);
    for (let n = 1; n <= 36; n++) h += cell('n' + n, n, rcol(n), 3 - ((n - 1) % 3), Math.ceil(n / 3) + 1);
    ['c3', 'c2', 'c1'].forEach((k, i) => { h += cell(k, '2:1', 'o', i + 1, 14); });
    ['d1', 'd2', 'd3'].forEach((k, i) => { h += cell(k, OUT[k][0], 'o', 4, 2 + i * 4, 1, 4); });
    ['low', 'even', 'red', 'black', 'odd', 'high'].forEach((k, i) => { h += cell(k, k === 'red' ? '◆' : k === 'black' ? '◆' : OUT[k][0], 'o ' + k, 5, 2 + i * 2, 1, 2); });
    return `<div class="rboard wide">${h}</div>`;
  }
  h += cell('n0', '0', 'g', 1, 3, 1, 3);
  for (let n = 1; n <= 36; n++) h += cell('n' + n, n, rcol(n), Math.ceil(n / 3) + 1, 3 + ((n - 1) % 3));
  ['c1', 'c2', 'c3'].forEach((k, i) => { h += cell(k, '2:1', 'o', 14, 3 + i); });
  ['d1', 'd2', 'd3'].forEach((k, i) => { h += cell(k, OUT[k][0], 'o vt', 2 + i * 4, 2, 4, 1); });
  ['low', 'even', 'red', 'black', 'odd', 'high'].forEach((k, i) => { h += cell(k, k === 'red' || k === 'black' ? '◆' : OUT[k][0], 'o vt ' + k, 2 + i * 2, 1, 2, 1); });
  return `<div class="rboard tall">${h}</div>`;
}
/* The spin. The result is drawn first (a fair 1 in 37), then the ball is flown to it: the wheel turns one way and
   slows, the ball runs the other way round the rim, loses speed, drops off the track, rattles over the frets and
   settles in the winning pocket, where it rides the wheel round. */
const RSEG = 360 / 37;
const ballXY = (a, r) => { const t = a * Math.PI / 180; return [100 + r * Math.sin(t), 100 - r * Math.cos(t)]; };
function placeBall(a, r) { const b = $('#rball'); if (!b) return; const [x, y] = ballXY(a, r); b.setAttribute('cx', x.toFixed(2)); b.setAttribute('cy', y.toFixed(2)); }
function ballRun(n) {
  return new Promise(done => {
    const wheel = $('#rwrot'); if (!wheel) return done();
    wheel.style.transition = 'none';
    const pocket = WORDER.indexOf(n) * RSEG, W0 = RL.rot;
    const T = RM ? 600 : 5200, Tw = T * 0.94, Tland = T, Tdrop = T * 0.62;   // ms: ball settles, wheel stops just before, ball leaves the rim
    const Wtot = 360 * 2 + Math.random() * 360;                               // the wheel: two or three turns, slowing to a stop
    const Wat = p => W0 + Wtot * (1 - Math.pow(1 - Math.min(1, p * T / Tw), 2.2));
    const B0 = RL.ball == null ? Math.random() * 360 : RL.ball;
    const landAbs = Wat(Tland / T) + pocket;                                  // where the pocket is when the ball lands
    let Btot = B0 - landAbs; Btot = ((Btot % 360) + 360) % 360 + 360 * 7;     // the ball: about seven turns the other way
    const Bat = q => B0 - Btot * (1 - Math.pow(1 - q, 1.8));
    const jit = [(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 12];
    let lastFret = null; const t0 = performance.now();
    const frame = now => {
      const t = Math.min(T, now - t0), p = t / T, w = Wat(p);
      wheel.style.transform = `rotate(${w}deg)`;
      let a, r;
      if (t < Tland) {
        const q = t / Tland;
        a = Bat(q);
        if (t < Tdrop) r = 93;
        else {
          // off the rim: falls inward, bounces off the frets a few times, each bounce smaller
          const d = (t - Tdrop) / (Tland - Tdrop);
          r = 93 - 26 * d + Math.abs(Math.sin(d * Math.PI * 3.5)) * 9 * (1 - d);
          const k = Math.min(2, Math.floor(d * 3));
          a += jit[k] * Math.sin(d * Math.PI * 3) * (1 - d);
          const fret = Math.floor((a - w) / RSEG);
          if (fret !== lastFret) { lastFret = fret; if (!RM) Snd.tick(); }
        }
      } else { a = w + pocket; r = 67; }
      placeBall(a, r);
      if (t < T) requestAnimationFrame(frame);
      else { RL.rot = w % 360; RL.ball = (w + pocket) % 360; wheel.style.transform = `rotate(${RL.rot}deg)`; placeBall(RL.ball, 67); done(); }
    };
    let ticked = 0; const rim = setInterval(() => { if (++ticked > 14) clearInterval(rim); else if (!RM) Snd.tick(); }, 180);
    requestAnimationFrame(frame);
  });
}
ROOMS.roulette = {
  title: 'Roulette',
  enter() {
    const tall = innerWidth < 700 && innerHeight > innerWidth;
    const chips = stop().chips; if (!chips.includes(RL.chip)) RL.chip = chips[1];
    RL.bets = {}; RL.spinning = false; RL.buyStorm = false;
    $('#gbody').innerHTML = `<div class="rroom ${tall ? 'tall' : 'wide'}">
      <div class="rtop"><div class="rwheel" id="rwheel">${wheelSVG()}<div class="rres" id="rres"></div></div>
      <div class="rinfo"><div class="rhist" id="rhist"></div><div class="rstorminfo" id="rstorminfo"></div><div class="rwin" id="rwin"></div></div></div>
      ${boardHTML(tall)}
      <div class="rbar"><div class="rchips">${chips.map(v => `<button class="rcsel${v === RL.chip ? ' on' : ''}" data-g="chip:${v}">${chipHTML(v)}</button>`).join('')}</div>
      <div class="rbtns"><button class="btn" data-g="rclear">Clear</button><button class="btn" data-g="rrebet">Rebet</button><button class="btn sbuy" data-g="rstorm" id="rstormb"></button><button class="btn primary" data-g="rspin" id="rspin">Spin</button></div>
      <div class="lbl rtot" id="rtot"></div></div>
      <details class="spay"><summary>Payouts and the storm</summary><p class="lbl">Straight number 35:1 · Dozen or column 2:1 · Red, black, odd, even, 1–18, 19–36 1:1. Single zero: zero loses every outside bet.</p><p class="lbl">⚡ The storm: about one spin in five, lightning strikes 1 to 5 numbers before the ball drops. A straight bet on a struck number pays ×50 to ×500 instead of 35:1. Buy the storm and it strikes on your next spin, for a quarter of your straight-up bets (at least the table minimum).</p></details></div>`;
    this.mark(); this.hist(); this.ui();
    const r = $('#rwrot'); r.style.transformOrigin = '100px 100px'; r.style.transform = `rotate(${RL.rot}deg)`;
    if (RL.ball != null) placeBall(RL.ball, 67); else placeBall(0, 93);
  },
  held: () => RL.spinning,
  leave() { if (!RL.spinning) { S.bank += rTotal(RL.bets); RL.bets = {}; } },
  act(a) {
    if (RL.spinning) return;
    if (a.startsWith('chip:')) { RL.chip = +a.slice(5); $$('.rcsel').forEach(b => b.classList.toggle('on', b.dataset.g === a)); Snd.chip(); return; }
    if (a.startsWith('rb:')) {
      const k = a.slice(3), v = RL.chip, cap = k[0] === 'n' ? Math.max(stop().min, stop().max / 10) : stop().max;
      if (S.bank < v) { toast('Not enough chips.'); return; }
      if ((RL.bets[k] || 0) + v > cap) { toast(`The limit there is ${fmt(cap)}.`); return; }
      RL.bets[k] = (RL.bets[k] || 0) + v; S.bank -= v; Snd.chip(); this.mark(); this.ui(); return;
    }
    if (a === 'rclear') { S.bank += rTotal(RL.bets); RL.bets = {}; RL.buyStorm = false; this.mark(); this.ui(); }
    if (a === 'rrebet') { const t = rTotal(RL.last); if (!t) return; S.bank += rTotal(RL.bets); if (S.bank < t) { S.bank -= rTotal(RL.bets); toast('Not enough for that rebet.'); return; } RL.bets = { ...RL.last }; S.bank -= t; Snd.chip(); this.mark(); this.ui(); }
    if (a === 'rstorm') { if (RL.buyStorm) { RL.buyStorm = false; this.ui(); return; } if (!rStraight(RL.bets)) { toast('Put a chip on a number first: the storm only pays straight-up bets.'); return; } RL.buyStorm = true; this.ui(); }
    if (a === 'rspin') this.spin();
  },
  mark() {
    $$('.rb').forEach(b => { const v = RL.bets[b.dataset.k]; const c = b.querySelector('.rchip'); c.innerHTML = v ? `${chipHTML(topChip(v), 'mini')}<b>${short(v)}</b>` : ''; b.classList.toggle('bet', !!v); });
  },
  hist() { $('#rhist').innerHTML = RL.hist.slice(0, 14).map((n, i) => `<span class="rh ${rcol(n)}${i ? '' : ' last'}">${n}</span>`).join('') || '<span class="lbl">No spins yet</span>'; },
  ui() {
    if (G.kind !== 'roulette' || !$('#rspin')) return;
    const t = rTotal(RL.bets), cost = RL.buyStorm ? stormCost() : 0;
    $('#rspin').disabled = !t || S.bank < cost;
    $('#rtot').textContent = t ? `On the table: ${fmt(t)}${cost ? ` · storm ${fmt(cost)}` : ''}` : 'Pick a chip, tap the board, spin.';
    const b = $('#rstormb'); b.classList.toggle('arm', RL.buyStorm);
    b.textContent = RL.buyStorm ? `⚡ Storm bought: ${fmt(stormCost())}` : `⚡ Buy the storm${rStraight(RL.bets) ? ` · ${fmt(stormCost())}` : ''}`;
    bankHUD();
  },
  async spin() {
    const t = rTotal(RL.bets); if (!t || RL.spinning) return;
    const bought = RL.buyStorm, cost = bought ? stormCost() : 0;
    if (cost) { if (S.bank < cost) { toast('Not enough for the storm.'); return; } money(-cost, ''); }
    RL.spinning = true; RL.buyStorm = false; RL.last = { ...RL.bets }; this.ui();
    $('#rwin').innerHTML = ''; $('#rres').textContent = ''; $$('.rb').forEach(b => b.classList.remove('won', 'struck'));
    $$('.rstorm').forEach(e => { e.textContent = ''; });
    const storm = makeStorm(bought);
    if (storm.length) {
      $('#rstorminfo').innerHTML = '<b class="rbolt">⚡ STORM ⚡</b>'; $('.rroom').classList.add('storm'); Snd.alarm();
      for (const z of storm) { await wait(550); const b = $(`.rb[data-k="n${z.n}"]`); if (b) { b.classList.add('struck'); b.querySelector('.rstorm').textContent = `×${z.m}`; } Snd.level(); $('#rstorminfo').innerHTML += `<span class="rz">${z.n} ×${z.m}</span>`; }
      await wait(500);
    } else $('#rstorminfo').innerHTML = '';
    const n = Math.floor(Math.random() * 37);
    await ballRun(n);
    RL.hist.unshift(n); this.hist();
    $('#rres').innerHTML = `<b class="${rcol(n)}">${n}</b>`;
    const win = rouletteWin(RL.bets, n, storm);
    $$('.rb').forEach(b => { const k = b.dataset.k; if (k[0] === 'n' ? +k.slice(1) === n : OUT[k][2](n)) b.classList.add('won'); });
    S.bank += t; money(win - t, win > t ? 'Roulette' : '');
    const zap = storm.find(z => z.n === n && RL.bets['n' + n]);
    if (win > 0) {
      $('#rwin').innerHTML = `${zap ? `<span class="tbig">⚡ ×${zap.m} LIGHTNING</span>` : ''}<b>${fmt(win)}</b><i>${win > t ? `+${fmt(win - t)}` : ''}</i>`;
      if (zap || win >= t * 10) { confetti(zap ? 160 : 70); Snd.bj(); } else Snd.win();
      coins($('#rwheel'), Math.min(14, 3 + Math.round(win / t)));
    } else { $('#rwin').innerHTML = `<i>${n} ${rcol(n) === 'r' ? 'red' : rcol(n) === 'b' ? 'black' : 'green'}. No win.</i>`; Snd.tick(); }
    await wait(1400);
    RL.bets = {}; this.mark(); $('.rroom').classList.remove('storm');
    RL.spinning = false; save(); this.ui();
  }
};
window.ROUL_TEST = { rouletteWin, makeStorm, OUT, WORDER, RL };
window.POKER_TEST = { score, equity, CAT, catOf };
})();
