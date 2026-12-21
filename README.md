<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg">
    <img src="docs/brand/logo.svg" alt="Tjuvstart" width="300">
  </picture>
</h1>

[![CI](https://github.com/ismailsardi/Tjuvstart/actions/workflows/ci.yml/badge.svg)](https://github.com/ismailsardi/Tjuvstart/actions/workflows/ci.yml)

An installable web app that helps people moving to Norway learn Norwegian (bokmål), starting from A1/A2, with CEFR level B2 as the goal. It estimates your level in each skill as you practise, adapts every exercise to that level, and uses your native language to decide what to teach and how to explain it.

_Tjuvstart_ is Norwegian for a false start: getting going before the starting signal.

> Status: in active development. Try it at [ismailsardi.github.io/Tjuvstart](https://ismailsardi.github.io/Tjuvstart/), and see the [product specification](docs/spec.md). All lessons, stories and word cards are written for this app and are waiting for a review by a native speaker.

<p>
  <img src="docs/screenshots/today.png" alt="Today screen with the next lesson as the main action, then the daily streak and quick practice" width="250">
  <img src="docs/screenshots/word-card.png" alt="A flipped word card with its meaning and an example sentence" width="250">
  <img src="docs/screenshots/decks.png" alt="Words screen with today's reviews, job decks and the deck list" width="250">
</p>

## What works today

- **58 lessons, 703 exercises (10 at A1, 26 at A2, 22 at B1):** reading, listening, gap-fill, word order and dictation, each tagged with a CEFR level, a difficulty and the grammar points it practises.
- **Adaptive by design:** a short adaptive level check, an Elo-style rating per skill, and practice sessions built from the learner's weak skills and recurring mistakes.
- **Start from zero:** a beginner track for the alphabet with æ, ø and å, the sounds English and French speakers miss, greetings, numbers and prices, the supermarket checkout, the café and telling the time. Learners whose level check lands at A1 start here; everyone else is never sent back to it.
- **First weeks in Norway:** a guided track of real situations: the tax card, BankID, renting, the doctor, the first workday and lunch small talk. Two more A2 tracks, "Hverdagen i Oslo" and "Mer av hverdagen", cover the pharmacy, parcels, weather and clothes, a dinner invitation, booking a haircut, a job interview and more.
- **Towards B1:** three B1 tracks: everyday life told in the past tense, working life (the work contract, the payslip, a holiday request, a customer call) and society (the tax return, parental leave, a complaint, the right to roam).
- **Graded stories:** nine short original stories from A1 to B1 about everyday life in Oslo, in the main menu. Tap any word for its meaning in your language and add it to your word cards, then answer a few questions about the story.
- **Real-world texts:** a NAV letter, a Finn.no ad, a job ad and a dugnad notice, simplified to A2 and shown as the documents they are.
- **1,188 swipeable word cards:** A1, A2 and B1 decks, plus decks for four lines of work, with meanings and memory hooks in the learner's language and SM-2-style spaced repetition.
- **A core word list to B2:** the 5,000 most frequent Bokmål lemmas, ranked from Språkbanken's open N-gram counts and lemmatised with Norsk Ordbank, tagged A1 to B2 by frequency. CI reports how much of each band has a card (552 of the 700 A1 words today).
- **Ten minutes a day:** one daily session of word cards and targeted exercises, a streak that forgives a missed day, and CEFR can-do statements that tick off as the learner proves them.
- **Audio and shadowing:** every sentence and word card is recorded at build time with a neural Norwegian voice (Azure AI Speech free tier, with open-source Piper as fallback); learners listen at an adaptive speed, record themselves and compare.
- **Native-language packs for English, French, German and Spanish:** interface, tips, cognates, false friends and grammar contrasts in the learner's language.
- **Optional AI practice:** role-play, writing feedback and fresh reading texts, called straight from the browser with the learner's own Anthropic key and structured outputs.
- **Sign-in and sync across devices:** optional Google sign-in through an ASP.NET Core API on Azure Container Apps with PostgreSQL. The app stays local-first and syncs in the background; learners can export or delete their data from inside the app. See [the sync API](services/SyncApi/README.md).
- **iOS app shell:** the same app wrapped with Capacitor, with daily reminders scheduled on the device at the learner's chosen time. They skip days already practised and stop after a quiet week. See [native apps](docs/native.md).
- **Accessible:** checked against WCAG 2.2 AA with axe-core on every screen in CI, plus keyboard tests and Lighthouse. See [accessibility](docs/accessibility.md).
- **Free to run:** a local-first PWA on GitHub Pages that works offline, with progress in the browser (IndexedDB). The sync API, database and speech synthesis run on free tiers, with rate limits and per-account storage limits so one client can't run up costs. See [security](docs/security.md).

## Planned

- Native-speaker review of all content, then the iOS release (with Sign in with Apple) and an Android build.
- B2 lessons and stories, and word cards for the rest of the core list, batch by batch as they are reviewed.
- Speech recognition for speaking practice.
- Calibrated item difficulty (item response theory) and an FSRS scheduler, fitted to the answer and review logs the app already keeps.

## Architecture

```mermaid
flowchart LR
  subgraph Device
    PWA["React PWA<br/>engine + IndexedDB"]
  end
  Pages["GitHub Pages<br/>app, content, audio"] --> PWA
  PWA -- "optional sign-in, background sync" --> API["ASP.NET Core sync API<br/>Azure Container Apps"]
  API --> DB[("PostgreSQL<br/>Neon")]
  PWA -- "optional, learner's own key" --> Claude["Anthropic API"]
  CI["GitHub Actions"] -- "validate content,<br/>record audio, test, deploy" --> Pages
  CI -- "container image" --> API
```

Everything the learner needs runs in the browser: the level engine, item selection and spaced repetition are plain TypeScript with no server. Content is JSON, checked by a .NET validator in CI and recorded to audio at build time. The API only stores and merges synced records, so the app keeps working when it is down. Design decisions are written up as [ADRs](docs/adr/).

## Repository layout

```
apps/web/          React + TypeScript PWA (Vite)
apps/web/ios/      iOS app: Capacitor shell around the web build
packages/engine/   Level rating and item selection, pure TypeScript
content/           Lessons, word decks, tracks and language packs as JSON
tools/ContentCli/  .NET 10 content validator, run in CI
services/SyncApi/  ASP.NET Core sync API (auth, sync, export, deletion)
tools/audio/       Build-time audio (Azure neural voice, Piper fallback)
tools/corelist/    Core word list from open Norwegian data (Python)
docs/              Specification and architecture decision records
```

## Getting started

Requirements: Node.js 22+, pnpm 10, and the .NET 10 SDK for the content tools and the sync API.

```bash
pnpm install
pnpm dev          # start the web app
pnpm test         # unit tests
pnpm e2e          # Playwright end-to-end tests
pnpm lint && pnpm typecheck

dotnet test tools/ContentCli/ContentCli.slnx
dotnet run --project tools/ContentCli/src/Tjuvstart.ContentCli -- validate content

dotnet test services/SyncApi/SyncApi.slnx
```

Audio is optional for local development: without it, the app uses the browser's Norwegian voice when there is one. To record it locally, see [tools/audio](tools/audio/README.md).

## Documentation

- [Product specification](docs/spec.md)
- [Architecture decision records](docs/adr/)
- [Accessibility](docs/accessibility.md)
- [Native apps (iOS)](docs/native.md)
- [Security](docs/security.md) and [privacy](PRIVACY.md)
- [Contributing](CONTRIBUTING.md)

## License

[MIT](LICENSE)
