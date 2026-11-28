import { useLiveQuery } from 'dexie-react-hooks';
import {
  nextStory,
  readingLevel,
  readingMinutes,
  stories,
  storyLevels,
  wordCount,
  type Story,
} from '../content/stories';
import { db, type Completion } from '../data/db';
import { getProfile } from '../data/progress';
import { useI18n } from '../i18n/useI18n';
import { storyHref } from '../routing/useHashRoute';

function StoryCard({
  story,
  done,
  focus = false,
}: {
  story: Story;
  done?: Completion;
  focus?: boolean;
}) {
  const { t } = useI18n();
  return (
    <a
      className={['lesson-card', done && 'completed', focus && 'focus'].filter(Boolean).join(' ')}
      href={storyHref(story.id)}
    >
      <span className="lesson-meta">
        <span className="badge">{story.level}</span>
        <span className="muted small">
          {t('storyLength', { words: wordCount(story), minutes: readingMinutes(story) })}
        </span>
      </span>
      <strong lang="nb">{story.title}</strong>
      <span className="muted" lang="nb">
        {story.teaser}
      </span>
      {done && (
        <span className="done" data-testid={`completed-${story.id}`}>
          ✓ {t('completed', { score: done.bestScore, total: done.total })}
        </span>
      )}
      {focus && <span className="lesson-cta">{t('storyRead')}</span>}
    </a>
  );
}

/** Graded stories by level. The next unread story at the learner's level is the main action. */
export function Stories() {
  const { t } = useI18n();
  const profile = useLiveQuery(() => getProfile());
  const done = useLiveQuery(async () => {
    const rows = await db.completions.where('lessonId').startsWith('story-').toArray();
    return new Map(rows.map((row) => [row.lessonId, row]));
  });
  if (!profile || !done) return null;

  const level = readingLevel(profile.ratings, profile.answers, profile.startingPoint);
  const next = nextStory(level, new Set(done.keys()));
  return (
    <>
      <h1>{t('stories')}</h1>
      <p className="muted">{t('storiesIntro')}</p>
      {next && (
        <div className="story-next">
          <StoryCard story={next} focus />
        </div>
      )}
      {storyLevels.map((at) => {
        const rest = stories.filter((story) => story.level === at && story !== next);
        if (rest.length === 0) return null;
        return (
          <section key={at} aria-labelledby={`stories-${at}`}>
            <h2 id={`stories-${at}`} className="level-heading">
              {at}
              {at === level && <span className="badge">{t('yourLevel')}</span>}
            </h2>
            <ul className="lessons">
              {rest.map((story) => (
                <li key={story.id}>
                  <StoryCard story={story} done={done.get(story.id)} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
