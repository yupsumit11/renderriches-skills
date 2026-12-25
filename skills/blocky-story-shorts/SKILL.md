---
name: blocky-story-shorts
description: Makes a vertical 9:16 "In this town..." one-rule story Short in a blocky 3D game look, entirely in code and for free. It checks the idea against YouTube, writes the script, records a free neural voice with word timings, builds a blocky cast and town, storyboards every shot, renders on the GPU and mixes the sound. Use when the user asks for a Roblox-style story video, a "one rule" world Short, "make me an In this town story", or wants to change or re-render a story made with this skill.
---

# Blocky Story Shorts

You make a finished vertical story Short (about 60–120 s). The town, the characters, the camera, the captions and the sound are all code. The user approves three things: **the idea, the script and the storyboard**. You do everything else.

The whole pipeline runs on the user's computer. Nothing is paid: the voice is Microsoft Edge's free neural TTS, the render is three.js in headless Chrome, and the mix is numpy plus ffmpeg.

## 0 · Setup (once per project)

You need Node 18+, Python 3.10+, ffmpeg on PATH, and Chrome or Edge.

1. Copy `scaffold/` from this skill into a new project folder, for example `my-story/`.
2. Run `npm install` in `my-story/tools`.
3. Run `pip install edge-tts numpy`.
4. Smoke test, all from `my-story/`:

   ```
   python tools/tts.py && python tools/assemble_vo.py
   node tools/render3d.mjs still "story/page.html" review/smoke 1 4 7
   ```

   If `review/smoke/sheet.jpg` shows the clock tower, a kid walking a dog, and a face, setup is done.

If Chrome is somewhere unusual, set `CHROME=<path>`. Renders use the GPU when Chrome can. A CPU-only machine still works, about 5× slower (`CPU=1`).

## 1 · Idea, and how crowded it is

The format is flooded. The **rule** does not have to be new, but it must not already have a big video, and the **story** must be specific.

1. Ask the user what they like, in one line. If they have nothing, pick a theme yourself.
2. Write **5 ideas**. Each idea has:
   - a rule in five words or fewer ("The town lifts at midnight")
   - a one-line hook
   - the twist at the end
3. **Check each idea on YouTube** before showing it (see `reference/ideas.md`). Search the rule's key words with "shorts" and "story". Count the Shorts with the same rule, and note the biggest view count.
4. Show a table with these columns: idea, hook, copies found, biggest video, verdict.
   - Verdicts: **open** (no copy over 100K), **crowded** (copies, none over 1M), **taken** (a copy over 1M).
   - Recommend an open one.
5. The user picks.

## 2 · Script

The shape that works (SensBlox's one-rule format), 18–24 short sentences:

1. **The rule, stated flat** in the first line: "In this town, at midnight, the whole town lifts off the ground."
2. **Three vivid examples** of how people live with it. One of them sets up the ending: the thing that got lost.
3. **"Last Tuesday…"**: something goes wrong, with a clock or a countdown.
4. **The danger peaks**, in short sentences of 2–5 words, one per beat.
5. **A rescue** from someone set up earlier. Give them one line in a second voice.
6. **Aftermath plus a joke**, then **the payoff of the setup** in a final line of 2–3 words.

Rules:
- First person, past tense, a kid narrator.
- One idea per sentence, and every sentence must be picturable.
- No brand names and no real places.
- Original characters only.

Write `vo/lines.json`:
- one line per sentence or beat, ids `s01, s02…`
- voices: `narr` for the narrator, plus a second voice key for the rescuer
- `gaps`: a longer pause after any line where a payoff needs to land, for example `"s17": 0.6`

Show the script as a numbered list and wait for approval.

## 3 · Voice

Run these:

```
python tools/tts.py
python tools/assemble_vo.py
```

This writes one take per line, `vo/<id>.words.json` with **every word's start and end**, and `vo/story.wav|mp3|json|js`. Read the printed line times.

- To redo one line: `python tools/tts.py s07`, then assemble again.
- To change the speed or tone: change `rate` and `pitch` in `lines.json` (for example `"+8%"`, `"-6Hz"`), or set a per-voice `voice_opts`.
- If the user has an ElevenLabs file, cut it per line into `vo/<id>.mp3`, write the words json with any aligner, and assemble.
- **Every time in the film comes from these word times.** Shot cuts sit on a line's first word, and story beats on a word, using `word('s12', 'cracked')`. Never type seconds by hand. Then a re-voiced line re-times itself.

## 4 · Cast and sets

- Read `reference/kit-api.md`, then `examples/town-lifts-at-midnight/story.js`. The example is a full 50-shot film built from the same kit. Copy its patterns.
- Characters are `makeRig(spec)`. Give each one:
  - a colour story: one bright signature colour each
  - a scale: kid 0.62, small kid 0.44, adult 0.7
  - a hat or hair style
- Faces are decals that you switch per shot: eyes, brow, mouth, blush, tear, glasses.
- **Cast sheet:** render all characters side by side with three faces each (neutral, scared, happy) to `review/cast.jpg`. Show it once. Their look is locked after this.
- Sets in the kit:
  - `buildTown`: a floating-island town, street, houses with hinged doors, bakery, clock tower, porch, yard, sky, clouds, day/night
  - `buildHome`: a living room and a kid's bedroom
  - props: dog, bike, mug, feather, window frame, street crack, lantern, bench, blanket, loaves
- A new place is a new group far away from the others, like `buildHome` at y = −900. Hide the town while you are inside it.

## 5 · Storyboard (the user's main approval)

1. Write `story/story.js`, starting from the scaffold template.
2. Make **one shot per sentence**, and usually two or three on the action lines. Aim for a cut every 1.5–2.5 s.
3. Each shot is one `case` in the switch. It sets the world state, places the cast, places the camera and calls `sync`.
4. Render one still per shot at its midpoint, labelled:

   ```
   COLS=10 node tools/render3d.mjs still "story/page.html" review/sb1 <mid-times...>
   ```

5. **Look at the sheet yourself first.** Fix every shot that fails the checks in `reference/camera.md`:
   - a camera inside a wall
   - a character cut by the frame edge
   - a subject too small or too big
   - a black prop in front of the lens
   - a hidden face
6. Then show the sheet to the user. They answer in plain words, for example "shot 12, camera lower". Re-render only the shots that changed.

`tools/probe.mjs` prints world positions at any time, which helps when hands must meet or feet must touch the ground. For example:

```
node tools/probe.mjs story/page.html 55.6 "DBG.wp(DBG.pip.root)"
```

This needs `window.DBG = {...}` in `story.js`.

## 6 · Render, sound, final

1. Render the video:

   ```
   node tools/render3d.mjs video "story/page.html" out/story-silent.mp4 30
   ```

   This takes about 0.1–0.3 s a frame on a laptop GPU, so a 95 s film takes about 6–10 min. Run it in the background.
2. Write the cue sheet `vo/cues.json`. Put a sound on every visible event, at the time it happens on screen (the same expressions the shots use):
   - effect types: `bell, clunk, tick, thud, crack, boom, rumble, wind, whoosh, pebbles`
   - music sections by mood: wonder, quiet, tension, warm, light
3. Mix the sound:

   ```
   python tools/sfx.py vo/cues.json vo/story.wav out/story-mix.wav
   ```

   The music is ducked under the voice, and the whole mix ends at −14 LUFS.
4. Mux the picture and the sound:

   ```
   ffmpeg -i out/story-silent.mp4 -i out/story-mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out/story.mp4
   ```

5. **Watch it as video before calling it done.** Take one frame every 2 s to a contact sheet. Also check these:
   - cuts land on the words
   - no frame flashes black
   - the captions are readable
   - the sounds are in sync

## 7 · Upload pack

- **Title:** the rule plus one emoji, with no clickbait words, for example "The Town Lifts At Midnight 🌙".
- **Description:** two lines of story tease, then 3 hashtags.
- **Thumbnail frame:** the most dramatic still, for example the kid hanging off the edge.
- **Captions:** an SRT made from `vo/story.json` (one caption per line, or per 3–4 words).

## Rules that cost us rework

- **Portrait is narrow.** The visible width at distance d is `2·d·tan(fov/2)·0.5625`. At fov 40 and d 8 that is only 3.3 units. Two characters 3 units apart need d ≈ 9 or more. Most bad shots in the first storyboard were cameras too close.
- **Never park a camera next to a lamp post, a door panel or a wall edge.** At night it is a black bar across the frame. Keep street cameras at |z| < 5.5 (the pavement has lamps), and keep room cameras at least 0.6 from a wall.
- **Hands that hold:** pin one character's hand to the other's (`pinHand`) only when the pinned figure hangs freely. A standing figure pinned by the hand floats or sinks: place it by hand, then probe both hands.
- **Put people who must stay together under the same parent**, for example `town.island`. A shaking island moves its children but not the scene's.
- **Metal looks black at night** without an environment map. Give metal props metalness ≤ 0.5, plus a small warm light in the shot that shows them.
- **Curtains or frames in front of the lens** must leave the opening clear. Check that close shots through windows actually show the outside.
- **One story clock:** the island's lift, the tower's hands, the bell and the crack are functions of t. Several shots read the same function, so continuity across cuts is free.
