# Sam Joshua, portfolio

A portfolio told through a game of chess: a 3D room that turns into flat drawings, and a full chess game behind the joystick.

## Run it

```bash
npm install
npm run dev
```

The site opens at http://localhost:5180. `npm run build` writes the finished site to `dist`.

## What is where

- `src/content.js` holds the words about the projects, work and skills. Start here to change what the site says.
- `src/page.js` is the page, `src/style.css` its styles, `src/art.js` the drawings, `src/world.js` and `src/stage.js` the 3D room.
- `src/ending.js` is the board at the end of the page.
- `src/play/` is the chess game: rules, computer player, puzzles, review, stats.
- `server/` is optional: games between friends, the live lobby and accounts. The site hides those parts until `VITE_PLAY_SERVER` and `VITE_SIGN_IN` are set.
- `tools/` holds the tests and the scripts that made the pictures.

## Tests

```bash
node --test tools/stats.test.mjs tools/songs.test.mjs
cd server && node --test
```

## Thanks

The computer player is [Stockfish](https://stockfishchess.org) (GPL-3.0, see `public/engine/README.txt`), the puzzles are from [Lichess](https://lichess.org), and the piano is Alexander Holm's Salamander Grand (see `public/piano/LICENCE.txt`).
