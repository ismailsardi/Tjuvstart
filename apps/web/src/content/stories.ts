import { LEVELS, ratingToLevel, type Level } from '@tjuvstart/engine';
import { overallLevel } from './tracks';
import type { Lesson, MultipleChoiceItem, Skill } from './types';

/** Types mirror content/schema/story.schema.json. The .NET validator enforces the schema in CI. */
export interface Story {
  /** Always starts with "story-", so progress on a story never collides with a lesson id. */
  id: string;
  level: Level;
  title: string;
  /** One Norwegian sentence for the story list. */
  teaser: string;
  review: 'pending' | 'approved';
  /** One paragraph, or one line of dialogue, per entry. */
  paragraphs: string[];
  questions: MultipleChoiceItem[];
}

// Bundled at build time like the lessons, so stories are precached and read offline.
const modules = import.meta.glob<Story>('../../../../content/stories/**/*.json', {
  eager: true,
  import: 'default',
});

/** Words in the story, counted the way the content CLI counts them. */
export function wordCount(story: Story): number {
  return story.paragraphs.join(' ').match(/[\p{L}]+/gu)?.length ?? 0;
}

/**
 * Minutes to read the story once, rounded up. A learner reading a graded text in a new language
 * manages far fewer words a minute than a native reader: about 60 at A1, rising with the level.
 */
const WORDS_PER_MINUTE: Readonly<Record<Level, number>> = { A1: 60, A2: 80, B1: 100, B2: 120 };

export function readingMinutes(story: Story): number {
  return Math.max(1, Math.ceil(wordCount(story) / WORDS_PER_MINUTE[story.level]));
}

/** Ordered by level, then from shortest to longest, so each level starts with an easy read. */
export const stories: readonly Story[] = Object.values(modules).sort(
  (a, b) =>
    LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) ||
    wordCount(a) - wordCount(b) ||
    a.id.localeCompare(b.id),
);

export function getStory(id: string): Story | undefined {
  return stories.find((story) => story.id === id);
}

/** The levels that have stories, in order. */
export const storyLevels: readonly Level[] = LEVELS.filter((level) =>
  stories.some((story) => story.level === level),
);

/** The level to read at: the reading estimate once there is one, else the overall level. */
export function readingLevel(
  ratings: Readonly<Record<Skill, number>>,
  answers: Readonly<Record<Skill, number>>,
  startingPoint?: 'beginner' | 'some',
): Level {
  return answers.reading > 0
    ? ratingToLevel(ratings.reading)
    : overallLevel(ratings, answers, startingPoint);
}

/**
 * The story to suggest: the first unread one at the learner's level, then the levels above.
 * Undefined once every story from that level up has been read.
 */
export function nextStory(
  level: Level,
  read: ReadonlySet<string>,
  all: readonly Story[] = stories,
): Story | undefined {
  const from = LEVELS.indexOf(level);
  return all.find((story) => LEVELS.indexOf(story.level) >= from && !read.has(story.id));
}

/** The story text as one string, a paragraph per line: how it is read aloud and searched. */
export function storyText(story: Story): string {
  return story.paragraphs.join('\n');
}

/**
 * The questions as a lesson for the lesson player: the story is the reading text, answers count
 * toward the reading level and the daily goal, and finishing adds the story's words at its level
 * to the learner's word cards.
 */
export function storyLesson(story: Story): Lesson {
  return {
    id: story.id,
    level: story.level,
    title: story.title,
    summary: story.teaser,
    review: story.review,
    text: storyText(story),
    items: story.questions,
  };
}
