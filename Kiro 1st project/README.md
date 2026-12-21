# Tic-Tac-Toe Arena

A colorful, animated Tic-Tac-Toe game with photo profiles, sound effects,
confetti celebrations and a MySQL-backed leaderboard.

## Features

- Animated gradient welcome page with a **Start Now** button
- Game modes: **2 Players** or **vs Computer** (Easy / Normal / Impossible)
- Animated, colour-drifting background plus a paint button that cycles palettes
- Both players enter their names and upload profile photos
  (the computer plays with its own robot avatar)
- Stylish profile cards, then a colorful 3x3 board played with each player's photo
- Live turn indicator and scoreboard (wins + draws)
- Winner overlay with trophy, winner photo/name and confetti rain,
  plus a crystal-glass clink chime layered over the victory fanfare
- **Restart**, **New Game** and **Reset Score** controls
- Synthesized sound effects (clicks, moves, win fanfare + glass chime,
  draw, mute toggle)
- Top-10 leaderboard saved in MySQL
- Fully responsive (mobile + desktop) with reduced-motion support

## Project layout

```
index.html              UI (welcome, setup, game, winner overlay)
css/style.css           theme, animations, responsive rules
js/sound.js             Web Audio sound effects (no audio files needed)
js/confetti.js          canvas confetti + particle bursts
js/app.js               game controller and API calls
api/config.php          PDO MySQL connection + JSON helpers
api/upload.php          player registration + photo upload
api/game_result.php     saves a match, updates win/loss/draw stats
api/leaderboard.php     top-10 leaderboard
database.sql            schema (players, matches, leaderboard view)
uploads/                uploaded photos (writable by the web server)
```

## Setup with XAMPP / WAMP / LAMP

1. Copy the whole project folder into your web root, e.g.
   `C:\xampp\htdocs\tictactoe` (XAMPP) or `/var/www/html/tictactoe`.
2. Start **Apache** and **MySQL**.
3. Import the schema once (phpMyAdmin -> Import -> `database.sql`,
   or `mysql -u root -p < database.sql`).
4. If your MySQL password is not empty, set it in `api/config.php`
   (`DB_USER` / `DB_PASS`).
5. Make sure the `uploads/` folder is writable by the web server
   (`chmod 775 uploads` on Linux).
6. Open http://localhost/tictactoe/ and play.

## Notes

- If the page is opened without PHP (plain `file://`), the game still runs
  fully offline: photos are previewed locally and scores stay in the page.
  The welcome screen tells you whether the server connection is live.
- Photos are validated server-side: JPG/PNG/WEBP/GIF only, max 2 MB, and
  image data is verified with `getimagesize()`.
- Cells can also be played with keyboard keys `1`-`9`.
- Results are stored per match (`matches` table) and aggregated on the
  `players` table for the leaderboard view.
