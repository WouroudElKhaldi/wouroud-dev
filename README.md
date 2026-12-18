# wouroud-dev

The content studio behind **@its.wouroud.dev** (Instagram, TikTok) and Wouroud El Khaldi on LinkedIn. Ideas, scripts, video editing, animated reels and carousels, made with Claude Code and Remotion.

## Screenshots

Sample posts and ideas.

<p align="center">
  <img src="docs/screenshots/ready-laptop.webp" width="74%" alt="Ready to post on a laptop" />
  <img src="docs/screenshots/ready-phone.webp" width="22%" alt="Ready to post on a phone" />
</p>

<p align="center">
  <img src="docs/screenshots/schedule-laptop.webp" width="74%" alt="The schedule on a laptop" />
  <img src="docs/screenshots/schedule-phone.webp" width="22%" alt="The schedule on a phone" />
</p>

## Open it
Double-click `OPEN-STUDIO.cmd`: one plain page with the schedule, posts ready to copy, LinkedIn posts to fill in, your videos, ideas, numbers and scripts. It runs only on this computer (http://localhost:4848), edits the same files as Claude, and never posts anything.

## What to say to Claude
| You want | Say |
|---|---|
| Ideas | "What's new this week?" or "give me 10 ideas about CSS" |
| A video edited | Put it in `footage/inbox/`, then "edit my new video, it's about X" |
| A video on a trending sound | Put it in `footage/inbox/`, then "edit this for a sound, the text is ..." |
| A reel without filming | "Make a faceless reel about X" |
| A LinkedIn post | "Interview me for a LinkedIn post" (5 quick questions, then it writes) |
| A carousel | "Make a carousel about X" |
| Posts from a lesson you studied | "Plan my lessons" (see `ideas/from-lessons.md`) |
| To learn from your numbers | "Here are my numbers" + screenshots |

## Folders
Scripts, ideas, drafts, finished pieces and personal notes are **not in Git**. On a new computer, `npm run setup` (or opening the studio) creates them from `templates/`.

| Folder | What's inside |
|---|---|
| `ideas/` | `schedule.md` (what posts when), `backlog.md`, `plan.md` (direction and weekly rhythm), `my-projects.md` (stories in your own code) |
| `my-style/` | Your voice, preferences, true facts about you, the LinkedIn playbook |
| [identity/](identity/) | Colours, fonts and layout rules |
| `research/` | ADHD facts with sources, weekly trends, `numbers.csv` (your results) |
| `footage/` | `inbox/` = your raw videos, `broll/` = extra clips. Never uploaded or committed |
| `scripts/` | One script per piece |
| `drafts/` | Work in progress: JSON you can edit + renders `v1`, `v2`… |
| `output/` | `to-post/` (finished, waiting for you), `posted/` |
| `templates/` | Empty starter files |
| `app/` | The studio page |
| `src/`, `tools/`, `tests/` | The video code, the tools, the tests |

## Commands
```
npm run trends                                        # what developers talk about this week
npm run edit -- footage/inbox/clip.mp4 --name my-clip # raw video → first cut
npm run render -- my-clip                             # make the video, slides or cover
npm run sfx -- whoosh --listen                        # find a free sound effect
npm run dev                                           # preview in the browser
npm test
npm run lint
```

## How a video gets edited
1. `tools/edit.mjs` makes a clean vertical copy (fixes phone HDR colours, removes hiss, evens the volume), cuts the silences and writes down every word. All on this computer, nothing is uploaded.
2. Claude reads the transcript, removes repeated takes, and adds the title, key words, code and screenshots in `drafts/<name>/edit.json`.
3. `tools/render.mjs` makes the final 1080x1920 video at the loudness the apps expect.

Times in `edit.json` are seconds of the **original recording**, so changing a cut never moves the captions.

## The team
Four helpers in `.claude/agents/`, used only when needed: **scout** (trends and ideas), **writer**, **editor** (video), **checker** (one honest check before you post). They run on Claude, inside Claude Code. DeepSeek isn't used.

## Setup on a new computer (Windows)
1. Node 24+, then `npm install` and `npm run setup`.
2. `winget install --id Gyan.FFmpeg -e --scope user`
3. Speech-to-text: download whisper.cpp for Windows (github.com/ggml-org/whisper.cpp/releases) into `tools/whisper/bin/`, so that `tools/whisper/bin/Release/whisper-cli.exe` exists, and the model `ggml-large-v3-turbo-q5_0.bin` (huggingface.co/ggerganov/whisper.cpp) into `tools/whisper/models/`.
