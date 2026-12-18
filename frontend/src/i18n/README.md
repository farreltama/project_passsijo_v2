# Language (Indonesian | English)

The screens are in Indonesian by default. A customer picks English in the account menu ("Tampilan" → "Bahasa"). The choice is stored in the preference store (`language`), and `<html lang>` follows it (`src/app/usePreferenceEffects.js`).

## A new page

1. Put the words in a `messages.js` next to the page, both languages, the same keys:

   ```js
   import { defineMessages } from '../../i18n/index.js';

   export const WATCHLIST_MESSAGES = defineMessages({
     id: { title: 'Pantauan', count: '{count} saham', empty: 'Belum ada saham di daftar ini.' },
     en: { title: 'Watchlists', count: ({ count }) => `${count} ${count === 1 ? 'stock' : 'stocks'}`, empty: 'No stocks on this list yet.' },
   });
   ```

2. Ask for them by key:

   ```jsx
   const t = useT(WATCHLIST_MESSAGES);
   <h1>{t('title')}</h1>
   <p>{t('count', { count: list.length })}</p>
   ```

3. Numbers and dates: `const { numberLocale } = useLocale();` and `new Intl.NumberFormat(numberLocale)`. Don't write `'id-ID'`.

A sentence has `{name}` gaps, or it is a function of the values when its words change with them (an English plural).

## What the tests check

- `rawText.test.js`: a `.jsx` file writes no words itself. That covers JSX text and the props a person reads or hears (`aria-label`, `title`, `placeholder`, `alt`, `label`, `description`, `data-tip`, `…Label`, `…Title`). A new page that does fails the test.
- `messages.test.js`: every `messages.js` has the same keys and the same `{gaps}` in both languages, and no empty sentence.
- An unknown key throws, so a test that draws the page finds it.

## Moving an older page over

The pages written before this are listed in `legacyText.js`. They still show Indonesian whatever the choice.

To move one over:
1. Move its words to a `messages.js` and write the English.
2. Replace the words with `t(key)`.
3. Take the file off the list. The test says when a listed file no longer writes words itself.

Its tests can stay in Indonesian, because Indonesian is the default.

Already moved over:
- The customer frame (`src/app/layouts`: header, main navigation, account menu, footer).
- The mode switch, the simulation strip, Timestamp and the "(wajib)" of FormField (`src/components/messages.js`). Dates follow the language: `10 Dec 2026, 14:06 WIB` in English.
- The community (`src/features/community/messages.js`): the feed, writing a post or a reply, the post popup, the edit popup and the page of a post, with what `communityModel.js` says.
- A post wherever it stands (`src/features/profile/postMessages.js`): the card, its "…" list, its picture, a page of posts, the report dialog, and the post words of `profileModel.js` (`badgeWord`, `describeStatus`, `describeReadError`, `describeWriteError`, `formatCount`, `dayOf`).
- What the post contract says before a post is sent (`src/utils/postContractMessages.js`).

A model or contract takes the language as its last argument (Indonesian when it is left out) and imports from `src/i18n/translate.js`, which has no React and no store, so the mock API can use it too. Where a folder has more than one word list, the second is `<name>Messages.js`; `messages.test.js` checks those too.

## Not done yet

- The backend keeps the same choice as `languageCode` in `/me/preferences`, and uses it for e-mails and PDFs. The screen choice is not sent there yet.
- Text that models and hooks build in plain JavaScript (for example `describeReadError`, the sign-out error) is not checked by `rawText.test.js`. It moves over together with its page.
