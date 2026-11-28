import { describe, expect, it } from 'vitest';
import ignore from '../../../../content/vocab/ignore.json';
import { DEFAULT_RATING } from '@tjuvstart/engine';
import { allItems, lessons } from './lessons';
import {
  getStory,
  nextStory,
  readingLevel,
  readingMinutes,
  stories,
  storyLesson,
  storyLevels,
  wordCount,
} from './stories';
import { cardsForWord } from './vocab';
import { SKILLS, type Skill } from './types';

const perSkill = (value: number) =>
  Object.fromEntries(SKILLS.map((skill) => [skill, value])) as Record<Skill, number>;

describe('stories', () => {
  it('has stories from A1 to B1, a few at each level', () => {
    expect(storyLevels).toEqual(['A1', 'A2', 'B1']);
    for (const level of storyLevels) {
      expect(stories.filter((story) => story.level === level).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps story ids apart from lesson ids, and question ids unique', () => {
    const lessonIds = new Set(lessons.map((lesson) => lesson.id));
    const itemIds = new Set(allItems.map((item) => item.id));
    const questionIds = stories.flatMap((story) => story.questions.map((q) => q.id));
    for (const story of stories) {
      expect(story.id).toMatch(/^story-/);
      expect(lessonIds.has(story.id)).toBe(false);
    }
    expect(new Set(questionIds).size).toBe(questionIds.length);
    expect(questionIds.filter((id) => itemIds.has(id))).toEqual([]);
  });

  it('asks reading questions at the story level, right answer listed first', () => {
    for (const story of stories) {
      expect(story.review).toBe('pending');
      for (const question of story.questions) {
        expect(question).toMatchObject({ skill: 'reading', level: story.level, answer: 0 });
      }
    }
  });

  it('has a word card for every word a learner can tap, apart from names', () => {
    const skip = new Set(ignore.words);
    const missing = stories.flatMap((story) =>
      (story.paragraphs.join(' ').match(/\p{L}+/gu) ?? [])
        .filter((word) => !skip.has(word.toLocaleLowerCase('nb')))
        .filter((word) => cardsForWord(word).length === 0)
        .map((word) => `${story.id}: ${word}`),
    );
    expect(missing).toEqual([]);
  });

  it('counts words and estimates reading time by level', () => {
    const story = getStory('story-ingen-melk')!;
    expect(wordCount(story)).toBeGreaterThan(100);
    expect(readingMinutes(story)).toBe(Math.ceil(wordCount(story) / 60));
  });

  it('turns the questions into a lesson with the story as its text', () => {
    const story = getStory('story-nokkelen')!;
    const lesson = storyLesson(story);
    expect(lesson).toMatchObject({ id: story.id, level: 'A2', title: 'Nøkkelen' });
    expect(lesson.text?.split('\n')).toEqual(story.paragraphs);
    expect(lesson.items).toBe(story.questions);
  });
});

describe('readingLevel', () => {
  it('uses the reading estimate once the learner has answered reading items', () => {
    const ratings = { ...perSkill(DEFAULT_RATING), reading: 1250 };
    expect(readingLevel(ratings, { ...perSkill(0), reading: 10 })).toBe('B1');
  });

  it('falls back to the overall level, A1 for a beginner', () => {
    expect(readingLevel(perSkill(DEFAULT_RATING), perSkill(0), 'beginner')).toBe('A1');
  });
});

describe('nextStory', () => {
  it('suggests the first unread story at the level, then moves up a level', () => {
    const a1 = stories.filter((story) => story.level === 'A1');
    expect(nextStory('A1', new Set())).toBe(a1[0]);
    expect(nextStory('A1', new Set([a1[0]!.id]))).toBe(a1[1]);
    expect(nextStory('A1', new Set(a1.map((story) => story.id)))?.level).toBe('A2');
  });

  it('never suggests a story below the level, and nothing once all are read', () => {
    expect(nextStory('B1', new Set())?.level).toBe('B1');
    expect(nextStory('B1', new Set(stories.map((story) => story.id)))).toBeUndefined();
  });
});
