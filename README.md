# Chute Route

A one-tap puzzle about boarding a plane in the right order. **The last one in is the first one out**, so board the wrong person last and someone else cannot jump.

![Chute Route](docs/store/play-feature-1024x500.png)

| Playing level 9 | Cargo planes flip the rule | Passport stamps |
|---|---|---|
| <img src="docs/play.gif" alt="Boarding travelers and dropping them over Paris, Cairo and New York" width="250"> | <img src="docs/store/ios/3-cargo.png" alt="A cargo plane at night" width="250"> | <img src="docs/store/ios/4-passport.png" alt="Passport" width="250"> |

**[Play it in your browser](https://efegormus.github.io/chute-route/)**

## Play and run

```
npm start        # play at http://localhost:3000
npm test         # rules, plus proof that all 40 levels can be won perfectly
npm run test:ui  # plays the real game in a browser (needs: pip install playwright)
node tools/playtest.mjs reports.txt  # shows where real players get stuck, and compares the two tutorials
npm run android  # creates the Android project
npm run ios      # creates the iPhone project
```

No build step and no runtime dependencies: open `www/index.html` and it runs.

## How it works

- `www/engine.js`: rules, solver, level generator and a simulated player. It never touches the screen, so the same file runs in the game, the tests and the level builder.
- Nonstop runs come from a seed. A challenge link holds only the seed and the score (`#fly=seed-score`), so two people can play the same run without a server.
- `www/game.js`: settles every move in the engine at once, then plays back the result as animation.
- `www/art.js`, `www/audio.js`: every picture is drawn on canvas and every sound is synthesised. There are no image or audio files.
- `www/shop.js`: two optional one-time purchases through Google Play and the App Store. No server.
- `tools/build.mjs`: builds the 40 levels.
- `tools/native.mjs`: turns the web game into Android and iOS apps with Capacitor.

## Level design

A plane is a stack, a cargo plane is a queue. For each level the builder creates hundreds of candidates backwards from a perfect solution, so every level is winnable. A simulated casual player then plays each candidate hundreds of times, and the builder keeps the one whose win rate is closest to the target. The targets rise and fall in waves, with a peak every tenth level.

Early on, one trick (always board the farthest traveler first) solved most levels. The builder now measures that trick too and penalises levels it solves too easily.

These win rates come from a simulation, not from real players.

## Credits

Fonts: Paytone One and Nunito, SIL Open Font License.
