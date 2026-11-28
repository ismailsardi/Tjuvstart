import { expect, test } from '@playwright/test';
import { chooseLanguages, finishLesson, stubAudio } from './helpers';

test('a beginner reads a story, looks up a word and answers the questions', async ({ page }) => {
  await stubAudio(page);
  await page.goto('./');
  await chooseLanguages(page, 'Français', [], 'beginner');

  await page.getByRole('navigation').getByRole('link', { name: 'Histoires' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Histoires' })).toBeFocused();
  // A beginner is offered an A1 story first.
  const suggested = page.locator('.lesson-card.focus');
  await expect(suggested.locator('.badge')).toHaveText('A1');
  await suggested.click();

  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toBeFocused();
  await page.locator('.story-text').getByRole('button', { name: 'parken' }).first().click();
  const gloss = page.getByTestId('gloss');
  await expect(gloss).toContainText('en park');
  await expect(gloss).toContainText('parc');
  await gloss.getByRole('button', { name: /Ajouter à mes mots/ }).click();
  await expect(gloss).toContainText('Dans vos cartes de vocabulaire');
  await page.keyboard.press('Escape');
  await expect(gloss).toBeHidden();

  await page.getByRole('link', { name: /^Répondre à \d questions$/ }).click();
  await finishLesson(page);
  await page.getByRole('link', { name: 'Toutes les histoires' }).click();

  // The story read is marked, and the next one is suggested.
  await expect(page.locator('[data-testid^="completed-story-"]')).toHaveCount(1);
  await expect(page.locator('.lesson-card.focus')).not.toHaveAttribute(
    'href',
    /story-lordag-i-parken$/,
  );
});

test('story words can be looked up by keyboard', async ({ page }) => {
  await page.goto('./');
  await chooseLanguages(page, 'English');
  await page.goto('./#/story/story-nokkelen');

  const word = page.locator('.story-text').getByRole('button', { name: 'nøkkel' }).first();
  await word.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('gloss')).toContainText('key');
  // Focus stays in the text, so reading goes on with the next word.
  await expect(word).toBeFocused();
  await expect(word).toHaveAttribute('aria-pressed', 'true');
});
