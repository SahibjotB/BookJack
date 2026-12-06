# Book Jack

A free blackjack game about counting cards as a team. Play money only. Live at bookjack.ca.

Story: Jack, named after the game by his late grandfather Walt, wins big counting cards at a casino in Mexico that a cartel boss owns. The boss recognises him as the grandson of his old partner and makes him the lead man on his casino heists. In every city an old-timer remembers Walt. See `STORY.md`.

The logo (`logo.svg`) is an open book whose pages are an ace and a jack, sitting on a deck of cards.

- Tables with a dealer, two or three other players with their own faces and personalities, and table talk
- Your crew: three spotters count their own live tables and signal you with the running count hidden in small talk. Any table running above the count you're sitting at gets called in, and you can switch tables at any time from the table view
- XP comes from winning hands, yours and your crew's (a spotter's win at their own table). At the end of the night (End the night on the floor, travelling, or the save menu) you get a summary of XP and money won, plus bonus XP
- The first table: Maya says her drink is "too sweet" (Sweet is the code for a running count of +16), and you walk over to her table
- A bankroll bar along the bottom flashes +$ or −$ after every hand and side bet, with tonight's total beside it
- Music made live in the browser: a laid-back hip hop beat on the casino floor, a softer score for story scenes, a tense track when heat is high, and faster, louder tracks on a hot table or a win streak (true count +2 or three straight wins) and a blazing count (+5 or five straight wins)
- Chips stack up with a clack for each chip when you win or a side bet hits; a bust plays a falling loss sound
- Every table runs a real 4-deck shoe, cut at 75%, with a 10 second shuffle
- Full assist (exact count on every table, real odds from the cards left, book moves), Practice and Pro modes. Level 1 and the first casino have no tests
- Deal speed 1x, 2x, 4x
- Title screen with three save files. The prologue starts at the resort and puts you straight at a La Perla table at a true count of +12, with every card in the shoe remembered and the exact win chance of each move shown. Then the kidnapping, with illustrated scenes behind the story text (resort, taxi, the road, a cell, the boss's office, La Perla, and one for each city) Story scenes play in a text box along the bottom: click or press Space to go on
- Casino floor: a 2D map of six tables with the exact count, live hands and the best bet at each; click a table to sit
- The first night follows Grandpa's six rules: the book, card values, running and true count, the crew, and betting the count. Then the story skips six weeks to the $250,000 and Don Severo's $100,000 for your own team
- Photographic memory: the odds panel uses every card you have seen from the shoe, plus the count for cards dealt before you sat. It never peeks at the real shoe
- A drawn casino floor (`floor.js`): six blackjack tables your crew is working, poker, roulette, six slot machines and the bar. Tap anything and Jack walks over to it.
- More rooms after training (`games.js`, `games.css`): a crew run you watch from the bar, Texas Hold'em poker, single-zero roulette with a buyable lightning storm (1 to 5 numbers pay ×50 to ×500), and six slot machines. Three modern ones (Piñata Fiesta and Templo del Sol: 6×5 pay-anywhere tumbles with multipliers; Estampida: 6×4, 4,096 ways with multiplier wilds) are tuned to about 105% return, and three classics (Bóveda de Oro, El Coyote, La Catrina). Every machine has a bonus you can land or buy.
- Slot luck: skills (Lady Luck, plus 2% per skill owned) and two crew members, Paloma and Ramiro, give a losing spin a free lucky respin. Paloma and Ramiro can also spin for you.
- Side-bet wins stack the payout chips on the circle and count up; switching tables keeps your side bets and sizes the main bet to the count.
- Skip to a signal: deal real rounds at the other tables, fast, until a spotter signals
- Skills: one point per rank, for things like teaching the crew your memory, insurance sense and sharper signals
- New crew as you rank up: Valeria (heat builds slower), Lucía (a croupier with a memory like yours), El Profe (spots a fourth table), Los Cuervos (casinos forget you faster), El Silencio (back-offs end quietly)
- Jack's office menu after the first night: casinos, crew, skills, businesses that pay out every night, Grandpa Walt's story, and settings
- Built for phones: small and large screens, portrait and landscape, with large tap targets
- Five casinos across Mexico (Puerto Ámbar, Tijuana, Monterrey, Mazatlán, Mexico City). Each one keeps its own heat, which cools while you play elsewhere. Getting backed off, and side bets (21+3, Perfect Pairs)
- Things happen between hands every few hands, and you choose what Jack does: security closing in (the eye in the sky, a pit boss asking for ID, a guard tailing you to the cage, a man with a book of counters' photos) shows up more the hotter you are, and the story keeps moving (a dealer's tip that turns a table hot for real, a high roller who wants to copy your bets, a sloppy rival team, Theo getting recognized, comp drinks). Choices cost heat, small tips or a crew member for the night, never your bankroll

Engine (`engine.js`): basic strategy, multi-seat rounds, Hi-Lo, odds. Measured house edge with perfect play: 0.40% (4 decks, S17, DAS) over 8 million hands.

Static site, no build step. Open `index.html`.
- Real shoes: each table deals a double deck, a 6-deck or an 8-deck shoe with its own cut card (about 65%, 75% or 78% dealt). Fewer decks make the true count move faster.
- Epilogue: after Mexico City, the crew follows Arturo's money to the Silver Mesa in Las Vegas ($100,000 goal).
