# Book Jack

A free blackjack game about counting cards as a team. Play money only.

- Full 7-seat tables: named players with their own faces, builds and personalities, a dealer, and table talk
- Your crew: three spotters count their own live tables and signal you with the running count hidden in small talk; walk over, bet big, walk away when it cools
- Every table runs a real 4-deck shoe, cut at 75%, with a 10 second shuffle
- Full assist (exact count on every table, real odds from the cards left, book moves), Practice and Pro modes. Level 1 and the first casino have no tests
- Deal speed 1x, 2x, 4x
- Title screen with three save files; a prologue where Professor Mercer hires you to pay off student debt
- Casino floor: a 2D map of six tables with the exact count, teammates and the best bet at each; click a table to sit
- Level 1 is Mercer's school: card values, running and true count, team play, and a live 100,000-round simulation of playing alone versus with the crew
- Five casinos on the route map, heat and getting backed off, side bets (21+3, Perfect Pairs)

Engine (`engine.js`): basic strategy, multi-seat rounds, Hi-Lo, odds. Measured house edge with perfect play: 0.40% (4 decks, S17, DAS) over 8 million hands.

Static site, no build step. Open `index.html`.
