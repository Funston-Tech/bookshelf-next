import { resetAuthStore } from "./auth";
import * as library from "./library";
import type {
  Book,
  CreateBookInput,
  CreateNoteInput,
  Library,
  Note,
  UpdateBookInput,
  UpdateNoteInput,
} from "./schema";
import { seedLibrary } from "./seed";

type StoreState = {
  libraries: Map<number, Library>;
  nextBookId: number;
  nextNoteId: number;
};

const globalStore = globalThis as typeof globalThis & {
  __bookshelfStore?: StoreState;
};

function freshState(): StoreState {
  return { libraries: new Map(), nextBookId: 1, nextNoteId: 1 };
}

function state(): StoreState {
  globalStore.__bookshelfStore ??= freshState();
  return globalStore.__bookshelfStore;
}

export function initializeLibrary(accountId: number): void {
  const current = state();
  if (current.libraries.has(accountId)) return;

  const seed = seedLibrary();
  const bookIds = new Map<number, number>();
  const books = seed.books.map((book) => {
    const id = current.nextBookId++;
    bookIds.set(book.id, id);
    return { ...book, id };
  });
  const notes = seed.notes.map((note) => ({
    ...note,
    id: current.nextNoteId++,
    bookId: bookIds.get(note.bookId)!,
  }));
  current.libraries.set(accountId, { books, notes });
}

function accountLibrary(accountId: number): Library {
  initializeLibrary(accountId);
  return state().libraries.get(accountId)!;
}

function replaceLibrary(accountId: number, next: Library): void {
  state().libraries.set(accountId, next);
}

export function listBooks(accountId: number): Book[] {
  return library.listBooks(accountLibrary(accountId));
}

export function getBook(accountId: number, id: number): Book | null {
  return library.getBook(accountLibrary(accountId), id);
}

export function createBook(accountId: number, input: CreateBookInput): Book {
  const currentLibrary = accountLibrary(accountId);
  const current = state();
  const id = current.nextBookId++;
  replaceLibrary(
    accountId,
    library.createBook(currentLibrary, input, id),
  );
  return library.getBook(accountLibrary(accountId), id)!;
}

export function updateBook(
  accountId: number,
  id: number,
  input: UpdateBookInput,
): Book | null {
  if (!getBook(accountId, id)) return null;
  replaceLibrary(
    accountId,
    library.updateBook(accountLibrary(accountId), id, input),
  );
  return getBook(accountId, id);
}

export function deleteBook(accountId: number, id: number): boolean {
  if (!getBook(accountId, id)) return false;
  replaceLibrary(accountId, library.deleteBook(accountLibrary(accountId), id));
  return true;
}

export function listNotes(accountId: number, bookId?: number): Note[] {
  return library.listNotes(accountLibrary(accountId), bookId);
}

export function getNote(accountId: number, id: number): Note | null {
  return library.getNote(accountLibrary(accountId), id);
}

export function createNote(
  accountId: number,
  input: CreateNoteInput,
): Note | null {
  const current = state();
  if (!getBook(accountId, input.bookId)) return null;
  const id = current.nextNoteId++;
  replaceLibrary(
    accountId,
    library.createNote(accountLibrary(accountId), input, id),
  );
  return getNote(accountId, id);
}

export function updateNote(
  accountId: number,
  id: number,
  input: UpdateNoteInput,
): Note | null {
  if (!getNote(accountId, id)) return null;
  replaceLibrary(
    accountId,
    library.updateNote(accountLibrary(accountId), id, input),
  );
  return getNote(accountId, id);
}

export function deleteNote(accountId: number, id: number): boolean {
  if (!getNote(accountId, id)) return false;
  replaceLibrary(accountId, library.deleteNote(accountLibrary(accountId), id));
  return true;
}

export function resetStore(): void {
  globalStore.__bookshelfStore = freshState();
  resetAuthStore();
}
