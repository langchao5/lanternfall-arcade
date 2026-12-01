# LANTERNFALL — devlog

## Gameplay
You are a flying star-lantern over a night town. Dark stars fall from the
sky; your lantern auto-aims upward and fires beams of light (hold Space /
mouse / touch). Shatter a dark star to score; catch the spark it drops to
bank +25 and stretch the combo window. A star shattered within 90 px of the
lantern is a RISK BREAK and scores double. Chains of kills raise the combo
multiplier (one step per 4 kills, up to x8); the chain resets after 2.5 s
without a kill. 3 lantern lives, shown top-left as drawn lantern icons.
A dark star that hits the lantern or strikes the ground costs a life.
Press B for a lantern burst (1 per wave) that clears the screen, 5 points
per star. Waves escalate: speed 90+22n px/s, spawn interval
max(0.28, 0.9-0.06n) s; drifting side-to-side stars from wave 3; big
mother stars that split into three shards from wave 5. A wave ends after
45 s or 40 kills. P pauses, M mutes, R restarts instantly. Title, playing,
paused and game-over states; game over shows FINAL SCORE, BEST, WAVE
REACHED, best combo and stars shattered. Hi-score persists in localStorage.

## Design decisions
- Original game only: name, art, music and rules are LANTERNFALL's own.
  No commercial arcade IP, no copied sprites, no external assets at all.
- Canvas 2D, 960x640, deep indigo sky vs warm gold lantern light; all art
  drawn with canvas paths/gradients, all sound synthesized with WebAudio
  (oscillators + filtered noise, original A-minor arpeggio loop).
- File split by responsibility, ES modules with relative imports only:
  config / input / player / meteors / sparks / particles / audio /
  render / world / main. No libraries, no network references.
- Juice: screen shake, hit-stop freeze frames, shatter/pickup/break
  particles, spark magnet pull, floating score popups, hurt red flash,
  lantern flicker and thrust flame.
- Screenshot scenes (?shot=title|play|gameover, &seed=N): deterministic
  seeded placement via mulberry32 — a busy mid-wave-3 play scene with
  score/wave/lives/combo visible, and a game-over panel with final score
  1870, best, wave 4. Normal play ignores the query params.
- main.ts: starter logic kept intact; one authored edit (header comment
  rewritten for LANTERNFALL + a GAME_NAME constant). vendor/makefun-game.ts
  is byte-identical to the kit copy (sha256 verified).

## Revision pass (after first full write)
- Fixed: the lantern stayed drawn (frozen) behind the game-over panel and
  its break-burst particles froze mid-air, because game-over never updated
  particles and player.alive was never cleared. Now _gameOver() sets
  player.alive = false and the game-over branch keeps updating particles.
- Fixed: the combo timer bar in render.js used a hardcoded 2.5 s; it now
  reads SCORE.comboWindow from config.js.

## Validation (2026-12-02, build session)
- node --check: PASS for all 10 game/src/*.js files (checked as .mjs).
- grep for http://, https://, //cdn in game/: none found.
- Dossier: with 4 placeholder PNG screenshots in a /tmp copy,
  `MAKEFUN_OUTPUT_DIR=out node main.ts` ran twice, exit 0 both times, and
  `cmp out/dossier.json out2/dossier.json` reported identical
  (86,291 bytes after the revision pass). In the real entry dir the same
  run refuses only for the missing screenshots/ — the main session takes
  real browser screenshots next, as instructed.
- Kit CLI check (`node cli/makefun.mjs check --repo <entry> --worktree`):
  4 passed (competition_open, snapshot, license_osi, entrypoint),
  1 failed (transcripts_present — expected; the main session bundles
  transcripts at submit time), 5 checks deferred to submission
  (repo_public, repo_owner, repo_created_after_open, commit_in_repo,
  duplicate_snapshot — the GitHub repo is not created yet).
  NOTE: the CLI reports this kit copy is level 85 while make.fun is at
  level 91 and suggests re-downloading the kit.
- Node v24.22.1 used locally (kit asks for 22.18+; newer major counts).
- Headless smoke test (DOM/canvas stub in Node): main.js boots and runs
  240 frames cleanly with no query params and with ?shot=title, ?shot=play
  and ?shot=gameover. Targeted mechanic tests: a beam destroys a meteor
  (+10); a close-range kill scores a RISK BREAK (+20) and its dropped
  spark is magnet-caught (+25); a tracking player over 30 s scores 1745
  with 36 kills, 3 lives kept, best combo 32 — the game is playable and
  the scoring/combo paths all work.

## File sizes (bytes)
- game/index.html 1238
- game/src/audio.js 4782
- game/src/config.js 2777
- game/src/input.js 3755
- game/src/main.js 2213
- game/src/meteors.js 4615
- game/src/particles.js 3262
- game/src/player.js 5252
- game/src/render.js 10005
- game/src/sparks.js 3074
- game/src/world.js 11576
- main.ts 9863 (kit starter + 1 authored edit)
- serve.ts 2612 (kit starter)
- vendor/makefun-game.ts 56282 (kit, unmodified)
- LICENSE 1095 (MIT, kit starter)

## Still open (for the main session)
- screenshots/ — not created here by design; take 4 real browser shots
  (1280x960, <=256 KiB each): cover = best play frame, title, intense
  play, game over. Use ?shot=title / ?shot=play / ?shot=gameover.
- Create the GitHub repo under langchao5, bundle transcripts, submit.
