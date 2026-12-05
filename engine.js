/* Book Jack: blackjack engine. Pure functions, no DOM, so it can be tested in Node. */
(function (root) {
  const SUITS = ['♠', '♥', '♦', '♣'];
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const val = r => r === 'A' ? 11 : (r === '10' || r === 'J' || r === 'Q' || r === 'K') ? 10 : +r;
  // Hi-Lo: 2-6 are +1, 7-9 are 0, tens and Aces are -1
  const hilo = r => { const v = val(r); return v <= 6 ? 1 : v >= 10 ? -1 : 0; };
  const red = s => s === '♥' || s === '♦';

  function total(cards) {
    let t = 0, a = 0;
    for (const c of cards) { t += val(c.r); if (c.r === 'A') a++; }
    while (t > 21 && a) { t -= 10; a--; }
    return { t, soft: a > 0 };
  }
  const isBJ = cards => cards.length === 2 && total(cards).t === 21;

  let uid = 0;
  function newShoe(decks, rnd = Math.random) {
    const s = [];
    for (let d = 0; d < decks; d++) for (const su of SUITS) for (const r of RANKS) s.push({ r, s: su, id: ++uid });
    for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
    return s;
  }

  const an = d => d === 11 ? 'an Ace' : d === 8 ? 'an 8' : 'a ' + d;

  /* Basic strategy for 4 or more decks, double after split allowed, late surrender where offered.
     rules: {h17}, opt: {canDouble, canSplit, canSurrender}
     Returns {move: H|S|D|P|R, raw: chart code (Dh, Ds...), why} */
  function advise(cards, upRank, rules, opt) {
    const d = val(upRank), h17 = !!rules.h17, { t, soft } = total(cards);
    const two = cards.length === 2;
    const pair = two && val(cards[0].r) === val(cards[1].r);
    const fin = (raw, why) => {
      let move = raw;
      if (raw === 'Dh') move = opt.canDouble ? 'D' : 'H';
      else if (raw === 'Ds') move = opt.canDouble ? 'D' : 'S';
      return { move, raw, why };
    };
    if (pair && opt.canSplit) {
      const p = val(cards[0].r);
      if (p === 11) return fin('P', 'Always split Aces. Two hands starting at 11 beat one soft 12.');
      if (p === 8) {
        if (h17 && opt.canSurrender && d === 11) return fin('R', '8,8 against an Ace when the dealer hits soft 17 is the one exception to splitting 8s: surrender and save half.');
        return fin('P', 'Always split 8s. 16 is the worst total in the game, but each 8 is a fresh start.');
      }
      if (p === 9 && [2, 3, 4, 5, 6, 8, 9].includes(d)) return fin('P', 'Split 9s against 2 to 9, except 7. Two hands starting at 9 earn more than one 18.');
      if ((p === 7 || p === 2 || p === 3) && d <= 7) return fin('P', `Split ${p}s against 2 to 7. The dealer is weak and you may double after splitting.`);
      if (p === 6 && d <= 6) return fin('P', 'Split 6s against 2 to 6. When the dealer shows a bust card, put more money out.');
      if (p === 4 && (d === 5 || d === 6)) return fin('P', 'Split 4s only against 5 or 6, the dealer\'s weakest cards, because you can double after the split.');
    }
    if (opt.canSurrender && !soft) {
      if (t === 16 && d >= 9) return fin('R', `Hard 16 against ${an(d)} loses well over half the time. Surrender gets back half your bet.`);
      if (t === 15 && (d === 10 || (h17 && d === 11))) return fin('R', `Hard 15 against ${an(d)} is a big underdog. Surrender and keep half.`);
      if (t === 17 && h17 && d === 11) return fin('R', 'When the dealer hits soft 17, hard 17 against an Ace is a surrender.');
    }
    if (soft) {
      if (t >= 20) return fin('S', `Soft ${t}: stand. It is already a winning hand.`);
      if (t === 19) return h17 && d === 6
        ? fin('Ds', 'Soft 19 against a 6 when the dealer hits soft 17: double. Otherwise stand.')
        : fin('S', 'Soft 19 is strong. Stand.');
      if (t === 18) {
        if (d <= 6 && (h17 || d >= 3)) return fin('Ds', `Soft 18 against ${an(d)}: double. If you can't, stand.`);
        if (d <= 8) return fin('S', `Soft 18 against ${an(d)}: stand. 18 is ahead here.`);
        return fin('H', `Soft 18 against ${an(d)} is behind. Hit, no single card can bust you.`);
      }
      if (t === 17) return d >= 3 && d <= 6
        ? fin('Dh', 'Soft 17 against 3 to 6: double.')
        : fin('H', 'Soft 17 is never good enough to stand. Hit, the Ace can drop to 1.');
      if (t >= 15) return d >= 4 && d <= 6
        ? fin('Dh', `Soft ${t} against 4, 5 or 6: double.`)
        : fin('H', `Soft ${t}: hit. You can't bust with one card.`);
      if (t >= 13) return d >= 5 && d <= 6
        ? fin('Dh', `Soft ${t} against 5 or 6: double.`)
        : fin('H', `Soft ${t}: hit. No card can bust you.`);
      return fin('H', 'Hit. No card can bust you.');
    }
    if (t >= 17) return fin('S', `Hard ${t}: stand. Hitting busts too often.`);
    if (t >= 13) return d <= 6
      ? fin('S', `Hard ${t} against ${an(d)}: stand. The dealer must draw to a weak card and busts often.`)
      : fin('H', `Hard ${t} against ${an(d)}: hit. Assume the dealer makes 17 or more.`);
    if (t === 12) return d >= 4 && d <= 6
      ? fin('S', `Hard 12 against ${an(d)}: stand and let the dealer bust.`)
      : fin('H', `Hard 12 against ${an(d)}: hit. Only a 10-value card busts you.`);
    if (t === 11) return d <= 10 || h17
      ? fin('Dh', `11 against ${an(d)}: double. It is the best doubling hand there is.`)
      : fin('H', '11 against an Ace when the dealer stands on soft 17: hit, don\'t double.');
    if (t === 10) return d <= 9
      ? fin('Dh', `10 against ${an(d)}: double, you are the favourite.`)
      : fin('H', `10 against ${an(d)}: just hit.`);
    if (t === 9) return d >= 3 && d <= 6
      ? fin('Dh', `9 against ${an(d)}: double.`)
      : fin('H', `9 against ${an(d)}: hit.`);
    return fin('H', `Hard ${t}: always hit, you can't bust.`);
  }

  /* 21+3: your two cards plus the dealer's up card, scored as a three-card poker hand */
  function twentyOnePlus3(a, b, c) {
    const cs = [a, b, c];
    const flush = cs.every(x => x.s === a.s);
    const trips = cs.every(x => x.r === a.r);
    const idx = cs.map(x => RANKS.indexOf(x.r) + 1).sort((x, y) => x - y); // A=1 ... K=13
    const run = v => v[0] + 1 === v[1] && v[1] + 1 === v[2];
    const straight = run(idx) || (idx[0] === 1 && idx[1] === 12 && idx[2] === 13);
    if (trips && flush) return { name: 'Suited trips', pay: 100 };
    if (straight && flush) return { name: 'Straight flush', pay: 40 };
    if (trips) return { name: 'Three of a kind', pay: 30 };
    if (straight) return { name: 'Straight', pay: 10 };
    if (flush) return { name: 'Flush', pay: 5 };
    return null;
  }

  /* Perfect Pairs: your first two cards */
  function perfectPairs(a, b) {
    if (a.r !== b.r) return null;
    if (a.s === b.s) return { name: 'Perfect pair', pay: 25 };
    if (red(a.s) === red(b.s)) return { name: 'Coloured pair', pay: 12 };
    return { name: 'Mixed pair', pay: 6 };
  }


  /* Play one full round at a table: every seat plays by the book against one dealer hand,
     dealt in casino order (one card to each seat, dealer up, second card each, dealer hole).
     bets: one entry per seat. Returns each seat's net and every card that was turned face up. */
  function playTable(shoe, rules, bets) {
    const seen = [], d = () => { const c = shoe.pop(); seen.push(c); return c; };
    const P = bets.map(b => [{ cards: [], bet: b }]), dl = [];
    for (let k = 0; k < 2; k++) { P.forEach(h => h[0].cards.push(d())); if (k === 0) dl.push(d()); else dl.push(shoe.pop()); }
    const hole = dl[1], dBJ = isBJ(dl), up = dl[0].r;
    const nets = P.map(() => 0);
    if (dBJ) { seen.push(hole); P.forEach((h, i) => { nets[i] = isBJ(h[0].cards) ? 0 : -h[0].bet; }); return { nets, seen, dealer: dl.slice(), hands: P.map(hs => hs.map(h => h.cards.slice())) }; }
    let live = false;
    P.forEach((hands, si) => {
      if (isBJ(hands[0].cards)) { hands[0].bj = true; return; }
      for (let i = 0; i < hands.length; i++) {
        const h = hands[i];
        if (h.cards.length === 1) { h.cards.push(d()); if (h.aces) continue; }
        for (;;) {
          const two = h.cards.length === 2;
          if (total(h.cards).t >= 21) break;
          const o = { canDouble: two, canSplit: two && hands.length < 4 && val(h.cards[0].r) === val(h.cards[1].r), canSurrender: !!rules.surrender && two && hands.length === 1 };
          const m = advise(h.cards, up, rules, o).move;
          if (m === 'S') break;
          if (m === 'R') { h.surr = true; break; }
          if (m === 'D') { h.bet *= 2; h.cards.push(d()); break; }
          if (m === 'P') { const c2 = h.cards.pop(), aces = c2.r === 'A'; hands.splice(i + 1, 0, { cards: [c2], bet: h.bet, aces }); h.aces = aces; h.cards.push(d()); if (aces) break; continue; }
          h.cards.push(d());
        }
        if (!h.surr && total(h.cards).t <= 21) live = true;
      }
    });
    seen.push(hole);
    if (live) for (;;) { const { t, soft } = total(dl); if (t < 17 || (rules.h17 && t === 17 && soft)) dl.push(d()); else break; }
    const dt = total(dl).t;
    P.forEach((hands, si) => {
      for (const h of hands) {
        if (h.bj) { nets[si] += 1.5 * h.bet; continue; }
        const t = total(h.cards).t;
        if (h.surr) nets[si] -= h.bet / 2; else if (t > 21) nets[si] -= h.bet; else if (dt > 21 || t > dt) nets[si] += h.bet; else if (t < dt) nets[si] -= h.bet;
      }
    });
    return { nets, seen, dealer: dl.slice(), hands: P.map(hs => hs.map(h => h.cards.slice())) };
  }
  const playRound = (shoe, rules, bet = 1) => { const r = playTable(shoe, rules, [bet]); return { net: r.nets[0], seen: r.seen }; };

  /* Odds from the cards still unseen (the shoe plus the dealer's hole card). comp[v] counts cards of value v, 2..11. */
  function comp(cards) { const c = Array(12).fill(0); for (const x of cards) c[val(x.r)]++; return c; }
  function bustIfHit(hand, cm) {
    const { t, soft } = total(hand), n = cm.reduce((a, b) => a + b, 0);
    if (soft || t < 12 || !n) return 0;
    let b = 0; for (let v = 2; v <= 10; v++) if (t + v > 21) b += cm[v];
    return b / n;
  }
  /* Dealer's final total, drawing from this composition (sampling with replacement: accurate to well under a percent).
     Accounts for the peek: with a ten or Ace up and no blackjack, the hole card can't complete one. */
  function dealerOdds(upR, cm, h17) {
    const n = cm.reduce((a, b) => a + b, 0), p = cm.map(x => x / n), out = { 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, bust: 0 };
    const go = (t, aces, pr, depth) => {
      while (t > 21 && aces) { t -= 10; aces--; }
      if (t > 21) { out.bust += pr; return; }
      if (t > 17 || (t === 17 && !(h17 && aces))) { out[t] += pr; return; }
      if (depth > 12) { out[17] += pr; return; }
      for (let v = 2; v <= 11; v++) if (p[v]) go(t + v, aces + (v === 11), pr * p[v], depth + 1);
    };
    const u = val(upR);
    let norm = 1; const excl = u === 10 ? 11 : u === 11 ? 10 : 0;
    if (excl) norm = 1 - p[excl];
    for (let v = 2; v <= 11; v++) if (p[v] && v !== excl) go(u + v, (u === 11) + (v === 11), p[v] / norm, 1);
    return out;
  }

  // decks left, rounded to the nearest half deck, as a player would eyeball the discard tray
  const decksLeft = n => Math.max(0.5, Math.round(n / 26) / 2);
  const trueCount = (rc, cardsLeft) => Math.trunc(rc / decksLeft(cardsLeft));

  root.HOC = { SUITS, RANKS, val, hilo, red, total, isBJ, newShoe, advise, twentyOnePlus3, perfectPairs, decksLeft, trueCount, playRound, playTable, comp, bustIfHit, dealerOdds };
})(typeof window !== 'undefined' ? window : globalThis);
