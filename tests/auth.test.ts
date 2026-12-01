import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as signIn } from "@/app/api/auth/signin/route";
import { POST as signOut } from "@/app/api/auth/signout/route";
import { POST as signUp } from "@/app/api/auth/signup/route";
import {
  DELETE as deleteBook,
  GET as getBook,
  PATCH as patchBook,
} from "@/app/api/books/[id]/route";
import { GET as getBooks, POST as postBook } from "@/app/api/books/route";
import {
  DELETE as deleteNote,
  GET as getNote,
  PATCH as patchNote,
} from "@/app/api/notes/[id]/route";
import { GET as getNotes, POST as postNote } from "@/app/api/notes/route";
import type { Account, Book, Note } from "@/store/schema";
import { resetStore } from "@/store/store";

const API_URL = "http://localhost:3000";
const PASSWORD = "synthetic-password";

type Client = { cookie: string };

function client(): Client {
  return { cookie: "" };
}

function request(
  session: Client,
  path: string,
  method = "GET",
  body?: unknown,
): Request {
  const headers = new Headers();
  if (session.cookie) headers.set("Cookie", session.cookie);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  return new Request(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function captureCookie(session: Client, response: Response): string {
  const header = response.headers.get("set-cookie");
  assert.ok(header);
  session.cookie = header.split(";", 1)[0];
  return header;
}

async function body<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

async function assertError(response: Response, status: number): Promise<void> {
  assert.equal(response.status, status);
  const payload = await body<{ error?: unknown }>(response);
  assert.ok(typeof payload.error === "string" && payload.error.length > 0);
}

async function register(
  session: Client,
  email: string,
  password = PASSWORD,
): Promise<Response> {
  const response = await signUp(
    request(session, "/api/auth/signup", "POST", { email, password }),
  );
  if (response.status === 201) captureCookie(session, response);
  return response;
}

function bookContext(id: number) {
  return { params: Promise.resolve({ id: String(id) }) };
}

function noteContext(id: number) {
  return { params: Promise.resolve({ id: String(id) }) };
}

beforeEach(() => {
  resetStore();
});

describe("account authentication", () => {
  it("signs up, normalizes email, and uses an opaque HttpOnly cookie", async () => {
    const session = client();
    const response = await register(session, " Reader@Example.TEST ");
    assert.equal(response.status, 201);
    const account = await body<Account & { password?: unknown }>(response);
    assert.deepEqual(account, { id: 1, email: "reader@example.test" });

    const cookie = response.headers.get("set-cookie")!;
    assert.match(cookie, /^bookshelf_session=[A-Za-z0-9_-]{43};/);
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
    assert.match(cookie, /Path=\//i);
    assert.match(cookie, /Max-Age=604800/i);
    assert.ok(!cookie.includes(account.email));

    const current = await me(request(session, "/api/auth/me"));
    assert.deepEqual(await body<Account>(current), account);
    await assertError(await me(request(client(), "/api/auth/me")), 401);
  });

  it("validates sign-up fields and rejects duplicate normalized emails", async () => {
    const session = client();
    await register(session, "reader@example.test");
    await assertError(
      await register(client(), "READER@example.test"),
      409,
    );

    const invalid = [
      null,
      [],
      { email: "not-an-email", password: PASSWORD },
      { email: "reader@example.test" },
      { email: "reader@example.test", password: "short" },
      { email: "reader@example.test", password: PASSWORD, admin: true },
    ];
    for (const input of invalid) {
      await assertError(
        await signUp(
          request(client(), "/api/auth/signup", "POST", input),
        ),
        400,
      );
    }
  });

  it("signs in with the correct password and rejects invalid credentials", async () => {
    const session = client();
    await register(session, "reader@example.test");

    await assertError(
      await signIn(
        request(client(), "/api/auth/signin", "POST", {
          email: "reader@example.test",
          password: "incorrect-password",
        }),
      ),
      401,
    );
    await assertError(
      await signIn(
        request(client(), "/api/auth/signin", "POST", {
          email: "missing@example.test",
          password: PASSWORD,
        }),
      ),
      401,
    );

    const another = client();
    const response = await signIn(
      request(another, "/api/auth/signin", "POST", {
        email: " READER@example.test ",
        password: PASSWORD,
      }),
    );
    assert.equal(response.status, 200);
    const cookie = captureCookie(another, response);
    assert.ok(!cookie.includes(session.cookie.split("=")[1]));
    assert.equal((await me(request(another, "/api/auth/me"))).status, 200);
  });

  it("revokes only the signed-out session and clears its cookie", async () => {
    const first = client();
    await register(first, "reader@example.test");
    const second = client();
    const signedIn = await signIn(
      request(second, "/api/auth/signin", "POST", {
        email: "reader@example.test",
        password: PASSWORD,
      }),
    );
    captureCookie(second, signedIn);

    const response = await signOut(
      request(first, "/api/auth/signout", "POST"),
    );
    assert.equal(response.status, 204);
    const cleared = response.headers.get("set-cookie")!;
    assert.match(cleared, /Max-Age=0/i);
    assert.match(cleared, /HttpOnly/i);

    await assertError(await me(request(first, "/api/auth/me")), 401);
    assert.equal((await me(request(second, "/api/auth/me"))).status, 200);
    await assertError(await me(request(client(), "/api/auth/me")), 401);
    assert.equal(
      (await signOut(request(client(), "/api/auth/signout", "POST"))).status,
      204,
    );
  });
});

describe("authentication and ownership on record routes", () => {
  it("rejects every book and note route when signed out", async () => {
    const session = client();
    const checks: Promise<Response>[] = [
      getBooks(request(session, "/api/books")),
      postBook(request(session, "/api/books", "POST", {})),
      getBook(request(session, "/api/books/1"), bookContext(1)),
      patchBook(
        request(session, "/api/books/1", "PATCH", { title: "Changed" }),
        bookContext(1),
      ),
      deleteBook(request(session, "/api/books/1", "DELETE"), bookContext(1)),
      getNotes(request(session, "/api/notes")),
      postNote(request(session, "/api/notes", "POST", {})),
      getNote(request(session, "/api/notes/1"), noteContext(1)),
      patchNote(
        request(session, "/api/notes/1", "PATCH", { body: "Changed" }),
        noteContext(1),
      ),
      deleteNote(request(session, "/api/notes/1", "DELETE"), noteContext(1)),
    ];
    for (const response of await Promise.all(checks)) {
      await assertError(response, 401);
    }
  });

  it("isolates reads and all mutations between two accounts", async () => {
    const alice = client();
    const bob = client();
    await register(alice, "alice@example.test");
    await register(bob, "bob@example.test");

    const aliceSeed = await body<Book[]>(
      await getBooks(request(alice, "/api/books")),
    );
    const bobSeed = await body<Book[]>(
      await getBooks(request(bob, "/api/books")),
    );
    assert.equal(aliceSeed.length, 4);
    assert.equal(bobSeed.length, 4);
    assert.ok(
      aliceSeed.every((book) =>
        bobSeed.every((other) => other.id !== book.id),
      ),
    );

    const createdResponse = await postBook(
      request(alice, "/api/books", "POST", {
        title: "Alice synthetic book",
        author: "Synthetic Author",
      }),
    );
    const created = await body<Book>(createdResponse);
    const noteResponse = await postNote(
      request(alice, "/api/notes", "POST", {
        bookId: created.id,
        body: "Alice synthetic note",
      }),
    );
    const note = await body<Note>(noteResponse);

    const bobBook = bobSeed[0];
    const aliceBookResponse = await getBook(
      request(alice, `/api/books/${bobBook.id}`),
      bookContext(bobBook.id),
    );
    await assertError(aliceBookResponse, 404);

    const crossAccountChecks: Promise<Response>[] = [
      patchBook(
        request(bob, `/api/books/${created.id}`, "PATCH", {
          title: "Cross-account edit",
        }),
        bookContext(created.id),
      ),
      deleteBook(
        request(bob, `/api/books/${created.id}`, "DELETE"),
        bookContext(created.id),
      ),
      postNote(
        request(bob, "/api/notes", "POST", {
          bookId: created.id,
          body: "Cross-account note",
        }),
      ),
      getNotes(request(bob, `/api/notes?bookId=${created.id}`)),
      getNote(
        request(bob, `/api/notes/${note.id}`),
        noteContext(note.id),
      ),
      patchNote(
        request(bob, `/api/notes/${note.id}`, "PATCH", {
          body: "Cross-account edit",
        }),
        noteContext(note.id),
      ),
      deleteNote(
        request(bob, `/api/notes/${note.id}`, "DELETE"),
        noteContext(note.id),
      ),
    ];
    for (const response of await Promise.all(crossAccountChecks)) {
      await assertError(response, 404);
    }

    const bobBooks = await body<Book[]>(
      await getBooks(request(bob, "/api/books")),
    );
    assert.ok(bobBooks.every((book) => book.id !== created.id));
    assert.ok(
      (await body<Note[]>(await getNotes(request(bob, "/api/notes")))).every(
        (item) => item.id !== note.id,
      ),
    );

    const stored = await body<Book>(
      await getBook(
        request(alice, `/api/books/${created.id}`),
        bookContext(created.id),
      ),
    );
    assert.equal(stored.title, "Alice synthetic book");
    assert.equal(
      (await getNote(
        request(alice, `/api/notes/${note.id}`),
        noteContext(note.id),
      )).status,
      200,
    );
  });

  it("rejects a tampered session token", async () => {
    const session = client();
    await register(session, "reader@example.test");
    session.cookie = `${session.cookie}tampered`;
    await assertError(
      await getBooks(request(session, "/api/books")),
      401,
    );
  });
});
