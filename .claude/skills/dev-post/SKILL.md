---
name: dev-post
description: Make any piece of content for @its.wouroud.dev or Wouroud's LinkedIn, from idea to the folder ready to post — reel script, faceless reel, carousel, LinkedIn post, caption, weekly plan, or an interview that turns a real story into a post. Use for "make a reel / carousel / post about X", "give me ideas", "what's new", "plan my week", "interview me", "write the caption", or when Wouroud pastes their numbers.
---

# From idea to ready to post

Read first: `my-style/voice.md`, `my-style/preferences.md`, `ideas/schedule.md`. LinkedIn: also `my-style/linkedin-playbook.md`. Pictures: also `identity/look.md`.

## 1. Idea
- From Wouroud, `ideas/backlog.md`, `ideas/my-projects.md`, or `npm run trends`. A trend is a lead: open the source before using it.
- Pick the kind (`ideas/plan.md`) and one sentence: "after this, the viewer knows / feels ___". No sentence, no piece.
- Don't repeat the kind or the opening of the last 2 pieces.

## 2. Script → `scripts/<name>.md` (copy `scripts/_template.md`)
- Write **3 openings**, keep one, say why.
- Code in a piece: open the real file, or run the snippet. Shorten it honestly.
- A personal story: **interview first**, one message with at most 5 short questions (What happened? What did you think in that moment? What went wrong? What changed? What would you tell someone in it now?). Keep their own words, even imperfect ones. No answers yet: leave `[YOU: ...]`.

## 3. Make it → `drafts/<name>/`, then `node tools/render.mjs <name>` (add a kind to render only that one)
| Piece | File | Notes |
|---|---|---|
| Filmed video | `edit.json` | `dev-edit` skill |
| Reel without filming | `faceless.json` | `{"scenes":[...]}`, types `line` (text, time, small), `code` (text, title, code, focus, bad), `vs` (text, left, right), `chat` (title, messages). Each needs `seconds`: reading time = words / 3 + 1. Optional `dark:false`, `sfx`. 15 to 30 s in total |
| Carousel | `carousel.json` | `{"handle","slides":[...]}`, types `cover`, `text`, `code` (file, code, focus, bad), `end`. 6 to 9 slides. Gives PNGs for Instagram and a PDF for LinkedIn |
| Cover | `cover.json` | `{"title","image","dark"}`, 2 to 6 words |
| LinkedIn text | `linkedin.md` | 600 to 1,000 characters, counted with code, not by eye |

`*word*` draws the selection frame: one per screen. Field names and types: `src/edit/Edit.tsx`, `src/faceless/Faceless.tsx`, `src/slides/*.tsx`.
**Look at every render** (the `-sheet.png`, each slide, the cover) before calling it done: text cut off, too small for a phone, empty screens, two frames on one screen.

## 4. Check
Use the `checker` agent once for anything with a claim, a personal story or a screenshot. Fix what it finds. One round, no jury.

## 5. Hand over → `output/to-post/<name>/`
Only the final files plus `post.md`:
- **Instagram and TikTok caption:** first line works alone and has the searchable words, then 1 to 3 short lines, one question or none, 3 to 5 hashtags.
- **Sound:** which feeling to look for, or "none, your voice".
- **LinkedIn:** the text, its picture ("a photo of you at your laptop", "the PDF"), and the first comment with the link.
- **Pinned comment**, if it adds something: a source or a useful detail.
- **Alt text** for pictures.

Update `ideas/schedule.md`. After Wouroud posts: move the folder to `output/posted/YYYY-MM-DD-<name>/` and add a row to `research/numbers.csv`.

## Weekly planning
Run `npm run trends`, ask the 7 questions of the playbook in one message, then propose 3 reels and 3 LinkedIn posts. Check that `ideas/plan.md`'s kinds are mixed.

## Numbers
Screenshots or pasted numbers → rows in `research/numbers.csv`. Calculate with code, use medians, always say how many pieces are behind a conclusion. Under 10 reels or 30 LinkedIn posts: describe, don't conclude.
