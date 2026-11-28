# 0017. Graded stories, written for the app

- Status: Accepted
- Date: 2026-11-28

## Context

Lessons teach one situation each: a short text, then exercises. That is efficient, but learners also need a lot of easy reading, text they understand almost entirely, to make words stick and to read faster. Language teachers call this extensive reading, and graded readers (short books written for one level) are the classic way to provide it.

Published graded readers are copyrighted, and adapting one is still copying. The app also has a word-card deck with spaced repetition, and every lesson word already has a card with a meaning in each language pack, which a reader can reuse.

## Decision

Add a Stories section to the main menu: short original stories, grouped by level, in the style of graded readers but written for this project.

- Stories live in `content/stories/<level>/*.json` (schema `story.schema.json`): a title, a one-line Norwegian teaser, paragraphs, and a few multiple-choice reading questions. Ids start with `story-`, so progress on a story never collides with a lesson.
- Topics come from the learners' first year in Oslo: the first morning in a new flat, the wrong bus, lunch at eleven, the first snow, a cabin weekend, a job interview, 17 May. Length grows with the level: about 120 words at A1, 200 at A2, 300 at B1.
- Every word in a story has a word card, as in lessons. Pressing a word shows its meaning in the learner's language and lets them add the card to their deck. Words a learner taps stay plain text until pressed, so the page reads as a story, not a worksheet.
- The questions run in the lesson player with the story folded one tap away. Answers count toward the reading level and the daily goal, and finishing adds the story's words at its level to the learner's cards, exactly like a lesson.
- The story list suggests the next unread story at the learner's reading level as the page's one focal block (ADR 0014).
- The content CLI validates stories like lessons, lists their words in the vocabulary coverage, adds their sentences to the audio build (ADR 0009), and reports which still need a native-speaker review. All stories start as `review: pending`.

## Consequences

- No new running cost: stories are bundled JSON, and their audio is recorded at build time within the Azure free tier.
- Each story adds word cards for its new words (131 for the first nine stories), so stories also grow the core vocabulary.
- Splitting text into sentences for audio no longer breaks a line of dialogue before a lower-case word («Hei!» sa Per.), in the web app and the CLI alike.
- B2 stories, and more stories per level, can be added without code changes.
