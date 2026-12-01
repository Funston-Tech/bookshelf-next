import type { Library, Book, Note } from "./schema";

/**
 * Every change the app can make to the library, as pure functions: they take a
 * library and return a new one. Nothing here reads or writes storage — that is
 * `store/storage.ts` — and nothing here knows about React.
 */

function nextId(rows: { id: number }[]): number {
  return rows.reduce((highest, row) => Math.max(highest, row.id), 0) + 1;
}

export function listBooks(library: Library): Book[] {
  return [...library.books].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export function getBook(library: Library, id: number): Book | null {
  return library.books.find((book) => book.id === id) ?? null;
}

export function listNotes(library: Library, bookId: number): Note[] {
  return library.notes
    .filter((note) => note.bookId === bookId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function createBook(
  library: Library,
  input: { title: string; author: string; status: string },
): Library {
  const book: Book = {
    id: nextId(library.books),
    title: input.title,
    author: input.author,
    status: input.status,
    rating: null,
    addedAt: new Date().toISOString(),
  };

  return { ...library, books: [...library.books, book] };
}

export function createNote(
  library: Library,
  input: { bookId: number; body: string; page: number | null },
): Library {
  const note: Note = {
    id: nextId(library.notes),
    bookId: input.bookId,
    body: input.body,
    page: input.page,
    createdAt: new Date().toISOString(),
  };

  return { ...library, notes: [...library.notes, note] };
}

export function updateBookStatus(
  library: Library,
  id: number,
  status: string,
): Library {
  return {
    ...library,
    books: library.books.map((book) =>
      book.id === id ? { ...book, status } : book,
    ),
  };
}
