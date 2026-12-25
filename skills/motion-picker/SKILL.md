---
name: motion-picker
description: Picks the right open-source animation repo for a video job, installs it safely, and runs a Twin Test (prompt only vs with the repo) before you commit to it. Covers Remotion, Video ShotCraft, Manim, HyperFrames, librosa, pixelfx and Lemo Opuscar. Use when the user asks Claude to make an animation, motion graphic, promo, intro, chart video, maths explainer, beat-synced edit, pixel-art effect or styled short film, or asks which GitHub repo or skill to install for video.
---

# Motion Picker

A repo is worth installing when it brings **taste Claude doesn't have**: a style, a shot, a rule.
It is not worth installing for a job Claude can already code. This skill finds out which case you are in
before you spend an evening on it.

The seven repos and what we found when we tested them are in `repos.md`. Read it before routing.

## 1 · Read the job

Write down, in one line each (ask only what you can't infer):

- What it is for (YouTube intro, product promo, chart, lesson, Short, game effect, film)
- Length and format (16:9, 9:16, 1:1), and fps
- Is there music or a voice it must follow?
- Any style words the user gave ("paper cutout", "pixel art", "newspaper chart")

## 2 · Route it

| The job | Start with | Why |
|---|---|---|
| Product promo, app launch, UI showcase | **Video ShotCraft** (built on Remotion) | Pick a shot by name from 124 recipe cards instead of describing one |
| A video you'll edit, reuse or re-render with new data | **Remotion** | A real project with props, fonts, sound and one render command |
| Data chart, ranking, news-style explainer | **HyperFrames** | Ready blocks (e.g. `bar-chart-race`) plus a checker that catches empty frames and faint text |
| A short film with a look (papercut, ink, film noir…) | **Lemo Opuscar** | 99 film styles, each a set of rules; it writes a TREATMENT.md before any code |
| Pixel-art effect, game FX, looping pixel scene | **pixelfx** | 244 effects as code plus a skill and a checker for its own effects |
| Maths proof or geometry | **Manim**, only for a series or typeset equations | One short clip: plain Claude did just as well in our test |
| Cuts on the beat | **librosa** for real songs (vocals, tempo changes, weak drums) | On a clean drum track, plain Claude's own detector tied it |
| None of these fits | **No repo** | Plain Claude. Don't install something for the sake of it |

If two rows fit, pick the one whose output you can name in a sentence ("a named shot", "a papercut film").

## 3 · Install it safely

1. Clone into a lab folder, never into the user's project: `git clone --depth 1 <url> lab/<name>`
2. **Read before running.** Open README, SKILL.md and every install or postinstall script. Prefer
   `npm install --ignore-scripts`, then run only the scripts you have read.
3. Read the licence file and tell the user the one line that matters (see `repos.md`).
4. Turn telemetry off where the repo offers it (HyperFrames: `HYPERFRAMES_NO_TELEMETRY=1`).
5. If the install breaks, read the error, fix it, and say what you changed.

## 4 · Read the skill and the examples first

Before writing any code, read the repo's SKILL.md (or docs) and two of its examples. Then write its
house rules back to the user in five bullets. Most bad results come from skipping this step.

## 5 · Run the Twin Test (6 to 8 seconds, not the whole video)

Same prompt, two **fresh** runs, same size, length and fps:

- **A: prompt only.** A fresh agent with no access to the repo's files.
- **B: with the repo.** A fresh agent told to use the repo's skill and examples.

Render both, then put them side by side:

```bash
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v]scale=960:-2[a];[1:v]scale=960:-2[b];[a][b]hstack" -an twin-test.mp4
```

Judge B against A with one question: **does B do something A can't?** A style A didn't have,
a shot A didn't think of, or a rule A didn't follow (a treatment, a checker, a seamless loop).
"Same look, slightly cleaner" is a tie. Record the result in `TWIN-TEST.md` (template in this folder).

Run A and B as separate agents if you can. Several A runs from one agent tend to look alike,
so note it if you couldn't.

## 6 · Keep the winner

- **B wins:** carry on with the repo for the full video.
- **Tie:** drop the repo for this job. Say so plainly; it saves the user an install.
- **A wins:** drop the repo and keep the prompt-only version.

## Rules

- This skill links to the repos. It never copies their files, prompts or styles into the user's
  project beyond what the repo's own licence allows. Lemo Opuscar's style prompts are CC BY-NC:
  films made with them are the user's, but don't resell or bundle the prompts.
- Remotion is free for individuals and companies of up to 3 people; bigger companies need a paid
  licence. Say this before building a commercial project on it.
- Don't claim a repo "works" until a render from it has been opened and looked at.
