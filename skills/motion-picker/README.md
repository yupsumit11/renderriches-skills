# motion-picker: a free Claude skill that picks the right animation repo

There are dozens of GitHub repos that promise to make Claude better at animation. This skill tells Claude which one fits your job, installs it safely, and runs a **Twin Test** (the same prompt with and without the repo) before you commit to it.

## Install

**Claude Code**
1. Unzip `motion-picker.zip` so the folder sits at `~/.claude/skills/motion-picker/`. On Windows that is `%USERPROFILE%\.claude\skills\motion-picker\`.

**Claude app (claude.ai or desktop)**
1. Click **Plugins** in the sidebar, then **Add → Upload plugin**, and choose `motion-picker.zip`. If your sidebar still shows **Customize**, go to Customize → Skills → **+** → Create skill → Upload a skill.
2. If the skill is greyed out, turn on code execution in Settings → Capabilities.
3. The Twin Test installs and renders on your own computer, so use Claude Code (terminal, or the desktop app's Code tab) for that part.

## Use

Ask: "Use the motion-picker skill. Which repo should I use for a product promo?"

Claude will:
1. Ask what the video is for, and suggest a repo, or no repo at all.
2. Read the repo's scripts and licence before installing anything.
3. Run the Twin Test and show you both clips side by side.

## What's inside

| File | What it is |
|---|---|
| `SKILL.md` | The steps Claude follows |
| `repos.md` | The seven repos we tested on 15 Dec 2026, with licences and results |
| `TWIN-TEST.md` | The form for your own tests |

The seven repos are Remotion, Video ShotCraft, Manim, HyperFrames, librosa, pixelfx and Lemo Opuscar. This skill links to them and contains none of their files. Each one has its own licence.

## Licence

MIT (see `LICENSE`): free to use, change and share. It covers this skill only, not the repos it links to.

Made by RenderRiches · youtube.com/@RenderRiches
