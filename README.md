# Book Jack

A free blackjack game about counting cards as a team. Play money only.

- Full 7-seat tables: named players with their own faces, builds and personalities, a dealer, and table talk
- Your crew: three spotters count their own live tables and signal you with the running count hidden in small talk; walk over, bet big, walk away when it cools
- Every table runs a real 4-deck shoe, cut at 75%, with a 10 second shuffle
- Full assist (counts on every table, real odds from the cards left, book moves, code words filled in), Practice and Pro modes
- Deal speed 1x, 2x, 4x
- Level 1 is Vera's school: card values, running and true count, team play, and a live 100,000-round simulation of playing alone versus with the crew
- Five casinos on the route map, heat and getting backed off, side bets (21+3, Perfect Pairs)

Engine (`engine.js`): basic strategy, multi-seat rounds, Hi-Lo, odds. Measured house edge with perfect play: 0.40% (4 decks, S17, DAS) over 8 million hands.

Static site, no build step. Open `index.html`.
