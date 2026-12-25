# Camera and staging checks (run on every storyboard)

The frame is 1080×1920. The vertical fov is the `fov` you pass. The horizontal fov is much narrower.

| fov | width visible at 5 | at 8 | at 12 |
|---|---|---|---|
| 34 | 1.7 | 2.8 | 4.1 |
| 40 | 2.0 | 3.3 | 4.9 |
| 46 | 2.4 | 3.8 | 5.7 |
| 54 | 2.9 | 4.6 | 6.9 |

A kid is about 3.4 tall and 1.3 wide.
- A full body plus some ground needs a vertical view of about 5. That is d ≈ 7 at fov 40.
- A face close-up needs d ≈ 2.6–3.5 at fov 34.

## Checklist per still
1. **Is the subject in frame and whole?** Is nobody cut by the left or right edge? To find a character's angle, take its lateral offset divided by its depth. Compare that with tan(fov/2)·0.5625.
2. **Is the camera in open air?** It must not be inside a wall, a roof, a tower, a hall box or a hedge. If a still is one flat colour, the camera is inside something.
3. **Is there a black bar or blob?** That is a lamp post, a door panel or a curtain right in front of the lens. Move the camera away from props: at least 2 units from lamps, 1 from door swings, 0.6 from walls.
4. **Can you read the face?** For emotional beats, the camera must be in front of the face (within ±60° of the face direction).
5. **Does the action read in one glance?** You need to see who does what to whom. A hand-grab needs both hands and at least one face.
6. **Does the next shot cut to a different angle or size?** Two similar framings in a row read as a jump cut.
7. **Light:** night interiors need a visible source (lamp, moon spot, hall light). A metal prop needs a small warm light.

## Movement
- Moves inside a shot use `sine(u)`, so they start and stop smoothly. Keep them small: 5–20 % of the distance.
- Use a handheld `drift` only for panic beats.
- Shake (`s.shake`) moves the island, not the camera. For a punch, add a short camera kick on impacts: noise times exp(−age·10).
