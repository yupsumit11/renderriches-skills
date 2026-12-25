---
name: doc3d
description: Make a 3D documentary film about a true story, in the dark "scale-model" look (grey model sets floating in black, glowing faceless figures, one red accent, label boxes, typed dates, slow continuous camera), built in code with three.js and rendered in the browser. No Blender, no graphics card, no paid services. Use when someone asks for a 3D documentary, a Netflix-style or Fern-style history / true-crime scene, or a documentary explainer.
---

# doc3d: true-story 3D documentaries in code

You build the film in four stages and show the user the result of each before going on:
**fact sheet → narration and voice → storyboard stills → render.**

## 1 · Fact sheet first (write no narration before this is approved)

A documentary lives or dies on its facts. Before any script:

1. List every fact the film will state: each date, name, number, place and claim.
2. For each fact, find **two independent sources** and quote the line that supports it.
   - Two articles that copy the same source count as one.
   - Prefer: encyclopedias, museums, major newspapers and magazines, and books by historians.
3. Give each fact a status:
   - **OK**: two sources agree.
   - **ONE SOURCE**: cut it, or say whose claim it is ("in his own account…").
   - **CONFLICT**: the sources disagree. **Never pick one quietly.** The film says "accounts differ" and shows both versions on screen.
4. Copy numbers, dates and names exactly as the sources give them. If spellings vary, pick one and note the variant.
5. If the sources disagree about a number, use the safe wording ("the next day", not "26 hours" against "28 hours").
6. Save `facts.md` as a table: `# | fact as the film says it | source A quote | source B quote | status`. Show it to the user and wait for an OK.

## 2 · Narration and voice

- About 150–190 words for 80 seconds.
- Present tense, short sentences, one fact per sentence.
- Open on the place and the date. End on why it mattered.
- Every sentence maps to a row of `facts.md`. Every sentence is one shot.
- Voice: `python tools/tts.py`, then `python tools/assemble_vo.py` (see Files for the env options).
  - This uses free edge-tts and saves the time of every word to `vo/story.json` (and `vo/story.js` for the page).
  - The default narrator is `en-US-ChristopherNeural` at rate −4% and pitch −3Hz.
  - Swap in any recorded file (for example ElevenLabs) and keep the word times.
- **Time everything to words:** labels pop, dates type and the camera arrives on the word that names the thing. Never use typed-in seconds.

## 3 · The look (use `kit.js`, don't re-invent it)

1. **World:** every set is a grey scale model (`clay()`, colour `#d6d5d0`, roughness 0.92) floating in black (`#050506`) with exponential fog. There are no textures except paintings, documents and maps.
2. **People:** glowing faceless figures (`figure(color)`).
   - The main person is blue (`LOOK.blue`).
   - Officials and police are a deeper blue.
   - Crowds are pale grey-white.
   - Never draw faces or real likenesses.
3. **One red thing per shot:** the object or place the sentence is about (`LOOK.red`, emissive, with a red point light). Nothing else is red.
4. **Light:**
   - one key light from above, with shadows;
   - a weak cool fill;
   - light shafts (`shaft()`) and dust in the beam (`dust()`).
5. **Labels:** a red box for objects and a blue box for people (`label()`). Each pops with a small overshoot on the word that names it, with a thin line to the thing.
6. **Dates and places:** typed top-left in a monospace typewriter (`typed()`), with a blinking block cursor.
7. **Post:** bloom, vignette and film grain (`composite()`). Keep the frame dark: the brightest things are the red object and the figures.
8. **Maps:** a grey relief of real coastlines (lat/lon points, never blobs), with a red route that draws itself on.

## 4 · Shots

- **One continuous camera move per scene.** Start wide or high and end close, or the reverse. Never cut inside a room.
- Each move lasts 4–8 s on a sine ease. Nothing holds still for more than about 1.2 s: when the camera "holds", it keeps drifting slowly.
- Between places, either fade through black (0.4 s) or match-cut on the red object.
- One action per shot, told by a verb: lifts, walks, strips, searches, arrests.
- Before the full render, show a storyboard sheet: `node tools/render3d.mjs still page.html review t1 t2 …` writes `review/sheet.jpg`. Fix what the user flags, then render.

## 5 · Render

- `node tools/render3d.mjs video page.html out/film.mp4 30` renders frame by frame in headless Chrome. It is deterministic: everything is a function of t.
- On a laptop with built-in graphics it runs at about 60 ms per frame, so an 80 s film takes a few minutes.
- **Sound** (`tools/mix.py` builds it from the page's `window.CUES`):
  - narration at −17 LUFS;
  - a low drone or room tone under it;
  - one soft hit on each label;
  - a typewriter tick on typed dates;
  - final mix at −14 LUFS.

## Setup (once)

```
cd tools
npm install --ignore-scripts      # three, puppeteer-core, Inter font
pip install edge-tts numpy        # free voice with word times
```

You also need Chrome or Edge, and ffmpeg on the PATH. The tools find the browser on Windows, macOS and Linux; set `CHROME=<path>` to pick another, or `CPU=1` to render without the graphics chip (slower).

## Files

- `kit.js`: the look. It contains `setup`, `clay`, `box`, `figure`, `shaft`, `dust`, `label`, `typed`, `card`, `black`, `camPath`, `composite`, `screenPos` and `expose`.
- `page.html`: loads a scene module (`page.html?scene=name` loads `name.js`). Its import map points to three.js in `tools/node_modules`.
- `example-gallery.js`: a complete 8.5 s scene (a gallery, a walk, a reach, labels and a typed date).
- `examples/mona-lisa/`: the full worked example, a 94 s film with 11 scenes.
  - `facts.md`: the fact sheet with two sources per fact, the one conflict and the cut facts.
  - `vo/lines.json`: the narration script and voice settings. `vo/film.mp3` and `vo/film.js` are the recorded voice and its word times.
  - `film.js` and `film.html`: every scene, timed to the words.
  - Render it: `node tools/render3d.mjs video examples/mona-lisa/film.html out/film.mp4 30`.
  - Its sound: `python tools/mix.py examples/mona-lisa/film.html examples/mona-lisa/vo/film.mp3 out/film-mix.wav`.
- `tools/render3d.mjs`: the still and video renderer.
- `tools/tts.py` and `tools/assemble_vo.py`: the free voice with word times.
  - Env `LINES` (script file), `VO` (voice folder), `NAME` (output name) and `VAR` (window variable, default `STORY`).
  - Example: `LINES=examples/mona-lisa/vo/lines.json VO=examples/mona-lisa/vo python tools/tts.py`, then the same with `NAME=film VAR=FILM python tools/assemble_vo.py`.
- `tools/mix.py` and `tools/sfx.py`: the soundtrack. The page lists its sounds in `window.CUES` (`[type, time, gain, {opts}]`: drone, tick, pop, hit, whoosh, ding, thud, riser, rumble, wind, clunk, pebbles). `mix.py` puts them under the narration and makes the −14 LUFS mix.
- `tools/probe.mjs`: reads a value from the page at time t (for checks).

To join picture and sound: `ffmpeg -i out/film.mp4 -i out/film-mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out/final.mp4`.

A scene module must call `expose(K, DURATION, renderAt)`, where `renderAt(t)` draws the frame at time t.

## Credits

Made by RenderRiches (youtube.com/@RenderRiches). The code is MIT licensed, also for videos you monetise. three.js is MIT-licensed, Inter is under the SIL Open Font License, edge-tts is LGPL-3.0 and MIT (installed by pip, not included here).
