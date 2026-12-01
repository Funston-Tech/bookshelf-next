# Bookshelf

A small Next.js app for tracking books to read, books being read, and finished
books. Each book can have notes with an optional page number.

The screens use a Route Handler API. Books and notes are held in server memory,
with a small seeded shelf when the server starts. Everyone connected to the same
server sees the same records. Restarting the server resets the shelf to its
initial contents.

## Setup

Use Node.js 22 and npm. Install the locked dependencies and start the development
server:

```bash
npm ci
npm run dev
```

Open http://localhost:3000. No environment variables or separate services are
needed.

For a production run:

```bash
npm run build
npm start
```

## API

Successful list routes return JSON arrays. Routes for one record return that
record as JSON. Creates return `201`, updates return `200`, and deletes return
`204` with no response body.

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/api/books` | List books, newest first |
| `POST` | `/api/books` | Create a book |
| `GET` | `/api/books/:id` | Get one book |
| `PATCH` | `/api/books/:id` | Update one or more book fields |
| `DELETE` | `/api/books/:id` | Delete a book and its notes |
| `GET` | `/api/notes` | List notes; `?bookId=2` filters by book |
| `POST` | `/api/notes` | Create a note |
| `GET` | `/api/notes/:id` | Get one note |
| `PATCH` | `/api/notes/:id` | Update note text, its page, or both |
| `DELETE` | `/api/notes/:id` | Delete a note |

A book create body contains `title` and `author`, with optional `status` and
`rating` fields:

```json
{
  "title": "The Master and Margarita",
  "author": "Mikhail Bulgakov",
  "status": "reading",
  "rating": null
}
```

`status` defaults to `want-to-read`; the allowed values are `want-to-read`,
`reading`, and `finished`. `rating` is `null` or an integer from 1 to 5. A book
update accepts any non-empty combination of `title`, `author`, `status`, and
`rating`.

A note create body contains `bookId` and `body`, with an optional `page`:

```json
{
  "bookId": 2,
  "body": "Read the final chapter again.",
  "page": 214
}
```

`page` is `null` or a positive integer. A note update accepts `body`, `page`, or
both. Text is trimmed and cannot be empty; titles and authors are limited to 200
characters, and note text to 5,000. Ids must be positive integers, referenced
books must exist, and unknown fields are rejected. Invalid requests return `400`
with `{ "error": "..." }`; missing records return `404` in the same format.

## Layout

- `app/page.tsx` — the reading list
- `app/books/new/page.tsx` — add a book
- `app/books/[id]/page.tsx` — one book, its status, and its notes
- `app/api/books` and `app/api/notes` — the Route Handlers
- `store/index.tsx` — the provider and functions called by the screens
- `store/client.ts` — browser requests to the API
- `store/store.ts` — the shared in-memory records
- `store/library.ts` — pure operations on the library
- `store/validation.ts` — request and id validation
- `store/schema.ts` — shared book, note, and input types
- `store/seed.ts` — the initial shelf
- `tests/api.test.ts` — route tests

## Checks

The checks run against this version are:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The 15 tests call every Route Handler and cover successful CRUD, persistence
between routes, ordering, defaults, malformed JSON, invalid fields and ids,
missing records, filtered notes, and cascading book deletion. The production
server was also smoke-tested over HTTP: the three UI paths responded
successfully, book and note CRUD worked across routes, and invalid and missing
records returned `400` and `404` as expected.
