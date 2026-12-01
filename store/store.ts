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
  library: Library;
  nextBookId: number;
  nextNoteId: number;
};

const globalStore = globalThis as typeof globalThis & {
  __bookshelfStore?: StoreState;
};

function nextId(rows: { id: number }[]): number {
  return rows.reduce((highest, row) => Math.max(highest, row.id), 0) + 1;
}

function freshState(): StoreState {
  const seed = seedLibrary();
  return {
    library: seed,
    nextBookId: nextId(seed.books),
    nextNoteId: nextId(seed.notes),
  };
}

function state(): StoreState {
  globalStore.__bookshelfStore ??= freshState();
  return globalStore.__bookshelfStore;
}

export function listBooks(): Book[] {
  return library.listBooks(state().library);
}

export function getBook(id: number): Book | null {
  return library.getBook(state().library, id);
}

export function createBook(input: CreateBookInput): Book {
  const current = state();
  const id = current.nextBookId++;
  current.library = library.createBook(current.library, input, id);
  return library.getBook(current.library, id)!;
}

export function updateBook(id: number, input: UpdateBookInput): Book | null {
  const current = state();
  if (!library.getBook(current.library, id)) return null;
  current.library = library.updateBook(current.library, id, input);
  return library.getBook(current.library, id);
}

export function deleteBook(id: number): boolean {
  const current = state();
  if (!library.getBook(current.library, id)) return false;
  current.library = library.deleteBook(current.library, id);
  return true;
}

export function listNotes(bookId?: number): Note[] {
  return library.listNotes(state().library, bookId);
}

export function getNote(id: number): Note | null {
  return library.getNote(state().library, id);
}

export function createNote(input: CreateNoteInput): Note | null {
  const current = state();
  if (!library.getBook(current.library, input.bookId)) return null;
  const id = current.nextNoteId++;
  current.library = library.createNote(current.library, input, id);
  return library.getNote(current.library, id);
}

export function updateNote(id: number, input: UpdateNoteInput): Note | null {
  const current = state();
  if (!library.getNote(current.library, id)) return null;
  current.library = library.updateNote(current.library, id, input);
  return library.getNote(current.library, id);
}

export function deleteNote(id: number): boolean {
  const current = state();
  if (!library.getNote(current.library, id)) return false;
  current.library = library.deleteNote(current.library, id);
  return true;
}

export function resetStore(): void {
  globalStore.__bookshelfStore = freshState();
}
