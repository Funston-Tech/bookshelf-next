import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { POST as signUp } from "@/app/api/auth/signup/route";
import {
  GET as getBook,
  PATCH as patchBook,
  DELETE as deleteBook,
} from "@/app/api/books/[id]/route";
import {
  GET as getBooks,
  POST as postBook,
} from "@/app/api/books/route";
import {
  GET as getNote,
  PATCH as patchNote,
  DELETE as deleteNote,
} from "@/app/api/notes/[id]/route";
import {
  GET as getNotes,
  POST as postNote,
} from "@/app/api/notes/route";
import type { Book, Note } from "@/store/schema";
import { resetStore } from "@/store/store";

const API_URL = "http://localhost:3000";
let sessionCookie = "";

function apiRequest(url: string, init: RequestInit = {}): Request {
  const headers = new Headers(init.headers);
  if (sessionCookie) headers.set("Cookie", sessionCookie);
  return new Request(url, { ...init, headers });
}

function jsonRequest(url: string, method: string, body: unknown): Request {
  return apiRequest(`${API_URL}${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function malformedRequest(url: string, method = "POST"): Request {
  return apiRequest(`${API_URL}${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
}

function bookContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

function noteContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

async function responseBody<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

async function assertError(response: Response, status: number): Promise<void> {
  assert.equal(response.status, status);
  const body = await responseBody<{ error?: unknown }>(response);
  assert.ok(typeof body.error === "string" && body.error.length > 0);
}

beforeEach(async () => {
  resetStore();
  sessionCookie = "";
  const response = await signUp(
    jsonRequest("/api/auth/signup", "POST", {
      email: "reader@example.test",
      password: "synthetic-password",
    }),
  );
  assert.equal(response.status, 201);
  sessionCookie = response.headers.get("set-cookie")!.split(";", 1)[0];
});

describe("books collection routes", () => {
  it("lists the seeded books in reading-list order", async () => {
    const response = await getBooks(apiRequest(`${API_URL}/api/books`));
    assert.equal(response.status, 200);

    const books = await responseBody<Book[]>(response);
    assert.equal(books.length, 4);
    assert.deepEqual(
      books.map((book) => book.title),
      [
        "Station Eleven",
        "The Order of Time",
        "Piranesi",
        "The Left Hand of Darkness",
      ],
    );
  });

  it("creates, validates, trims, and persists a book", async () => {
    const response = await postBook(
      jsonRequest("/api/books", "POST", {
        title: "  A Book of My Own  ",
        author: "  A. Writer  ",
        status: "reading",
        rating: 4,
      }),
    );
    assert.equal(response.status, 201);

    const book = await responseBody<Book>(response);
    assert.equal(book.id, 5);
    assert.equal(book.title, "A Book of My Own");
    assert.equal(book.author, "A. Writer");
    assert.equal(book.status, "reading");
    assert.equal(book.rating, 4);
    assert.ok(!Number.isNaN(Date.parse(book.addedAt)));

    const stored = await getBook(
      apiRequest(`${API_URL}/api/books/5`),
      bookContext("5"),
    );
    assert.deepEqual(await responseBody<Book>(stored), book);

    const list = await responseBody<Book[]>(await getBooks(apiRequest(`${API_URL}/api/books`)));
    assert.equal(list[0].id, book.id);
  });

  it("uses the default status and empty rating when omitted", async () => {
    const response = await postBook(
      jsonRequest("/api/books", "POST", {
        title: "Defaults",
        author: "A. Writer",
      }),
    );
    assert.equal(response.status, 201);

    const book = await responseBody<Book>(response);
    assert.equal(book.status, "want-to-read");
    assert.equal(book.rating, null);
  });

  it("rejects malformed JSON and invalid book fields", async () => {
    await assertError(await postBook(malformedRequest("/api/books")), 400);

    const invalidBodies: unknown[] = [
      null,
      [],
      { title: "Missing author" },
      { title: "Title", author: " " },
      { title: 42, author: "Author" },
      { title: "Title", author: "Author", status: "paused" },
      { title: "Title", author: "Author", rating: 0 },
      { title: "Title", author: "Author", rating: 2.5 },
      { title: "Title", author: "Author", id: 10 },
    ];

    for (const body of invalidBodies) {
      await assertError(
        await postBook(jsonRequest("/api/books", "POST", body)),
        400,
      );
    }

    const books = await responseBody<Book[]>(await getBooks(apiRequest(`${API_URL}/api/books`)));
    assert.equal(books.length, 4);
  });
});

describe("book item routes", () => {
  it("gets one book and distinguishes invalid ids from missing books", async () => {
    const response = await getBook(
      apiRequest(`${API_URL}/api/books/2`),
      bookContext("2"),
    );
    assert.equal(response.status, 200);
    assert.equal((await responseBody<Book>(response)).title, "Piranesi");

    for (const id of ["0", "-1", "1.5", "01", "not-a-number"]) {
      await assertError(
        await getBook(
          apiRequest(`${API_URL}/api/books/${id}`),
          bookContext(id),
        ),
        400,
      );
    }

    await assertError(
      await getBook(
        apiRequest(`${API_URL}/api/books/999`),
        bookContext("999"),
      ),
      404,
    );
  });

  it("updates only the supplied fields and persists the result", async () => {
    const before = await responseBody<Book>(
      await getBook(
        apiRequest(`${API_URL}/api/books/2`),
        bookContext("2"),
      ),
    );
    const response = await patchBook(
      jsonRequest("/api/books/2", "PATCH", {
        title: "  Piranesi (reread)  ",
        status: "finished",
        rating: 5,
      }),
      bookContext("2"),
    );
    assert.equal(response.status, 200);

    const updated = await responseBody<Book>(response);
    assert.equal(updated.title, "Piranesi (reread)");
    assert.equal(updated.author, before.author);
    assert.equal(updated.status, "finished");
    assert.equal(updated.rating, 5);
    assert.equal(updated.addedAt, before.addedAt);

    const stored = await responseBody<Book>(
      await getBook(
        apiRequest(`${API_URL}/api/books/2`),
        bookContext("2"),
      ),
    );
    assert.deepEqual(stored, updated);
  });

  it("rejects invalid updates and updates to missing books", async () => {
    const invalidBodies: unknown[] = [
      {},
      { title: " " },
      { status: "paused" },
      { rating: 6 },
      { addedAt: "2026-01-01" },
    ];

    for (const body of invalidBodies) {
      await assertError(
        await patchBook(
          jsonRequest("/api/books/2", "PATCH", body),
          bookContext("2"),
        ),
        400,
      );
    }

    await assertError(
      await patchBook(malformedRequest("/api/books/2", "PATCH"), bookContext("2")),
      400,
    );
    await assertError(
      await patchBook(
        jsonRequest("/api/books/999", "PATCH", { status: "reading" }),
        bookContext("999"),
      ),
      404,
    );
  });

  it("deletes a book and its notes without reusing its id", async () => {
    const created = await responseBody<Book>(
      await postBook(
        jsonRequest("/api/books", "POST", {
          title: "Temporary",
          author: "A. Writer",
        }),
      ),
    );

    const deleted = await deleteBook(
      apiRequest(`${API_URL}/api/books/${created.id}`, { method: "DELETE" }),
      bookContext(String(created.id)),
    );
    assert.equal(deleted.status, 204);
    assert.equal(await deleted.text(), "");

    await assertError(
      await getBook(
        apiRequest(`${API_URL}/api/books/${created.id}`),
        bookContext(String(created.id)),
      ),
      404,
    );
    await assertError(
      await deleteBook(
        apiRequest(`${API_URL}/api/books/${created.id}`, { method: "DELETE" }),
        bookContext(String(created.id)),
      ),
      404,
    );

    const next = await responseBody<Book>(
      await postBook(
        jsonRequest("/api/books", "POST", {
          title: "Next",
          author: "A. Writer",
        }),
      ),
    );
    assert.equal(next.id, created.id + 1);

    const removeSeeded = await deleteBook(
      apiRequest(`${API_URL}/api/books/1`, { method: "DELETE" }),
      bookContext("1"),
    );
    assert.equal(removeSeeded.status, 204);
    const notes = await responseBody<Note[]>(
      await getNotes(apiRequest(`${API_URL}/api/notes`)),
    );
    assert.ok(notes.every((note) => note.bookId !== 1));
  });
});

describe("notes collection routes", () => {
  it("lists all notes or only the notes for one book", async () => {
    const all = await getNotes(apiRequest(`${API_URL}/api/notes`));
    assert.equal(all.status, 200);
    assert.equal((await responseBody<Note[]>(all)).length, 3);

    const filtered = await getNotes(
      apiRequest(`${API_URL}/api/notes?bookId=1`),
    );
    assert.equal(filtered.status, 200);
    const notes = await responseBody<Note[]>(filtered);
    assert.equal(notes.length, 2);
    assert.ok(notes.every((note) => note.bookId === 1));

    await assertError(
      await getNotes(apiRequest(`${API_URL}/api/notes?bookId=bad`)),
      400,
    );
    await assertError(
      await getNotes(apiRequest(`${API_URL}/api/notes?bookId=999`)),
      404,
    );
  });

  it("creates a note, applies the empty-page default, and persists it", async () => {
    const response = await postNote(
      jsonRequest("/api/notes", "POST", {
        bookId: 2,
        body: "  Remember the halls.  ",
        page: 84,
      }),
    );
    assert.equal(response.status, 201);

    const note = await responseBody<Note>(response);
    assert.equal(note.id, 4);
    assert.equal(note.body, "Remember the halls.");
    assert.equal(note.page, 84);
    assert.ok(!Number.isNaN(Date.parse(note.createdAt)));

    const stored = await getNote(
      apiRequest(`${API_URL}/api/notes/4`),
      noteContext("4"),
    );
    assert.deepEqual(await responseBody<Note>(stored), note);

    const withoutPage = await postNote(
      jsonRequest("/api/notes", "POST", {
        bookId: 2,
        body: "No page for this one.",
      }),
    );
    assert.equal(withoutPage.status, 201);
    assert.equal((await responseBody<Note>(withoutPage)).page, null);

    const filtered = await responseBody<Note[]>(
      await getNotes(apiRequest(`${API_URL}/api/notes?bookId=2`)),
    );
    assert.equal(filtered.length, 3);
  });

  it("rejects invalid notes and notes for missing books", async () => {
    await assertError(await postNote(malformedRequest("/api/notes")), 400);

    const invalidBodies: unknown[] = [
      null,
      [],
      { body: "Missing book id" },
      { bookId: "2", body: "Wrong id type" },
      { bookId: 2 },
      { bookId: 2, body: " " },
      { bookId: 2, body: "Note", page: 0 },
      { bookId: 2, body: "Note", page: 1.5 },
      { bookId: 2, body: "Note", page: "12" },
      { bookId: 2, body: "Note", id: 10 },
    ];

    for (const body of invalidBodies) {
      await assertError(
        await postNote(jsonRequest("/api/notes", "POST", body)),
        400,
      );
    }

    await assertError(
      await postNote(
        jsonRequest("/api/notes", "POST", { bookId: 999, body: "Note" }),
      ),
      404,
    );
  });
});

describe("note item routes", () => {
  it("gets one note and handles invalid or missing ids", async () => {
    const response = await getNote(
      apiRequest(`${API_URL}/api/notes/1`),
      noteContext("1"),
    );
    assert.equal(response.status, 200);
    assert.equal((await responseBody<Note>(response)).bookId, 1);

    for (const id of ["0", "-1", "1.5", "01", "not-a-number"]) {
      await assertError(
        await getNote(
          apiRequest(`${API_URL}/api/notes/${id}`),
          noteContext(id),
        ),
        400,
      );
    }

    await assertError(
      await getNote(
        apiRequest(`${API_URL}/api/notes/999`),
        noteContext("999"),
      ),
      404,
    );
  });

  it("updates note text and clears its page", async () => {
    const before = await responseBody<Note>(
      await getNote(
        apiRequest(`${API_URL}/api/notes/1`),
        noteContext("1"),
      ),
    );
    const response = await patchNote(
      jsonRequest("/api/notes/1", "PATCH", {
        body: "  Updated thought.  ",
        page: null,
      }),
      noteContext("1"),
    );
    assert.equal(response.status, 200);

    const updated = await responseBody<Note>(response);
    assert.equal(updated.body, "Updated thought.");
    assert.equal(updated.page, null);
    assert.equal(updated.bookId, before.bookId);
    assert.equal(updated.createdAt, before.createdAt);

    const stored = await responseBody<Note>(
      await getNote(
        apiRequest(`${API_URL}/api/notes/1`),
        noteContext("1"),
      ),
    );
    assert.deepEqual(stored, updated);
  });

  it("rejects invalid updates and updates to missing notes", async () => {
    const invalidBodies: unknown[] = [
      {},
      { body: " " },
      { page: -2 },
      { bookId: 2 },
    ];

    for (const body of invalidBodies) {
      await assertError(
        await patchNote(
          jsonRequest("/api/notes/1", "PATCH", body),
          noteContext("1"),
        ),
        400,
      );
    }

    await assertError(
      await patchNote(malformedRequest("/api/notes/1", "PATCH"), noteContext("1")),
      400,
    );
    await assertError(
      await patchNote(
        jsonRequest("/api/notes/999", "PATCH", { body: "Missing" }),
        noteContext("999"),
      ),
      404,
    );
  });

  it("deletes a note and then reports it as missing", async () => {
    const response = await deleteNote(
      apiRequest(`${API_URL}/api/notes/1`, { method: "DELETE" }),
      noteContext("1"),
    );
    assert.equal(response.status, 204);
    assert.equal(await response.text(), "");

    await assertError(
      await getNote(
        apiRequest(`${API_URL}/api/notes/1`),
        noteContext("1"),
      ),
      404,
    );
    await assertError(
      await deleteNote(
        apiRequest(`${API_URL}/api/notes/1`, { method: "DELETE" }),
        noteContext("1"),
      ),
      404,
    );

    const notes = await responseBody<Note[]>(
      await getNotes(apiRequest(`${API_URL}/api/notes`)),
    );
    assert.equal(notes.length, 2);
  });
});
