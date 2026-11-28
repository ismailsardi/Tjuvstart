import { describe, expect, it } from 'vitest';
import { parseRoute } from './useHashRoute';

describe('parseRoute', () => {
  it('parses lesson routes', () => {
    expect(parseRoute('#/lesson/a2-first-day-at-work')).toEqual({
      name: 'lesson',
      lessonId: 'a2-first-day-at-work',
    });
  });

  it('parses story routes', () => {
    expect(parseRoute('#/stories')).toEqual({ name: 'stories' });
    expect(parseRoute('#/story/story-ingen-melk')).toEqual({
      name: 'story',
      storyId: 'story-ingen-melk',
    });
    expect(parseRoute('#/story/story-ingen-melk/questions')).toEqual({
      name: 'story-questions',
      storyId: 'story-ingen-melk',
    });
    // Only story ids: a lesson id is not a story.
    expect(parseRoute('#/story/a2-dentist')).toEqual({ name: 'home' });
  });

  it('parses shadowing routes', () => {
    expect(parseRoute('#/shadow/a2-first-day-at-work')).toEqual({
      name: 'shadow',
      lessonId: 'a2-first-day-at-work',
    });
  });

  it('parses the level check, with and without its intro page', () => {
    expect(parseRoute('#/placement')).toEqual({ name: 'placement' });
    expect(parseRoute('#/placement/start')).toEqual({ name: 'placement', start: true });
  });

  it('parses tab and deck routes', () => {
    expect(parseRoute('#/words')).toEqual({ name: 'words' });
    expect(parseRoute('#/words/a2-work')).toEqual({ name: 'deck', deckId: 'a2-work' });
    expect(parseRoute('#/review')).toEqual({ name: 'deck', deckId: 'due' });
    expect(parseRoute('#/me')).toEqual({ name: 'me' });
  });

  it('falls back to home', () => {
    expect(parseRoute('')).toEqual({ name: 'home' });
    expect(parseRoute('#/unknown')).toEqual({ name: 'home' });
  });
});
