[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/dengjunqian2/neon-rush/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/dengjunqian2/neon-rush/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Neon Rush

A top-down neon arcade circuit racer. You drive a cyan race car against
three AI rivals around a closed night circuit — one hairpin, one S-curve,
one long straight with two boost pads in sequence. Three laps, first
across the line wins. Stay on the road, hit the boost pads, finish 3
laps first.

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
- ENTER starts; the 3-2-1-GO countdown holds every car still, so a false
  start is impossible

## Files

- `game/index.html` — the page, a 1280×800 canvas, one module script
- `game/src/config.js` — all tuning numbers in one place
- `game/src/random.js` — a seeded random generator
- `game/src/input.js` — keyboard and mouse state
- `game/src/audio.js` — the synthesised sound bank
- `game/src/track.js` — the circuit, gates, boost pads, oil slicks
- `game/src/cars.js` — car physics, AI drivers, spin-outs
- `game/src/main.js` — the game object: states, laps, positions, timers
- `game/src/render.js` — all drawing: track, cars, HUD, minimap, screens
- `game/src/shots.js` — the four staged screenshot scenes
- `main.ts` — the hand-in program (Node 22, standard library only)
- `serve.ts` — a tiny static server for play-testing on port 8081

Built for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000).
