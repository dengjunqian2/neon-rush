[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/dengjunqian2/neon-rush/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/dengjunqian2/neon-rush/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Neon Rush

A top-down neon arcade circuit racer. You drive against three AI
rivals — eighteen circuits, five race modes, eighteen cars in four
classes, 36 medals, 36 feats, 24 parts, three cups and four weathers.
Three laps, first across the line wins. Stay on the road, hit the
boost pads, finish 3 laps first.

- 18 circuits, 46,191 px of road, 165 corners: Harbor Lights (night,
  Clear, 2,918 px, 13 corners), Velocity Oval (dusk, Clear, 2,278 px,
  6 corners), Neon Streets (sunset, Clear, 2,539 px, 11 corners),
  Summit Hairpins (rain, Light rain, 2,524 px, 9 corners), Coastline
  Sweep (neon, Clear, 2,573 px, 10 corners), Dune Ring (storm, Storm,
  2,393 px, 6 corners), Aurora Ridge (dawn, Fog, 2,439 px, 9 corners),
  Metro Loop (neon, Clear, 2,983 px, 9 corners), Thunder Bay (storm,
  Storm, 2,528 px, 6 corners), Canyon Run (sunset, Clear, 2,500 px,
  10 corners), Glacier Pass (aurora, Fog, 2,538 px, 6 corners),
  Ember Valley (dusk, Light rain, 2,568 px, 11 corners), Forest Rally
  (forest, Clear, 2,461 px, 9 corners), Ice Circuit (ice, Fog, 2,460
  px, 8 corners), Harbor Storm (storm, Storm, 2,792 px, 10 corners),
  Sunset Ridge (sunset, Clear, 2,491 px, 10 corners), Neon Harbor
  (neon, Light rain, 2,790 px, 13 corners) and Midnight Peak (night,
  Clear, 2,416 px, 9 corners). Each has its own layout, theme and
  weather; the title screen shows all eighteen at once and switches
  between them live.
- 5 modes: Grand Prix (3 laps, 4 cars), Championship (3 rounds in one
  of 3 cups, points 10-6-4-2), Time Trial (solo, 3 laps against the
  medal times), Elimination (last car out every 25 seconds) and Drift
  King (120 seconds, drift to score).
- 3 cups: Neon Cup (Harbor Lights, Neon Streets, Coastline Sweep),
  Storm Cup (Summit Hairpins, Dune Ring, Thunder Bay) and Apex Cup
  (Aurora Ridge, Canyon Run, Ember Valley). Winning a cup earns its
  cup medal on top of the championship medal.
- 18 cars in 4 classes, each with its own top speed, acceleration and
  grip — pick yours on the title screen, the AI takes three of the
  rest. STREET: BOLT, DART, PULSE, VOLT, SPARK. SPORT: VIPER, EMBER,
  SURGE, TEMPEST. SUPER: COMET, GHOST, NOVA, METEOR, PHANTOM. HYPER:
  FROST, ONYX, ZENITH (the fastest car in the game), APEX. A car's
  stats change how it drives.
- 24 parts: 8 ENGINE (+5 top speed each), 8 TYRE (+0.15 grip each),
  8 AERO (+8 acceleration each). You own one part per medal earned;
  every owned part is fitted, capped at +40 top speed, +1.2 grip and
  +60 acceleration, so a decorated driver is faster but the balance
  holds. See them on the garage screen (G).
- 36 medals: a champion medal per circuit, time-trial and drift
  medals, a championship, elimination and cup medals, and career
  medals for wins, podiums, best laps and races finished. Earned
  medals are stored and shown on the title, medal wall (B) and
  results screens.
- 36 feats: finish every circuit, the 600/700/800 speed clubs, drift
  milestones, lap records, career totals, and weather wins (win in
  the rain, win at night). Shown on the medal wall with the medals.
- 4 weathers: Clear, Light rain, Storm and Fog. Wet circuits have a
  dry line — full grip on the racing line, a fifth less grip off it —
  so the fast line in the rain is the centre of the road. Foggy
  circuits run under drifting fog banks.
- 12 checkpoint gates in order count your laps; a gate passed out of
  order does not count. A wrong-way indicator appears if you drive
  against the checkpoint order.
- Boost pads give a strong 1.2-second speed boost with speed lines and
  a rising whine. Oil slicks spin you out for half a second.
- SPACE while steering drifts: the car slides with smoke and a screech,
  builds a boost meter, and a clean drift exit pays a short speed burst.
- The AI races, not just follows: rubber-banding keeps the field within
  about 2 seconds, rivals drift the corners, aim for boost pads and make
  visible human-like mistakes (overshoot a corner, recover).
- Live HUD: lap, race position, timer, best lap, speed and boost meter,
  plus a minimap showing the whole circuit, the four cars and the next
  gate. Position-change toasts, a FINAL LAP banner and fanfare.

## Run it

```
node serve.ts
```

Then open http://localhost:8081. No build step, no network requests:
every picture is drawn in code and every sound is synthesised with the
Web Audio API.

## Play

- UP / W accelerate, DOWN / S brake and reverse
- LEFT / RIGHT (or A / D) steer
- SPACE + steer drifts
- P pause, M mute, R instant restart
- G garage, B medal wall (on the title screen)
- On the title screen: UP / DOWN choose track, mode, cup or car;
  LEFT / RIGHT change the value; ENTER starts; the 3-2-1-GO countdown
  holds every car still, so a false start is impossible
- `?track=0..17` and `?mode=race|champ|time|elim|drift` pick the
  circuit and mode from the URL (used by the staged screenshots)

## Files

- `game/index.html` — the page, a 1280×800 canvas, one module script
- `game/src/config.js` — all tuning numbers in one place
- `game/src/random.js` — a seeded random generator
- `game/src/input.js` — keyboard and mouse state
- `game/src/audio.js` — the synthesised sound bank
- `game/src/track.js` — the circuit, gates, boost pads, oil slicks,
  weather; data-driven, `loadTrack(def)` rebuilds everything from a
  definition
- `game/src/tracks.js` — the 18 circuit definitions and their themes
- `game/src/modes.js` — the 5 race modes and the 3 cups
- `game/src/garage.js` — the 18 cars in 4 classes and the 24 parts
- `game/src/medals.js` — the 36 medals, the 36 feats and the stored
  medal record
- `game/src/cars.js` — car physics, AI drivers, spin-outs, the dry line
- `game/src/main.js` — the game object: states, laps, positions, timers
- `game/src/render.js` — all drawing: track, cars, HUD, minimap, title,
  garage, medal wall, weather, screens
- `game/src/shots.js` — the four staged screenshot scenes
- `main.ts` — the hand-in program (Node 22, standard library only)
- `serve.ts` — a tiny static server for play-testing on port 8081

Built for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000).
