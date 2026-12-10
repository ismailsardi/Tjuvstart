# Privacy

Tjuvstart is a personal open-source project by Ismail Sardi. This page explains what data the app handles, where it goes and how to get it back or delete it.

## Without an account

You can use the whole app without signing in. Your progress, settings and any recordings stay in your browser's storage on your device. Nothing about your learning is sent anywhere.

- **Recordings** from shadowing practice are never uploaded. They are gone when you leave the page.
- **AI features** are off unless you add your own Anthropic API key. The key is stored only on your device, and the app sends it, with the text you are practising, directly from your browser to Anthropic. Anthropic's own [privacy policy](https://www.anthropic.com/legal/privacy) applies to those requests.
- **Hosting.** The website is served by GitHub Pages. GitHub may log your IP address when you load it, as described in the [GitHub privacy statement](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement).

The app has no analytics, no ads and no tracking.

## With an account (sync)

Signing in with Google is optional. It lets you keep your progress across devices.

**What is stored**

- From Google: your Google account ID and, if Google has verified it, your e-mail address. Tjuvstart never sees your Google password.
- Your learning progress: level estimates, answers you got right or wrong, flashcard reviews, finished lessons, which sentences you practised aloud and your app settings such as daily goal, native language and your troll's name and outfit.
- When the account was created and last used, and hashed sign-in tokens.

Your AI key and your recordings are never synced.

**Why.** Only to provide the sync you asked for (GDPR Article 6(1)(b)). The data is not shared, sold or used for anything else.

**Where**

| Service                          | What it does                    | Location                |
| -------------------------------- | ------------------------------- | ----------------------- |
| Google                           | Confirms who you are at sign-in | Google's infrastructure |
| Microsoft Azure (Container Apps) | Runs the sync API               | Norway East             |
| Neon (PostgreSQL)                | Stores the account and progress | Frankfurt, Germany (EU) |

The hosting platform keeps short-lived technical logs (such as errors and request counts) to keep the service running.

**How long.** Until you delete your account. There is no backup copy kept after deletion.

## Your rights

In the app, under **Me → Sync between devices**:

- **Download my data** gives you everything stored for your account as one JSON file (access and portability).
- **Delete my account** permanently removes the account and all synced progress at once (erasure). Progress on your device stays.

For any other request, such as correcting data, or a question about this page, open an issue at [github.com/ismailsardi/Tjuvstart/issues](https://github.com/ismailsardi/Tjuvstart/issues). You can also complain to your data protection authority; in Norway that is [Datatilsynet](https://www.datatilsynet.no/).

## Changes

Changes to this page are tracked in the repository's history.
