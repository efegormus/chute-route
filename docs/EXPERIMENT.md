# A/B test: when should the game explain its rule?

Written on 31 December 2026, before the first result came in.

**Question.** Do more new players reach level 5 if they read the rule first, or if they meet it at their first mistake?

| Group | What the player sees |
|---|---|
| A, the current tutorial | Captain Gus explains "last in, first out" before level 1, and blocked travelers before level 2 |
| B | Captain Gus only says how to board. The rule appears the first time a traveler's way out is blocked |

Everything else is the same, including the glowing hint in level 1.

**Who takes part.** People who open the game for the first time at `#playtest`. The game puts each one in A or B at random and keeps them there. Anyone who has already played is left out. All other players get A.

**Main result.** The share of players who reached level 5.

**Also watched.** Losses in levels 1 to 4. This helps explain the main result but does not decide the winner.

**When it ends.** On 17 January 2027, or at 150 players in each group if that comes first. The groups are compared once, at the end.

**How it is judged.** Fisher's exact test at the 5% level, with a 95% interval for the difference. `node tools/playtest.mjs reports.txt` prints both.

**Decision.** Switch to B only if it clearly wins. If the result is not conclusive, keep A.

## Limits

- Seeing 60% become 75% takes about 150 players in each group. With 20 or 30 players in total, only a very large difference would show.
- The game has no server, so a player counts only if they send their report. People who quit early are less likely to send one, which can make both groups look better than they are. Ask everyone for their report, above all those who stopped.
- Testers are mostly friends and students, not typical players.

## Result

Not in yet.
