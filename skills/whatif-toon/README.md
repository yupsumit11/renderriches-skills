# whatif-toon: a free Claude skill for What If cartoons

Make an original "What If" cartoon with Claude. It checks that your idea isn't already all over YouTube, plans the story, makes the voice, and draws the film in code. It renders in your browser, so you don't need Blender, a graphics card or a paid voice.

## Install

**Claude Code**
1. Unzip `whatif-toon.zip` so the folder sits at `~/.claude/skills/whatif-toon/`. On Windows that is `%USERPROFILE%\.claude\skills\whatif-toon\`.
2. Run the setup in `SKILL.md`, or ask Claude to do it.

**Claude app (claude.ai or desktop)**
1. Click **Plugins** in the sidebar, then **Add → Upload plugin**, and choose `whatif-toon.zip`. If your sidebar still shows **Customize**, go to Customize → Skills → **+** → Create skill → Upload a skill.
2. If the skill is greyed out, turn on code execution in Settings → Capabilities.
3. Rendering needs your own computer, so use Claude Code (terminal, or the desktop app's Code tab) to make the film.

## Use

Ask: "Use the whatif-toon skill. Give me What If ideas and check every one on YouTube."

Claude shows you each step before the next one: ideas with verdicts, the beat sheet and the true fact, the voice, a storyboard, and the finished film.

`examples/held-the-moon/` is the complete "What If You Held the Moon?" film from the video.

**Please design your own hero.** The code is free to use, but a channel needs its own face. Changing Dozy's skin, clothes and hat takes a few lines in `world.js`.

## Licence

MIT (see `LICENSE`): free to use, change and share, also for videos you monetise. The voice recordings in `examples/` were made with Microsoft Edge voices. They're there so the example runs and aren't covered by the MIT licence, so make your own voice track for your videos. The coastlines in `land.json` come from world-atlas (see `THIRD-PARTY.md`).

Made by RenderRiches · youtube.com/@RenderRiches
