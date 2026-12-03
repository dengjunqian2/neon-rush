# Verification record — Neon Rush v3

Content build on top of the v2 tree (copied with plain `cp -r` from
`racing-game-rebuild/` into `racing-game-v3/`; the v2 directory and the
GitHub repo were not touched). New in v3: 6 circuits (`game/src/
tracks.js`: Harbor Lights, Velocity Oval, Neon Streets, Summit
Hairpins, Coastline Sweep, Dune Ring, each with its own theme and
weather), 5 modes (`game/src/modes.js`: Grand Prix, Championship,
Time Trial, Elimination, Drift King), 8 cars (`game/src/garage.js`,
each with topSpeed/accel/grip), 24 medals (`game/src/medals.js`,
stored in localStorage). `track.js` is now data-driven (`loadTrack`
rebuilds sampling/gates/pads/oils/start point; default track 0 is the
v2 circuit verbatim). Title screen selects track/mode/car with the
arrow keys; `?track=0..5` and `?mode=` pick them from the URL.

## Play-test (Playwright, real browser, 19/19)

- All 19 v2 checks pass on the default track (track 0 = v2 verbatim):
  title, ENTER countdown, hold-still, acceleration, steering, drift
  with smoke, boost pad, oil spin, gates in order, results after 3
  laps with 4 cars, position updates, minimap 4 dots, R restart, P
  pause/resume, no console/page errors, no failed or external requests.
- One test fix, not a game fix: the position check teleported the
  player back to s=100 after only ~0.7 s of racing, when the slowest
  AI (v3 garage cars accelerate differently) was still under 100 px,
  so the player read P2 instead of P3+. The position logic itself was
  verified correct by a probe (DART 107 > YOU 98 > VIPER 94 > COMET
  77). The check now waits for raceTime >= 1.2 s before the second
  teleport.
- One balance fix, found by the soaks: the fastest rival (COMET,
  560 px/s) with the fastest pace (0.94) targeted 526 px/s, faster
  than the default pick (BOLT 520), so the autopilot player finished
  4th in both soaks. Paces are now assigned by speed rank (fastest
  rival car gets the lowest pace), so the field's target speeds
  cluster at ~450-460 and the race stays close whichever car the
  player picks. After the fix the autopilot player finished 2nd in
  both soaks.

## Soaks (live auto-play, no errors)

- 60 s: auto-driven player completes the full 3-lap race in 27.5 s,
  finishing 2nd (COMET won).
- 180 s: auto-driven player completes the full 3-lap race in 27.0 s,
  finishing 2nd (COMET won).
- Laps run ~8.1-8.6 s; a race ~27 s. The staged screenshot times were
  corrected to match (v2 staged 0:41.2 best laps / 2:47.6 totals,
  which are impossible at ~9 s laps; v3 stages 0:08.5-0:08.9 best
  laps and 0:26.4 totals).

## Screenshots (inspected by eye)

- 1-cover.jpg (93,818 B): Summit Hairpins in the rain, mid-race pack
  on the bottom straight, LAP 2/3, 2nd, boost pads ahead, minimap
  showing the pack.
- 2-boost.jpg (91,424 B): Velocity Oval at dusk, player on a boost
  pad at a corner exit, flames, boost meter full gold, 1st, lap 2/3,
  252 km/h.
- 3-danger.jpg (88,603 B): Dune Ring in the storm, player spinning on
  an oil slick, SPIN! banner, AI overtaking, 3rd, lap 3/3.
- 4-finish.jpg (75,243 B): Neon Streets at sunset, results screen,
  player 1st, 0:26.4, "MEDAL EARNED: Neon Streets Champion", four
  cars in finishing order. All four under 256 KiB, HUD clear of the
  cars, each on a different circuit and theme.

## Dossier

- The hand-in program run twice writes byte-identical dossier output:
  sha256 76dd6547af43ccec708a7d1f0aaa7e9328e0ecf1f47a614bf4f60586bb5e5a3f,
  559,046 bytes, text 90,157 bytes (cap 163,840). Also verified from
  an empty working directory with MAKEFUN_OUTPUT_DIR set (same hash).
  Dossier text names all 6 circuits, all 5 modes, 8 cars and 24 medals.
- File inventory: 28 files, 524,024 bytes total (v2 was 24 files);
  far below the kit caps (993 files / 50 MB).

## Not done by this build (per the task)

- No GitHub push, no submission, no signing, no bundle, no official
  check. The parent bundles this session with the v2 builder session
  13efc6bf-f7d8-4067-ac06-b82557b3a3b4 and runs the check.

---

# Verification record — Neon Rush (v2)

Built fresh in a session that started after the competition opened
(best-racing-game-20261202-2000, opens 2026-12-03 04:00 Beijing), from
the prose-only spec, in `racing-game-rebuild/`. No file was copied from
any earlier build; only kit files copied verbatim: `vendor/makefun-game.ts`,
`LICENSE`. Builder session `13efc6bf-f7d8-4067-ac06-b82557b3a3b4`.

## Play-test (Playwright, real browser, 19/19)

- Title shows on load; ENTER starts; the countdown runs 3-2-1-GO and
  cars hold still before GO; UP accelerates and the car moves; steering
  turns the car; SPACE drifts with smoke; a boost pad raises speed
  (569+ px/s, boost counted); an oil slick spins the car; gates advance
  in order and the lap counts at the line; the position display updates
  as AI cars are passed; the minimap draws four dots; the results screen
  appears after 3 laps with the finishing order of all four cars; R
  restarts instantly with a clean state; P pauses and resumes.
- No console errors, page errors, failed or external requests.

Bugs found and fixed during the build: keyboard listeners had to move
from the canvas to `window`; `DRIFT.driftGrip` was missing from config
(NaN slide froze the game); the track's return leg ran parallel to the
bottom straight so the nearest-point snapped between legs and corrupted
gate counting (fixed with a snap filter, a gate-crossing window, and
moving the start line 200 px along the straight so the grid sits on
flat road); progress is now accumulated per-frame deltas, so a car that
crossed the line is ahead of one that has not; wall bounces now cost
speed at most once per contact instead of pinning a car to ~26 px/s.

## Soaks (live auto-play, no errors)

- 60 s: auto-driven player completes the full 3-lap race in 26.7 s,
  finishing 3rd (NOVA won).
- 180 s: auto-driven player completes the full 3-lap race in 25.9 s,
  finishing 2nd (AMBER won). The winner varies run to run: the field
  stays close, as the rubber-banding intends.
- Balance note: laps run ~9 s and a race ~26 s at the spec's 520 px/s
  top speed on a single 1280×800 screen. The spec's "about 3 minutes"
  for a decent player would need a multi-screen track or far slower
  speeds, both against the spec, so the race is short and sharp
  instead. The staged screenshots carry the spec's staged times
  (1:24.3 / 2:47.6) as staged values.

## Screenshots (inspected by eye)

- 1-cover.jpg (99,803 B): mid-race pack on the main straight, LAP 2/3,
  2nd, boost pad ahead, minimap showing the pack. Checked at 320 px
  wide: track, pack, HUD and minimap all readable.
- 2-boost.jpg (103,945 B): player on a boost pad at a corner exit,
  flames, speed lines, boost meter full gold, 1st, lap 2/3.
- 3-danger.jpg (102,497 B): player spinning on an oil slick, SPIN!
  banner, AI overtaking, 3rd, lap 3/3, timer 2:31.0.
- 4-finish.jpg (69,599 B): results screen, player 1st, 2:47.6, best
  lap 0:40.8, 5 boosts, 9 drifts, 1 spin, four cars in order.

## Dossier

- The hand-in program run twice writes byte-identical dossier output:
  sha256 b73a6e23bd70843e9fbdd8c2832e59d0ce86189ff5f4437ae5857b724b93bf59,
  569,783 bytes. Also verified from an empty working directory with
  MAKEFUN_OUTPUT_DIR set (same hash): the program never writes to the
  working directory and resolves screenshots from its own folder.

## Official check

- Ran with the bundle below: 13 passed, 1 failed, 6 skipped, 5
  checked at submission. Full output in
  `~/workspace/goals/goal-2/hidden_files/racing-rebuild-check-v1.txt`.
- thinking_reproduces 95.7% (1838 of 1920 counted lines authored;
  entrypoint main.ts has 32 authored lines). thinking_in_window,
  competition_open, transcripts_present/recorded/wellformed,
  run_record, revised, own_work, turns: all pass.
- The single failure is thinking_priced: 0 usage rows attached,
  because a subagent's rows are written only once its run completes.
  The parent must re-run the SELECT for agent
  13efc6bf-f7d8-4067-ac06-b82557b3a3b4, rebuild the bundle with
  --muse-usage, and re-run the check.
- The 5 at-submission items (repo_public, repo_owner,
  repo_created_after_open, commit_in_repo, duplicate_snapshot) are
  expected: no GitHub repo exists yet.
- Note: the kit's CLI has been rebuilt since this copy was downloaded;
  re-download the kit before the final bundle/check.

## Bundle

- `~/workspace/goals/goal-2/hidden_files/racing-transcripts-v1.tar.gz`
  (243,362 bytes, sha256
  a8b8a92db72187f0e21f9865008c9bae1a9fadf19ee61075fa66831078a407cd): builder
  session only (75 turns, 324 lines), prompt = the prose spec,
  --no-discover --no-family, --mcp none, --redact the user's name.
  0 usage rows attached (see above).
