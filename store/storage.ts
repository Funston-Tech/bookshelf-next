import type { Book, Library, Note } from "./schema";

/**
 * The only place in the app that touches persistence.
 *
 * Persistence here means `localStorage`: one key, one JSON blob, in whichever
 * browser the reader happened to be using. Nothing is sent anywhere.
 */

export const STORAGE_KEY = "bookshelf.library.v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

/** Reads the stored library, or null if there is nothing usable to read. */
export function readLibrary(): Library | null {
  if (!isBrowser()) return null;

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    return parseLibrary(JSON.parse(raw));
  } catch {
    // Corrupt or hand-edited storage. There is no other copy of this data, so
    // the only thing left to do is start over.
    return null;
  }
}

export function writeLibrary(library: Library): void {
  if (!isBrowser()) return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
  } catch {
    // Quota exceeded, or storage disabled in this browser. The app keeps
    // working for this session and loses everything on reload.
  }
}

export function clearLibrary(): void {
  if (!isBrowser()) return;
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Storage is untrusted — it may have been written by an older version of the
 * app. Rows that do not look right are dropped rather than repaired.
 */
export function parseLibrary(value: unknown): Library {
  const source = (value ?? {}) as Record<string, unknown>;
  const rows = (input: unknown) => (Array.isArray(input) ? input : []);

  return {
    books: rows(source.books).flatMap((row: Record<string, unknown>) =>
      typeof row?.id === "number" &&
      typeof row.title === "string" &&
      typeof row.author === "string"
        ? [
            {
              id: row.id,
              title: row.title,
              author: row.author,
              status: typeof row.status === "string" ? row.status : "want-to-read",
              rating: typeof row.rating === "number" ? row.rating : null,
              addedAt: typeof row.addedAt === "string" ? row.addedAt : "",
            } satisfies Book,
          ]
        : [],
    ),
    notes: rows(source.notes).flatMap((row: Record<string, unknown>) =>
      typeof row?.id === "number" &&
      typeof row.bookId === "number" &&
      typeof row.body === "string"
        ? [
            {
              id: row.id,
              bookId: row.bookId,
              body: row.body,
              page: typeof row.page === "number" ? row.page : null,
              createdAt: typeof row.createdAt === "string" ? row.createdAt : "",
            } satisfies Note,
          ]
        : [],
    ),
  };
}
