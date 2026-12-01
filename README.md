# Bookshelf

A small app for tracking books I want to read, am reading, and have finished.
Each book can have notes attached to it with an optional page number.

Built with Next.js and Clerk. Sign in or create an account to open the reading
list; the account button in the header includes account settings and sign out.
The list, book, note, and add-book screens are available after sign-in.

There is no data API or database. Books and notes live in the current browser's
`localStorage`, with a separate key for each Clerk user ID. Signing out does not
erase a library, and signing in with another account does not expose the
previous account's books or notes. Data stays in the browser where it was
created and is not synced to other browsers or devices. Each account receives
its own copy of the starter shelf on first use.

## Setup

Use Node.js 20.9 or newer and install the locked dependencies:

```bash
npm ci
```

Create a Clerk application, then copy the environment template:

```bash
cp .env.example .env.local
```

In `.env.local`, replace the placeholder with the application's **Publishable
key** from the Clerk dashboard. This integration uses the publishable key only;
`.env.local` is ignored by Git. Configure the sign-in methods you want to offer
in the Clerk dashboard.

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000 and sign in or create an account. There is nothing to
migrate or seed manually.

## Layout

- `app/app-shell.tsx` — sign-in, sign-up, account controls, and the active
  user's provider
- `app/page.tsx` — the list
- `app/books/new` — add a book
- `app/books/[id]` — one book and its notes
- `store/index.tsx` — the provider and the functions pages call
- `store/store.ts` — a separate external store for each active user
- `store/library.ts` — every change the app can make, as pure functions
- `store/schema.ts` — the two shapes (`Book`, `Note`)
- `store/storage.ts` — user-specific `localStorage` keys and persistence
- `tests/storage.test.ts` — storage isolation and account-switching checks

## Checks

The following checks were run successfully, using a placeholder publishable
key for the production build:

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

`npm test` verifies that user IDs produce distinct storage keys, writes and
clears affect only the selected account, and switching away from an account and
back restores its own books and notes without exposing the other account's
data. The tests use an in-memory storage double and do not need Clerk
credentials or a running server.
