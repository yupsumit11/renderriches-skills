# RenderRiches: free Claude skills for making videos

Four free skills that teach Claude to make videos with code. You don't need Blender, an editing app or a paid voice. Each one comes from a video on [RenderRiches](https://www.youtube.com/@RenderRiches).

| | |
|---|---|
| ![A blocky 3D kid and a dog on a street at night](images/blocky-story-shorts.jpg) | ![A scoreboard of seven animation repos: four are worth it](images/motion-picker.jpg) |
| **[blocky-story-shorts](skills/blocky-story-shorts)**<br>Vertical "In this town…" story Shorts in a blocky 3D game look.<br>**[Download blocky-story-shorts.zip](../../raw/main/downloads/blocky-story-shorts.zip)** | **[motion-picker](skills/motion-picker)**<br>Picks the right animation repo for your job, and tests it before you commit.<br>**[Download motion-picker.zip](../../raw/main/downloads/motion-picker.zip)** |
| ![An empty red picture frame on a grey museum wall, labelled GONE](images/doc3d.jpg) | ![A cartoon kid and his neighbours pulling the Moon on a rope](images/whatif-toon.jpg) |
| **[doc3d](skills/doc3d)**<br>True-story 3D documentaries, with two sources for every fact. The full Mona Lisa film is inside.<br>**[Download doc3d.zip](../../raw/main/downloads/doc3d.zip)** | **[whatif-toon](skills/whatif-toon)**<br>"What If" cartoons, with a check that your idea isn't already taken. The full Moon film is inside.<br>**[Download whatif-toon.zip](../../raw/main/downloads/whatif-toon.zip)** |

## Install

1. Click **Download** under the skill you want. You get one zip, such as `whatif-toon.zip`. Don't use GitHub's green **Code** button: that zip holds all four skills together and won't install as one.
2. Add it to Claude:
   - **Claude Code:** unzip it into `~/.claude/skills/`. On Windows that is `%USERPROFILE%\.claude\skills\`.
   - **Claude app:** click **Plugins** in the sidebar, then **Add → Upload plugin**, and choose the zip. If your sidebar still shows **Customize**, go to Customize → Skills → **+** → Create skill → Upload a skill.
3. Ask for it by name, for example: *"Use the whatif-toon skill. Give me What If ideas and check every one on YouTube."*

**To make a finished video, use Claude Code** (in a terminal, or the Code tab of the desktop app), because the films render on your own computer.

## What you need

All of this is free:

- Node.js 18 or newer, and Python 3.10 or newer
- FFmpeg on your PATH
- Google Chrome or Microsoft Edge

Claude does the rest of the setup for you. An ordinary laptop is enough: these films were rendered on one with built-in graphics.

`motion-picker` needs only Claude to give advice. To run its tests you need whatever the repo you're testing asks for.

## Before you install any skill

A skill can tell Claude to run programs on your computer, so look inside before you trust one, including these. Start with its `SKILL.md`: it's the file Claude follows.

## Licence

[MIT](LICENSE): free to use, change and share, also for videos you monetise. Two exceptions:

- **Example voice recordings** in `doc3d` and `whatif-toon` were made with Microsoft Edge voices. They're there so the examples run, so make your own voice track for your videos.
- **Coastlines** in `whatif-toon` come from world-atlas and Natural Earth. See its [THIRD-PARTY.md](skills/whatif-toon/THIRD-PARTY.md).

Please design your own characters. The skills show you how, and a channel needs its own face.

RenderRiches is not affiliated with Anthropic, Roblox Corporation, Microsoft or any of the projects named here.
