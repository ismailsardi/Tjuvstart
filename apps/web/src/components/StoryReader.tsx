import { Fragment, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { sentences } from '../audio/speech';
import { firstNote, getPack, type LanguagePack } from '../content/packs';
import { readingMinutes, storyText, wordCount, type Story } from '../content/stories';
import { cardLabel, cardsForWord, type Card } from '../content/vocab';
import { db } from '../data/db';
import { addCards } from '../data/progress';
import { useI18n } from '../i18n/useI18n';
import { storiesHref, storyQuestionsHref } from '../routing/useHashRoute';
import { SpeakButton } from './SpeakButton';

const WORD = /([\p{L}]+)/u;

interface Selected {
  /** Paragraph and token position, so the same word elsewhere in the story is not marked. */
  key: string;
  word: string;
  cards: Card[];
}

/**
 * One story to read. Every word with a word card is a button: pressing it shows the meaning in
 * the learner's language below the text, with a way to add the word to their cards. The meaning
 * is announced to screen readers and focus stays on the word, so reading carries on from there.
 */
export function StoryReader({ story, packs }: { story: Story; packs: readonly LanguagePack[] }) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<Selected | null>(null);
  const paragraphs = useMemo(
    () => story.paragraphs.map((paragraph) => paragraph.split(WORD).filter((part) => part !== '')),
    [story],
  );

  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  return (
    <article className={selected ? 'story has-gloss' : 'story'} aria-labelledby="story-title">
      <p>
        <a className="back-link" href={storiesHref}>
          ← {t('allStories')}
        </a>
      </p>
      <p className="lesson-meta">
        <span className="badge">{story.level}</span>{' '}
        <span className="muted small">
          {t('storyLength', { words: wordCount(story), minutes: readingMinutes(story) })}
        </span>
      </p>
      <h1 id="story-title" lang="nb">
        {story.title}
      </h1>
      <div className="text-tools">
        <SpeakButton text={sentences(storyText(story))} label={t('storyListen')} />
      </div>
      <p className="muted small">{t('storyTapHint')}</p>

      <div className="story-text" lang="nb">
        {paragraphs.map((parts, p) => (
          <p key={p}>
            {parts.map((part, i) => {
              const key = `${p}-${i}`;
              const cards = WORD.test(part) ? cardsForWord(part) : [];
              if (cards.length === 0) return <Fragment key={key}>{part}</Fragment>;
              const active = selected?.key === key;
              return (
                <button
                  key={key}
                  type="button"
                  className="story-word"
                  aria-pressed={active}
                  onClick={() => setSelected(active ? null : { key, word: part, cards })}
                >
                  {part}
                </button>
              );
            })}
          </p>
        ))}
      </div>

      <div className="word-gloss" aria-live="polite">
        {selected && (
          <Gloss
            key={selected.key}
            word={selected.word}
            cards={selected.cards}
            packs={packs}
            onClose={() => setSelected(null)}
          />
        )}
      </div>

      <section
        className="story-end"
        aria-label={t('storyQuestions', { n: story.questions.length })}
      >
        <p>{t('storyQuestionsIntro')}</p>
        <a className="button" href={storyQuestionsHref(story.id)}>
          {t('storyQuestions', { n: story.questions.length })}
        </a>
      </section>
    </article>
  );
}

/** The meaning of a word from the story, from each card that lists it. */
function Gloss({
  word,
  cards,
  packs,
  onClose,
}: {
  word: string;
  cards: Card[];
  packs: readonly LanguagePack[];
  onClose: () => void;
}) {
  const { t } = useI18n();
  // Learners whose language has no pack yet get the English meanings, as on the word cards.
  const sources = packs.length > 0 ? packs : [getPack('en')].filter((p) => p !== undefined);
  const ids = cards.map((card) => card.id);
  const studying = useLiveQuery(
    async () => new Set((await db.cards.bulkGet(ids)).flatMap((row) => (row ? [row.cardId] : []))),
    [ids.join()],
  );

  return (
    <div className="gloss" data-testid="gloss">
      <div className="gloss-head">
        <p className="gloss-word" lang="nb">
          {word}
        </p>
        <button type="button" className="link" onClick={onClose}>
          {t('storyCloseWord')}
        </button>
      </div>
      <ul>
        {cards.map((card) => {
          const meaning = firstNote(sources, (pack) => pack.words?.[card.id]?.meaning);
          return (
            <li key={card.id}>
              <p>
                <strong lang="nb">{cardLabel(card)}</strong>
                {meaning && (
                  <>
                    {' '}
                    <span lang={meaning.pack.language} dir={meaning.pack.direction}>
                      {meaning.text}
                    </span>
                  </>
                )}
              </p>
              <div className="gloss-actions">
                <SpeakButton text={cardLabel(card)} className="speak small" />
                {studying?.has(card.id) ? (
                  <span className="done">✓ {t('storyWordAdded')}</span>
                ) : (
                  <button type="button" className="link" onClick={() => void addCards([card.id])}>
                    + {t('storyAddWord')}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
