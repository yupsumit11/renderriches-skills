# The seven repos (checked 15 Dec 2026)

Star counts are from GitHub on 15 Dec 2026. Licences are summaries: read each repo's own licence file.

| Repo | Link | Stars | Licence | Our Twin Test | Watch out for |
|---|---|---|---|---|---|
| Remotion | https://github.com/remotion-dev/remotion · skills: https://github.com/remotion-dev/skills | 79.6K | Remotion License: free for individuals and companies of up to 3 people; bigger companies need a company licence | **Foundation.** Same look as prompt only, but a real editable project: fonts, a light leak, sound effects, one render command | The licence, for companies |
| Video ShotCraft | https://github.com/Vincentwei1021/video-shotcraft | 27.2K | Apache-2.0 | **Worth it.** It picked a named shot (`radial-ripple-phone-chips`): a different idea, not a better version of the same one. A second agent reviewed the cut because the skill says to | About half the skill text is Chinese and it expects Mac fonts; Claude handles both, it just takes longer |
| Manim | https://github.com/ManimCommunity/manim | 44.2K | MIT | **Tie.** Both runs made the same correct a² + b² = c² proof | Typeset equations need LaTeX, a separate large install. Use it for a maths series, not one clip |
| HyperFrames | https://github.com/heygen-com/hyperframes | 106K | Apache-2.0 | **Worth it.** A chart from its own block catalogue; its checker caught an empty first frame and faint text before we saw them | Telemetry is on by default: set `HYPERFRAMES_NO_TELEMETRY=1`. Needs Node 22.19+ |
| librosa | https://github.com/librosa/librosa | 10.1K | ISC | **Tie (clean drums).** Prompt only wrote its own detector: 117.1 BPM; librosa: 117 BPM. Every cut in both was within one frame of a real drum hit | Clean drums are the easy case. Use librosa for real songs |
| pixelfx | https://github.com/patch-gg/pixelfx | 12.9K | MIT | **Worth it.** Started from its campfire, made a seamless 6-second loop with three kinds of sparks; its checker flagged a slow effect and Claude fixed it | Needs a tiny local server to run (Claude can start one) |
| Lemo Opuscar | https://github.com/lemomo-ai/lemo-opuscar | 29.9K | Code MIT · docs and style prompts CC BY-NC 4.0, with permission to make your own films · demo films CC BY 4.0 | **Worth it.** Its papercut-red style made Claude write a treatment first: one continuous shot, the clock, the windows, the tear, the lift | Your films are yours, even on a monetised channel. Don't resell or bundle the style prompts: link to the repo |

## Install notes from our runs

- **Remotion:** `npx skills add remotion-dev/skills` adds the official agent skills.
- **HyperFrames:** `npm install hyperframes`, then its `check` command after every render. It downloads its own Chrome unless you point it at yours.
- **ShotCraft:** read `SKILL.md` and pick a shot card by name before writing anything.
- **pixelfx:** no dependencies to install. Effects are ES modules, so the browser needs a local server rather than `file://`. The repo's `tools/serve.mjs` listens on all network interfaces; a localhost-only server is safer (`python -m http.server 8000 --bind 127.0.0.1`). Its checker: `node tools/check.mjs <group>/<effect>`.
- **Lemo Opuscar:** `npm install --ignore-scripts`. Pick a style, read its STYLE.md, and write TREATMENT.md first. One style font may be missing from the clone: say which stand-in you used.
- **Manim:** `pip install manim`. Without LaTeX, write equations as plain `Text`, not `MathTex`.
- **librosa:** `pip install librosa`. `librosa.beat.beat_track` gives the tempo and the beat times.
