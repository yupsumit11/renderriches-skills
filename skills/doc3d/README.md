# doc3d: a free Claude skill for 3D documentaries

Make a true-story 3D documentary in the dark scale-model look with Claude. It's built in code (three.js) and rendered in your browser, so you don't need Blender, a graphics card or paid tools.

## Install

**Claude Code**
1. Unzip `doc3d.zip` so the folder sits at `~/.claude/skills/doc3d/`. On Windows that is `%USERPROFILE%\.claude\skills\doc3d\`.
2. Run the setup in `SKILL.md`, or ask Claude to do it.

**Claude app (claude.ai or desktop)**
1. Click **Plugins** in the sidebar, then **Add → Upload plugin**, and choose `doc3d.zip`. If your sidebar still shows **Customize**, go to Customize → Skills → **+** → Create skill → Upload a skill.
2. If the skill is greyed out, turn on code execution in Settings → Capabilities.
3. Rendering needs your own computer, so use Claude Code (terminal, or the desktop app's Code tab) to make the film.

## Use

Ask: "Use the doc3d skill to make a 3D documentary about <a true story>."

Claude follows four steps and shows you each result:
1. A fact sheet with two sources for every fact.
2. The narration and voice.
3. Storyboard stills.
4. The final render.

`examples/mona-lisa/` holds the complete 94-second film from the video (its fact sheet, narration, scenes and sound cues), so you can see how every step is done.

## Licence

MIT (see `LICENSE`): free to use, change and share, also for videos you monetise. The narration recording in `examples/` was made with a Microsoft Edge voice. It's there so the example runs and isn't covered by the MIT licence, so make your own voice track for your videos.

Made by RenderRiches · youtube.com/@RenderRiches
