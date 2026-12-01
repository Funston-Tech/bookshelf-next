import type {
  Book,
  CreateBookInput,
  CreateNoteInput,
  Library,
  Note,
  UpdateBookInput,
  UpdateNoteInput,
} from "./schema";

function nextId(rows: { id: number }[]): number {
  return rows.reduce((highest, row) => Math.max(highest, row.id), 0) + 1;
}

export function listBooks(library: Library): Book[] {
  return [...library.books].sort(
    (a, b) => b.addedAt.localeCompare(a.addedAt) || b.id - a.id,
  );
}

export function getBook(library: Library, id: number): Book | null {
  return library.books.find((book) => book.id === id) ?? null;
}

export function getNote(library: Library, id: number): Note | null {
  return library.notes.find((note) => note.id === id) ?? null;
}

export function listNotes(library: Library, bookId?: number): Note[] {
  return library.notes
    .filter((note) => bookId === undefined || note.bookId === bookId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id);
}

export function createBook(
  library: Library,
  input: CreateBookInput,
  id = nextId(library.books),
): Library {
  const book: Book = {
    id,
    ...input,
    addedAt: new Date().toISOString(),
  };

  return { ...library, books: [...library.books, book] };
}

export function updateBook(
  library: Library,
  id: number,
  input: UpdateBookInput,
): Library {
  return {
    ...library,
    books: library.books.map((book) =>
      book.id === id ? { ...book, ...input } : book,
    ),
  };
}

export function deleteBook(library: Library, id: number): Library {
  return {
    books: library.books.filter((book) => book.id !== id),
    notes: library.notes.filter((note) => note.bookId !== id),
  };
}

export function createNote(
  library: Library,
  input: CreateNoteInput,
  id = nextId(library.notes),
): Library {
  const note: Note = {
    id,
    ...input,
    createdAt: new Date().toISOString(),
  };

  return { ...library, notes: [...library.notes, note] };
}

export function updateNote(
  library: Library,
  id: number,
  input: UpdateNoteInput,
): Library {
  return {
    ...library,
    notes: library.notes.map((note) =>
      note.id === id ? { ...note, ...input } : note,
    ),
  };
}

export function deleteNote(library: Library, id: number): Library {
  return {
    ...library,
    notes: library.notes.filter((note) => note.id !== id),
  };
}
