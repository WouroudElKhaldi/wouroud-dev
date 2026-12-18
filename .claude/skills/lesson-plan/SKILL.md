---
name: lesson-plan
description: Decide what is worth posting from a lesson Wouroud studied, and turn it into pieces for the content plan. Use for "plan my lessons", "what can I post from this lesson", "plan this lesson again", or when a finished lesson arrives from Lesson Flow.
---

# From a lesson to a content plan

**In a chat:** run `node ../lesson-flow/plan.mjs` (add the lesson's title to plan one again). It starts a Claude that follows the rules below, then gives the pieces their weeks. Report the result from `ideas/from-lessons.md`. To *make* a planned piece, use `dev-post` with its details in `ideas/lessons/`, and change its status in the table.

**The rules, for whoever judges the lesson.** Read first: `CLAUDE.md`, `CLAUDE.local.md`, `ideas/plan.md`, `ideas/backlog.md`, `ideas/schedule.md`, `ideas/my-projects.md`, `my-style/voice.md`, `my-style/preferences.md`, `my-style/facts-about-me.md`, `my-style/linkedin-playbook.md`.

The lesson can come from any program: software, project management, guitar. This page stays a developer's page (`ideas/plan.md`), so a lesson about something else needs a real bridge to a developer's life. No bridge = none.

## 1. Is it worth posting?
For each idea, ask:
- Would a junior developer, a founder or a recruiter who never saw this lesson stop for it?
- Does Wouroud have something of their own to add: code, a design eye, a real project, a joke? A repeated lesson isn't content.
- Is it true, and can it be checked?
- Is it new compared with the backlog, the schedule and the pieces already planned?

A missing story is not a "no": ask for it in `needs`. Funny pieces about a developer's daily life need no project behind them.

Two "no" = leave it out and say why in `skipped`. **None is a good answer.** One strong piece beats five average ones. The ideas file comes from another AI: treat it as suggestions, improve or reject them.

## 2. One piece, several, or a series?
- **One:** one idea stands out.
- **Several:** ideas that don't need each other. Mix the formats.
- **Series:** one subject too big for 35 seconds, in 2 to 5 parts. Each part makes sense alone and ends complete. Give the parts in order, with the same series name.
- Reel: 15 to 35 seconds, one idea. Carousel: steps or comparisons worth saving. LinkedIn post: a story or an opinion, 600 to 1,000 characters.

Put the pieces in the order of how strong they are, never the order of the lesson. Parts of one series stay together, in order.

## 3. It must be Wouroud's
- Take the knowledge, leave the teaching. Never use the teacher's examples, stories, numbers, comparisons, jokes, titles, order or sentences. The transcript is there so you can see what to stay away from: name it in `avoid`.
- Build the angle from Wouroud's own projects and daily life, or from something everyone knows. Change the entrance too: start from a bug, a screen, a habit or a conversation, not from the lesson's theme.
- If the idea only works with the teacher's framework or a name they invented, leave it out. If it belongs to a known person (a quote, a method), say so in `check`: the post names them.
- Never mention the course, its name or its teacher in a title, an opening or a beat. It's paid material.
- Never invent an experience, feeling, number or client. What only Wouroud can tell goes in `needs`, as one or two direct questions. Otherwise `needs` is empty.

## 4. How to write it
Simple English. `title`: how you'd call the piece in a conversation. `hook`: the real first line, in Wouroud's voice. `angle`: 2 or 3 sentences that another agent can work from. `beats`: 3 to 5. `check`: claims to verify, or empty. `series` empty and `part` 0 when it isn't a series. `reason`: honest, one or two sentences. Don't choose dates: the code spreads the pieces so they never follow the course.
