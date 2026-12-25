# Blocky Story Shorts: a free Claude skill

Make "In this town…" one-rule story Shorts in a blocky 3D game look. It is all code, with no Roblox Studio, no Blender, no editor and no paid voice.

## Install

**Claude Code**
1. Unzip `blocky-story-shorts.zip` so the folder sits at `~/.claude/skills/blocky-story-shorts/`. On Windows that is `%USERPROFILE%\.claude\skills\blocky-story-shorts\`.
2. Start Claude Code in an empty folder.
3. Say: **"make me an In this town story"**.

**Claude app (claude.ai or desktop)**
1. Click **Plugins** in the sidebar, then **Add → Upload plugin**, and choose `blocky-story-shorts.zip`. If your sidebar still shows **Customize**, go to Customize → Skills → **+** → Create skill → Upload a skill.
2. If the skill is greyed out, turn on code execution in Settings → Capabilities.
3. Rendering needs your own computer, so use Claude Code (terminal, or the desktop app's Code tab) to make the film.

## You need (free)
- Node.js 18+ and Python 3.10+
- ffmpeg on your PATH
- Google Chrome or Microsoft Edge

Claude runs `npm install` and `pip install edge-tts numpy` for you during setup.

## What you approve
1. **The idea.** Claude checks YouTube first and tells you how crowded each idea is.
2. **The script.**
3. **The storyboard.** You get one still per shot. Say "shot 12, camera lower" to change one.

Claude does everything else: the voice, the captions, the cast, the render and the sound mix.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The workflow Claude follows |
| `scaffold/` | The project template: the 3D kit (`kit/`), render, voice and sound tools (`tools/`), and a starter story |
| `examples/town-lifts-at-midnight/` | The full 50-shot demo from the video |
| `reference/` | Kit API, camera checklist, idea-check method |

A 95-second story renders in about 5 minutes on a laptop GPU (Intel Iris Xe).

## Licence

MIT (see `LICENSE`): free to use, change and share, also for videos you monetise. Not affiliated with Roblox Corporation.

Made by RenderRiches · youtube.com/@RenderRiches
