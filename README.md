# Bookshelf

Bookshelf is a small Next.js app for tracking books to read, books being read,
and finished books. Each book can have notes with an optional page number.
The existing reading-list screens use the app's Route Handler API.

Every account has its own shelf and notes. Sign-up, sign-in, and sign-out are
provided by the app itself; no hosted authentication or database service is
used. Passwords are hashed with Node.js `scrypt` and a unique random salt.
Sessions are opaque random tokens stored in HttpOnly cookies, with revocable
server-side session records.

Accounts, books, notes, and sessions are held in server memory. A new account
starts with a synthetic sample shelf. Restarting the server resets all accounts,
sessions, and changes. The store is intended for a single server process.

## Setup

Use Node.js 22 and npm. Install the locked dependencies and start the development
server:

```bash
npm ci
npm run dev
```

Open http://localhost:3000. Create an account or sign in to use the reading list.
No environment variables or separate services are needed.

For a production run:

```bash
npm run build
npm start
```

## Authentication API

Sign-up and sign-in accept an `email` and `password`. Sign-up requires a password
of 8 to 128 characters, normalizes email addresses to lowercase, creates the
account's shelf, and starts a session. Sign-in returns `200`; sign-up returns
`201`. Both return only the account's `id` and `email`.

```json
{
  "email": "reader@example.test",
  "password": "synthetic-password"
}
```

| Method | Path | Behavior |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Create an account and session |
| `POST` | `/api/auth/signin` | Verify credentials and create a session |
| `POST` | `/api/auth/signout` | Revoke the current session and clear its cookie |
| `GET` | `/api/auth/me` | Return the signed-in account |

Session cookies are `HttpOnly`, `SameSite=Lax`, scoped to `/`, limited to seven
days, and marked `Secure` in production. Signing out revokes only the current
session; other sessions for the same account remain valid. Invalid credentials
return `401`, and duplicate sign-ups return `409`.

## Books and notes API

All book and note routes require a valid session. Signed-out requests return
`401`. Records are scoped to the current account: another account's book or note
is treated as missing and returns `404`, including for updates and deletes.
Responses are marked `Cache-Control: no-store`.

Successful list routes return JSON arrays. Routes for one record return that
record as JSON. Creates return `201`, updates return `200`, and deletes return
`204` with no response body.

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/api/books` | List the account's books, newest first |
| `POST` | `/api/books` | Create a book owned by the account |
| `GET` | `/api/books/:id` | Get one owned book |
| `PATCH` | `/api/books/:id` | Update one or more owned-book fields |
| `DELETE` | `/api/books/:id` | Delete an owned book and its notes |
| `GET` | `/api/notes` | List owned notes; `?bookId=2` filters by book |
| `POST` | `/api/notes` | Create a note on an owned book |
| `GET` | `/api/notes/:id` | Get one owned note |
| `PATCH` | `/api/notes/:id` | Update owned-note text, its page, or both |
| `DELETE` | `/api/notes/:id` | Delete an owned note |

A book create body contains `title` and `author`, with optional `status` and
`rating` fields:

```json
{
  "title": "A Synthetic Novel",
  "author": "Test Author",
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
  "body": "A synthetic reading note.",
  "page": 42
}
```

`page` is `null` or a positive integer. A note update accepts `body`, `page`, or
both. Text is trimmed and cannot be empty; titles and authors are limited to 200
characters, and note text to 5,000. Ids must be positive integers, referenced
books must exist in the current account, and unknown fields are rejected. Invalid
requests return `400` with `{ "error": "..." }`; missing or inaccessible records
return `404` in the same format.

## Layout

- `app/page.tsx` — the reading list
- `app/books/new/page.tsx` — add a book
- `app/books/[id]/page.tsx` — one book, its status, and its notes
- `app/session.tsx` — sign-in/sign-up form and signed-in account controls
- `app/api/auth` — account, session, and current-account Route Handlers
- `app/api/books` and `app/api/notes` — protected record Route Handlers
- `store/session.tsx` — browser session state
- `store/index.tsx` — the reading-list provider called by the screens
- `store/client.ts` — browser requests to the API
- `store/auth.ts` — salted password hashes and revocable in-memory sessions
- `store/store.ts` — per-account in-memory libraries
- `store/library.ts` — pure operations on a library
- `store/validation.ts` — request, credential, and id validation
- `store/schema.ts` — shared account, book, note, and input types
- `store/seed.ts` — the initial shelf for each account
- `tests/auth.test.ts` — authentication, session, and ownership tests
- `tests/api.test.ts` — authenticated book and note route tests

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The 22 tests cover sign-up, sign-in, sign-out, cookie attributes, invalid
credentials, session revocation, signed-out rejection, two-account isolation,
cross-account mutations, and authenticated book/note CRUD and validation.
