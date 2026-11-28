import 'fake-indexeddb/auto';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { getPack, type LanguagePack } from '../content/packs';
import { getStory } from '../content/stories';
import { db } from '../data/db';
import { StoryReader } from './StoryReader';

const story = getStory('story-ingen-melk')!;
const french = [getPack('fr')].filter((p): p is LanguagePack => p !== undefined);

afterEach(async () => {
  cleanup();
  await db.cards.clear();
});

describe('StoryReader', () => {
  it('shows the meaning of a pressed word in the learner’s language', async () => {
    const user = userEvent.setup();
    render(<StoryReader story={story} packs={french} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Ingen melk' })).toBeTruthy();
    // Names have no card, so they are plain text, not buttons.
    expect(screen.queryByRole('button', { name: 'Sara' })).toBeNull();

    const word = screen.getAllByRole('button', { name: 'melk' })[0]!;
    await user.click(word);

    const gloss = await screen.findByTestId('gloss');
    expect(gloss.textContent).toContain('ei melk');
    expect(gloss.textContent).toContain('lait');
    expect(word.getAttribute('aria-pressed')).toBe('true');
    // Focus stays on the word, so reading carries on from there.
    expect(document.activeElement).toBe(word);
  });

  it('adds a word to the learner’s cards from the meaning', async () => {
    const user = userEvent.setup();
    render(<StoryReader story={story} packs={french} />);

    await user.click(screen.getAllByRole('button', { name: 'butikken' })[0]!);
    await user.click(await screen.findByRole('button', { name: /Add to my words/ }));

    expect(await screen.findByText(/In your word cards/)).toBeTruthy();
    expect(await db.cards.get('butikk')).toBeTruthy();
  });

  it('closes the meaning with Escape or a second press on the word', async () => {
    const user = userEvent.setup();
    render(<StoryReader story={story} packs={french} />);

    const word = screen.getAllByRole('button', { name: 'kaffe' })[0]!;
    await user.click(word);
    expect(await screen.findByTestId('gloss')).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('gloss')).toBeNull();

    await user.click(word);
    await user.click(word);
    expect(screen.queryByTestId('gloss')).toBeNull();
  });

  it('leads to the questions after the story', () => {
    render(<StoryReader story={story} packs={[]} />);
    const link = screen.getByRole('link', { name: `Answer ${story.questions.length} questions` });
    expect(link.getAttribute('href')).toBe('#/story/story-ingen-melk/questions');
  });
});
