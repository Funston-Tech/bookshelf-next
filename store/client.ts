import type { Account, Book, Note } from "./schema";

export type Credentials = { email: string; password: string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    cache: "no-store",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // A failed request without a JSON body gets a status-based message below.
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : `Request failed (${response.status}).`;
    throw new Error(message);
  }

  return payload as T;
}

export function fetchAccount(): Promise<Account> {
  return request<Account>("/api/auth/me");
}

export function signUp(input: Credentials): Promise<Account> {
  return request<Account>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function signIn(input: Credentials): Promise<Account> {
  return request<Account>("/api/auth/signin", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function signOut(): Promise<void> {
  return request<void>("/api/auth/signout", { method: "POST" });
}

export function fetchBooks(): Promise<Book[]> {
  return request<Book[]>("/api/books");
}

export function fetchNotes(): Promise<Note[]> {
  return request<Note[]>("/api/notes");
}

export function createBook(input: {
  title: string;
  author: string;
  status: string;
}): Promise<Book> {
  return request<Book>("/api/books", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function createNote(input: {
  bookId: number;
  body: string;
  page: number | null;
}): Promise<Note> {
  return request<Note>("/api/notes", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateBookStatus(id: number, status: string): Promise<Book> {
  return request<Book>(`/api/books/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
