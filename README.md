# Bookshelf

A small app for tracking books I want to read, am reading, and have finished.
Each book can have notes attached to it with an optional page number.

Built with Next.js. There is no backend: the whole library lives in the
browser's `localStorage` under one key, and every screen is a client component
reading it out of React state.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. There is nothing to migrate and nothing to
seed — the first load writes a few books into storage so the shelf is not empty.

## Layout

- `app/page.tsx` — the list
- `app/books/new` — add a book
- `app/books/[id]` — one book and its notes
- `store/index.tsx` — the provider and the functions pages call
- `store/store.ts` — the library as an external store React can subscribe to
- `store/library.ts` — every change the app can make, as pure functions
- `store/schema.ts` — the two shapes (`Book`, `Note`)
- `store/storage.ts` — the only file that touches `localStorage`

## Notes to self

- Everything that touches storage goes through `store/storage.ts`. Pages call
  functions off `useLibrary()` and never read the key themselves.
- No accounts yet — it assumes one person using it on one machine.
- The data only exists in whichever browser I happened to add it in. Clear site
  data and it is gone; open the app on my phone and the shelf is empty. Reading
  a book on the train and adding the note at my desk does not work.
- This needs to become real persistence at some point — something the app can
  read and write from more than one device.
