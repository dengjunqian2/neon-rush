# Verification record — Neon Rush v5

Content build on top of the v4 tree (copied with plain `cp -r` from
`racing-game-v4/` into `racing-game-v5/`; the v4 directory and the
GitHub repo were not touched; the copied `.git/` was deleted before
any work). New in v5: 18 circuits (6 new: Forest Rally, Ice Circuit,
Harbor Storm, Sunset Ridge, Neon Harbor, Midnight Peak, with 2 new
themes forest/ice), 18 cars in 4 classes (new VOLT, SPARK, TEMPEST,
METEOR, PHANTOM, APEX); 36 medals + 36 feats, 24 parts, 3 cups,
4 weathers, 5 modes all unchanged and working. Title screen shows
all 18 circuits in a 3x6 grid and selects track/mode/cup/car with
the arrow keys; G opens the garage, B opens the medal wall.
`?track=0..17` picks the circuit from the URL.

Geometry (devtools/trackcheck.mjs, 18/18 PASS, first run): every
circuit inside the 1280x800 view, length in the 2,200-3,000 px band,
zero self-intersections. Total road 46,191 px, 165 corners (v4 was
30,781 px / 106 corners; the 6 new tracks add 15,410 px / 59
corners): Forest Rally 2,461 px / 9 corners, Ice Circuit 2,460 px /
8, Harbor Storm 2,792 px / 10, Sunset Ridge 2,491 px / 10, Neon
Harbor 2,790 px / 13, Midnight Peak 2,416 px / 9.

Real bug fixed from v4: winning a race on a circuit with no
champion medal, or finishing one with no finisher feat, stored a
phantom key that inflated the medal/feat counters past the 36-item
wall. `grant()` in medals.js now only stores ids that exist in the
MEDALS/FEATS lists, so the counters always match the wall. The
garage screen row spacing was tightened (56 -> 44 px) so five cars
fit per class without overlapping the parts bench, and the title
track grid spacing was tightened (40 -> 32 px) so six rows fit
above the mode rows.

## Play-test (Playwright, real browser, 19/19)

- All 19 v4 checks pass unchanged on the default track (track 0 =
  v2 circuit verbatim), first run, no game or test fix needed: title,
  ENTER countdown, hold-still, acceleration, steering, drift with
  smoke, boost pad, oil spin, gates in order, results after 3 laps
  with 4 cars, position updates, minimap 4 dots, R restart, P
  pause/resume, no console/page errors, no failed or external
  requests.

## Soaks (live auto-play, no errors)

- 60 s: auto-driven player completes the full 3-lap race in 25.8 s,
  finishing 1st (DART 2nd, VOLT 3rd, PULSE 4th — the new cars race
  as rivals through the garage modulo logic).
- 180 s: auto-driven player completes the full 3-lap race in 28.2 s,
  finishing 4th (PULSE won — a new car winning shows the new cars
  race competitively).
- Laps run ~8.6-9.4 s; a race ~26-28 s.

## Screenshots (inspected by eye)

- 1-tracks.jpg (114,827 B): title screen, all 18 circuits in a 3x6
  grid, Forest Rally (Clear) highlighted gold, subtitle "18
  circuits · 5 modes · 18 cars · 36 medals · 36 feats · 24 parts ·
  3 cups · 4 weathers", MODE/CUP/CAR rows, Medals 0 / 36, Feats
  0 / 36.
- 2-medals.jpg (133,496 B): medal wall, 6x6 grid, 14 gold medals
  with ★ scattered across the grid, "Medals 14 / 36 · Feats 0 / 36",
  all 36 names fit whole.
- 3-garage.jpg (146,443 B): garage, 18 cars in 4 classes with stats
  and descriptions (STREET 5, SPORT 4, SUPER 5, HYPER 4), "PARTS —
  14 / 24 fitted" with 14 gold ✓ squares and 10 grey, "Fitted
  bonus: +40 top speed · +0.90 grip · +0 acceleration".
- 4-rain.jpg (91,036 B): Harbor Storm in the storm, rain streaks
  visible over the whole view, mid-race pack on the top straight,
  LAP 2/3, 2nd, boost pads ahead, boost meter 0.6, minimap showing
  the pack.
- All four under 256 KiB. No overlap defects: the 6th title-grid
  row clears the MODE row, and the 5th car of a class clears the
  parts bench.

## Dossier

- The hand-in program run twice writes byte-identical dossier output:
  sha256 68faa33a02906f04bb4dc021c506af15cbf54276d2bd4f4b744a962668043bf0,
  768,459 bytes, text 116,784 bytes (cap 163,840), 4 screenshots.
  Dossier text names all 18 circuits with lengths and corners, all
  5 modes, the 3 cups, 18 cars, 36 medals, 36 feats, 24 parts and
  the 4 weathers.
- File inventory: 29 files, 701,488 bytes total (v4 was 29 files);
  far below the kit caps (993 files / 50 MB).

## Not done by this build (per the task)

- No GitHub push, no submission, no signing, no bundle, no official
  check. The parent bundles this session with the v2 builder session
  13efc6bf-f7d8-4067-ac06-b82557b3a3b4, the v3 builder session
  6f8da121-8123-42b1-a071-6a78295b6a70 and the v4 builder session
  dcde1a29-caa1-491a-8d2c-6505c459ae46 and runs the check.

---

# Verification record — Neon Rush v4

Content build on top of the v3 tree (copied with plain `cp -r` from
`racing-game-v3/` into `racing-game-v4/`; the v3 directory and the
GitHub repo were not touched; the copied `.git/` was deleted before
any work, per the user's go-ahead "这个你自己看着来，不要问我，怎么做
排名高就怎么做"). New in v4: 12 circuits (6 new: Aurora Ridge, Metro
Loop, Thunder Bay, Canyon Run, Glacier Pass, Ember Valley, with 2 new
themes dawn/aurora and 4 weathers), 12 cars in 4 classes (new PULSE,
SURGE, NOVA, ZENITH), 36 medals + 36 feats (`game/src/medals.js`),
24 parts (`game/src/garage.js`: 8 ENGINE / 8 TYRE / 8 AERO, one owned
per medal earned, capped bonuses), 3 cups (`game/src/modes.js`: Neon,
Storm, Apex), 4 weathers with a dry line (`game/src/track.js`
`currentWeather`, `cars.js` wet grip). Title screen shows all 12
circuits in a grid and selects track/mode/cup/car with the arrow
keys; G opens the garage, B opens the medal wall. `?track=0..11`
picks the circuit from the URL.

Real bug fixed from v3: v3's rain never rendered — render.js checked
`currentTheme.weather === 'rain'`, a field that never existed (themes
have `rain: bool`, unused). v4 drives rain/fog from `currentWeather`
and the rain streaks are visible in the 4-rain.jpg shot.

## Play-test (Playwright, real browser, 19/19)

- All 19 v3 checks pass unchanged on the default track (track 0 =
  v2 circuit verbatim): title, ENTER countdown, hold-still,
  acceleration, steering, drift with smoke, boost pad, oil spin,
  gates in order, results after 3 laps with 4 cars, position updates,
  minimap 4 dots, R restart, P pause/resume, no console/page errors,
  no failed or external requests. No test or game fix needed this
  round — the v4 changes are additive (data tables + two new screens
  + weather rendering) and the core race loop is untouched.

## Soaks (live auto-play, no errors)

- 60 s: auto-driven player completes the full 3-lap race in 26.2 s,
  finishing 1st.
- 180 s: auto-driven player completes the full 3-lap race in 26.8 s,
  finishing 4th (DART won). The winner varies run to run: the field
  stays close, as the rubber-banding intends.
- Laps run ~8.7-9.1 s; a race ~26-27 s.

## Screenshots (inspected by eye)

- 1-tracks.jpg (106,771 B): title screen, all 12 circuits in a 3x4
  grid, Thunder Bay (Storm) highlighted gold, subtitle "12 circuits ·
  5 modes · 12 cars · 36 medals · 36 feats · 24 parts · 3 cups · 4
  weathers", MODE/CUP/CAR rows, Medals 0 / 36, Feats 0 / 36.
- 2-medals.jpg (133,509 B): medal wall, 6x6 grid, 14 gold medals
  with ★ scattered across the grid, "Medals 14 / 36 · Feats 0 / 36".
- 3-garage.jpg (121,016 B): garage, 12 cars in 4 classes with stats
  and descriptions, "PARTS — 14 / 24 fitted" with 14 gold ✓ squares
  and 10 grey, "Fitted bonus: +40 top speed · +0.90 grip · +0
  acceleration" (8 ENGINE capped at +40, 6 TYRE at +0.90, 0 AERO).
- 4-rain.jpg (91,133 B): Thunder Bay in the storm, rain streaks
  visible over the whole view, mid-race pack on the bottom straight,
  LAP 2/3, 2nd, boost pads ahead, boost meter 0.6, minimap showing
  the pack.
- All four under 256 KiB. Two fixes after the first capture: the
  race HUD and minimap bled through the garage/medal-wall overlays
  (faint LAP 1/3, 3rd, 0 km/h at the corners) — draw() now skips the
  HUD/minimap on those two screens; and two medal names truncated
  ("Summit Hairpins Champ…") — the wall name font is now 12px so all
  36 names fit whole.

## Dossier

- The hand-in program run twice writes byte-identical dossier output:
  sha256 adaf4eb13900a6a4e1c2ee46cce7ff0fa5fe421ec289a6c997c11bd10923ccf0,
  719,975 bytes, text 112,902 bytes (cap 163,840), 4 screenshots.
  Dossier text names all 12 circuits with lengths and corners, all 5
  modes, the 3 cups, 12 cars, 36 medals, 36 feats, 24 parts and the 4
  weathers.
- File inventory: 28 files (v3 was 28 files); far below the kit caps
  (993 files / 50 MB).

## Not done by this build (per the task)

- No GitHub push, no submission, no signing, no bundle, no official
  check. The parent bundles this session with the v2 builder session
  13efc6bf-f7d8-4067-ac06-b82557b3a3b4 and the v3 builder session
  6f8da121-8123-42b1-a071-6a78295b6a70 and runs the check.

---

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
