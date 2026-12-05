# Book Jack

A free-to-play blackjack game that teaches you to play by the book and count cards.
Travel a route of five casinos, clear each one's mission, keep the heat down, and build a crew.

Play money only. Chips have no cash value.

## Features

- Every casino deals from a 4-deck shoe; basic strategy coach for S17 and H17, double after split, late surrender
- Team play: three spotters count their own simulated tables and signal the big player with the running count hidden in small talk; join hot tables, bet the count, walk when it cools
- Level 1 ends with a live 200,000-round simulation: flat bettor versus the crew
- Edge model: about -0.4% off the top with perfect play, +0.5% per true count
- Three modes: Coach (hints), Practice (verdict after each move), Pro (no assistance, most XP)
- XP, ranks, streak multiplier and skill points
- Five casinos as levels, each with a mission and its own rules
- Level 1 is a required 8-lesson counting tutorial with Vera: house edge, Hi-Lo values, running count with crew code words (+16 is "Sweet"), true count, bet ramp and the math of the player edge, ending in an exam
- Live count teacher: value tags on every card, code word, true count, current edge and exact raise/lower bet calls
- Hi-Lo card counting: count checks, speed and true count drills
- Heat meter: big bet jumps get you backed off
- Side bets: 21+3 and Perfect Pairs
- Crew upgrades, including spotters that earn while you're away
- Synthesised sound effects (Web Audio, no audio files)
- Fits any screen: the table sizes itself to the viewport with no scrolling

## Run locally

It's a static site with no build step. Open `index.html`, or serve the folder:

```sh
npx serve .
```

## Files

- `engine.js`: blackjack rules, basic strategy, side bets, Hi-Lo. Pure functions, testable in Node.
- `app.js`: table, campaign, coaching, sound, effects and saving (localStorage).
- `index.html`: markup and styles.

## Monetization hooks

`Monetize` in `app.js` has switches for ad slots (`[data-ad-slot]` elements) and a future premium tier.
Both are off, and nothing takes real money.
