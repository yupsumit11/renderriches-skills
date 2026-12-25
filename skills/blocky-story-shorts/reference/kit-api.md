# Kit API (scaffold/kit)

Units: 1 unit ≈ 0.27 m. A kid at scale 0.62 is about 3.4 tall. An adult at 0.7 is about 3.85. A door is 4.4.
Island coordinates: x runs along the street, from −54 (west rim) to +54. The street is |z| < 6, and the pavements are at z ±7.2.
- The south row of houses faces the street at z = 9.
- The north row faces it at z = −9.
- The tower stands at (32, 0, −15.5).

## core.js
- `makeStage({exposure, bloom:[strength,radius,threshold], fov})` → `{scene, camera, composer, out, gpu}`
- `setCam(camera, pos, look, fov, roll)`
- `composite(stage, t, {grain, vig, caption, fade, label})` draws the 1080×1920 frame with captions.
- `captionAt(lines, t)` gives the word-by-word captions from `STORY.lines`. The second voice's words are drawn in yellow.
- Easing:
  - `lin(a,b,t)` is a 0..1 ramp.
  - `ss(a,b,t)` is a smoothstep.
  - `sine(k)` eases in and out, for camera moves.
  - Also `easeIn`, `easeOut`, `lerp` and `clamp`.
- `drift(t, amp, seed)`: handheld camera noise.
- `noise1`, `hash`, `rng`, `V3`, `canvasTex`, `tex.*` (stone, roof, brick… textures).

## rig.js: blocky characters
`makeRig({skin, shirt, pants, shoes, hair, hairStyle:'messy'|'short'|'bun'|'none', hat:'none'|'cap'|'flatcap'|'baker'|'hood', hatColor, hoodie, coat, apron, buttons, collar, cuff, moustache, scale, headScale})`

`rig.set(pose)` resets every joint each call, so give the full pose every frame:

| Field | Controls |
|---|---|
| `x y z` | position (in its parent's space) |
| `ry rx rz` | facing / pitch / roll (order YXZ). ry = 0 faces +z. ry = π/2 faces +x. |
| `lean twist tilt` | torso |
| `hx hy hz` | head: nod (− looks up) / turn / tilt |
| `aLx aLz eL` | left shoulder forward/back (−π is straight up), out to the side, elbow bend |
| `aRx aRz eR` | the same for the right arm |
| `lL kL lR kR` | hips and knees. Seated is `lL: −1.5, kL: 1.5`. |
| `bob` | hip bounce |

- `gait(phase, amount, run)` returns limb fields for walking or running. Spread it into `set`.
- `rig.setFace({eyes:'open'|'closed'|'happy'|'wide'|'squint', lx, ly, brow:'flat'|'up'|'worry'|'angry', mouth:'smile'|'grin'|'o'|'open'|'flat'|'frown'|'wobble'|'teeth', blush, tear, glasses})`
- Handles: `rig.root`, `rig.torso`, `rig.head`, `rig.arms[0|1].hand` (0 = left), `rig.spec`.

## props.js
- `makeDog({scale})`
  - `dog.set({x,y,z,ry,rx,run,amt,tail,t,tailDown,ears,tuck,sit,tongue,hx,hy,hz})`
  - `dog.setFace({eyes:'open'|'happy'|'closed'|'wide', sad})`
- `makeBike()`: `.userData.wheels`
- `makeFeather()`, `makeMug()`, `makeLantern()`
- `makeWallClock(r)`: `.userData.set(min, sec)`
- `makeWindowFrame({w,h,curtain})`: `.userData.wave(t, amt)`
- `makeStreetCrack(x0, x1, seed)`: `.userData.reveal(0..1)`
- `makeBench(w, seat)`, `makeBlanket(w,h)`, `makeLoaves(n, spacing)`
- `softSprite(key, color, opacity)`: steam, dust, puffs

## town.js: `buildTown(scene)` → `town`

`town.update(t, s, camera)` takes these world-state fields in `s`:

| Field | What it does |
|---|---|
| `lift` | island height |
| `shake` | 0..1 |
| `tilt` | tilts the island |
| `crack` | 0..1 crack in the ground |
| `dust` | seconds since the rim dust started (−1 = off) |
| `rocks` | seconds since rocks began falling (−1 = off) |
| `liftAt(t)` | the lift function, so rocks start at the right height |
| `clockMin` | minutes past 11 on the tower |
| `bell` | 0..2 swing |
| `day` | 0 night … 1 morning |
| `outside` | ground around the island on or off |
| `hideTown` | hides the whole town |
| `hideIsland` | hides the island only |
| `clouds`, `cloudY`, `cloudX` | the cloud sea |
| `hemi`, `moon`, `fill` | light levels |
| `wisps`, `wispY`, `wispSpeed` | low cloud wisps over the street |

Handles:
- `town.island` is the parent for everything that rides the island.
- `town.houses[]`: `.userData.door` is the hinge (rotation.y opens it inward) and `.userData.windows`.
- `town.kidHouse`, `town.hobbHouse`, `town.bakery`: `.userData.upper.win` and `.userData.openShutters(k)`.
- `town.tower`: `.userData.bell`.
- `town.bay`: the bay window you can see into.
- `town.porch`, `town.hobbBench` (seat centre), `town.lantern`, `town.hobbYard`.
- `town.lamps`.
- `town.kidPt(lx,ly,lz)` and the matching helpers convert house-local points to island points.

## home.js: `buildHome(scene, origin = (0,−900,0))` → `home`
- `home.living` is the living room, 18×13, height 6.5. It has a sofa at (−4,0,−4.6), a wall clock and a door to the kid's room at x = 9.
- `home.pip` is the kid's bedroom, at x + 40, 13×11. It has a bed at (3.2,0,−3.6), a window in the left wall and a door in the front wall.
- `home.update(t, s)` takes: `homeDay`, `pipWindowOpen`, `curtainWave`, `wallMin`, `wallSec`, `pipDoorOpen`, `pipInDoorOpen`, `moonSpot`, `pipFill`.
- Set `s.hideTown = true` while the camera is at home, and show `home.group`.
