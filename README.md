# Fox Hat

A React tribute to the 1981 LCD handheld egg-catching game. It keeps the LCD look, with original artwork in a vintage rubber-hose cartoon style. It's built to play in an iPhone browser.

**Play:** https://ckatselas.github.io/fox-hat/

## How to play

Hens lay eggs that roll down four chutes. Move the fox's upside-down top hat to the chute an egg is about to leave.

- Each catch scores 1 point. The game speeds up as your score rises.
- A dropped egg hatches into a chick that runs away, and you take a miss. Three misses end the game.
- When the owl is in its window, a miss counts only half (the icon blinks).
- Reaching 200 and 500 points clears your misses.
- **GAME A** is the normal game. **GAME B** starts faster and busier.

| Control | iPhone | Keyboard |
|---|---|---|
| Upper left / lower left | left red buttons | `Q` / `A` |
| Upper right / lower right | right red buttons | `P` / `L` |
| Move hat | — | arrow keys |
| Start | GAME A / GAME B | `1` / `2`, Enter |
| Pause | switch away from the app | Space |

On iPhone, tap **Share → Add to Home Screen** to play full-screen without Safari's toolbars. The phone's silent switch mutes the sound, and there's also a mute button in the top corner.

## Deploy to GitHub Pages

1. Create an empty repo on GitHub, for example `fox-hat`.
2. Push this folder:
   ```bash
   git init && git add . && git commit -m "Fox Hat"
   git branch -M main
   git remote add origin https://github.com/<you>/fox-hat.git
   git push -u origin main
   ```
3. In the repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. The workflow in `.github/workflows/deploy.yml` runs the tests, builds the site and publishes it to `https://<you>.github.io/fox-hat/`. Every later push to `main` redeploys it.

The build uses relative paths (`base: './'`), so you can name the repo anything.

## Develop

```bash
npm install
npm run dev      # local dev server (add --host to open it on your phone over Wi-Fi)
npm test         # game-logic tests
npm run build    # production build into dist/
```

- `src/engine.js`: pure game logic (ticks, spawning, scoring, misses, speed)
- `src/Screen.jsx`: SVG LCD screen. Every sprite is always drawn, and unlit ones show as faint ghosts.
- `src/App.jsx`: game loop, touch and keyboard input, pause and high score
- `src/sound.js`: Web Audio beeps
