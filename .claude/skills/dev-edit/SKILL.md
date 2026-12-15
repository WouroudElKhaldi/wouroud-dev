---
name: dev-edit
description: Edit a video Wouroud filmed into a finished reel for Instagram and TikTok — cut silences and bad takes, captions, title, punch-ins, code and screenshot cutaways, sound effects, or a silent video for a trending sound. Use whenever there is a new file in footage/inbox, or the user says edit this video, cut it, add captions, make it faster, or fix something in an edit.
---

# Edit a filmed video

## 1. First cut
`node tools/edit.mjs footage/inbox/<file> --name <short-name>`
- Arabic or mixed speech: `--lang ar`. Trending sound or no talking: `--sound`. Sideways video that should fill the screen: `--fit crop`.
- The original is never changed. `--force` starts over and loses your changes in edit.json.

## 2. Watch before deciding
You can't hear it, so use both: read `drafts/<name>/transcript.md`, and look at frames, for example
`ffmpeg -y -i public/footage/<name>.mp4 -vf "fps=1,scale=200:-1,tile=10x4" -frames:v 1 out/<name>.png`

## 3. Improve `drafts/<name>/edit.json`
All times are seconds of the recording. Work in this order:
1. **Bad takes:** when a sentence is said twice, keep the last complete one and set `"drop": true` on the others. Also drop "uh", false starts, "okay so", and anything before the first real sentence. Split a segment in two to cut inside it; cut points go between words.
2. **Start on the strongest line.** If it comes late, move that segment to the top. Moving breaks nothing as long as each moment is used once.
3. **Length:** 15 to 35 s. Say which idea was cut.
4. **Words:** fix spelling of names and tech terms (`Postgres`, `useEffect`), never change what was said. `"key": true` on the 1 word per sentence that matters.
5. **`hook`:** 2 to 6 words, `*one*` framed. It adds to the first spoken sentence, it doesn't repeat it.
6. **`cutaways`:** show the thing when it's named. `{from, to, code, title, focus}` or `{from, to, src, mode: "full" | "card"}` with files in `public/shots/` or `public/footage/`. At most half of the video: the face is why people follow.
7. **`texts`:** `{from, to, text, pos: "top" | "middle" | "bottom", style: "label" | "meme"}`. In a talking video never `bottom`: the captions are there.
8. **`sfx`:** `{at, file, volume}`, 1 to 3 in the whole video, from `node tools/sfx.mjs <word>`.
9. **`zoom`** on a segment: 1 to 1.2. Without it, every second cut is slightly closer.

## 4. Render and check
`node tools/render.mjs <name>` → open `vN-sheet.png`. Check: face not covered, captions readable, no word cut in half (compare the edges of the segments with the words), hook gone before the first cutaway. For a doubtful moment, take single frames with ffmpeg.
Say what you could not check: the sound of the cuts. Ask Wouroud to listen once with headphones.

## 5. Finish
Cover (`cover.json`, a good frame in `public/shots/` as `image`), then `dev-post` step 4 and 5.

## Filming tips to give when footage is the problem
Phone upright, window in front, lens at eye level, 4K or 1080p at 30. Phone closer = better sound. Say each sentence fully; after a mistake, pause and repeat the whole sentence: the pause makes the cut easy.
