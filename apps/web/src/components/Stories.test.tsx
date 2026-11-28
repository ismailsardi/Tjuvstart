import 'fake-indexeddb/auto';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { stories } from '../content/stories';
import { db } from '../data/db';
import { newGuestProfile } from '../data/progress';
import { Stories } from './Stories';

afterEach(async () => {
  cleanup();
  await db.profiles.clear();
  await db.completions.clear();
});

const a1 = stories.filter((story) => story.level === 'A1');

describe('Stories', () => {
  it('suggests the first unread story at a beginner’s level as the main action', async () => {
    await db.profiles.put({ ...newGuestProfile(), startingPoint: 'beginner' });
    render(<Stories />);

    const next = await screen.findByRole('link', { name: new RegExp(a1[0]!.title) });
    expect(next.className).toContain('focus');
    expect(next.getAttribute('href')).toBe(`#/story/${a1[0]!.id}`);
    expect(screen.getByRole('heading', { name: /A1\s*Your level/ })).toBeTruthy();
    // Every story is listed once.
    expect(screen.getAllByRole('link')).toHaveLength(stories.length);
  });

  it('marks read stories and moves the suggestion on', async () => {
    await db.profiles.put({ ...newGuestProfile(), startingPoint: 'beginner' });
    await db.completions.put({
      lessonId: a1[0]!.id,
      bestScore: 3,
      total: 4,
      firstCompletedAt: 1,
      lastCompletedAt: 1,
    });
    render(<Stories />);

    expect((await screen.findByTestId(`completed-${a1[0]!.id}`)).textContent).toContain('3/4');
    const next = screen.getByRole('link', { name: new RegExp(a1[1]!.title) });
    expect(next.className).toContain('focus');
  });
});
