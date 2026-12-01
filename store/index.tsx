"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import * as library from "./library";
import type { Book, Note } from "./schema";
import { createLibraryStore } from "./store";

export type { Book, Library, Note } from "./schema";
export { STATUSES, STATUS_LABELS, isStatus } from "./schema";

/**
 * The public surface of the data layer.
 *
 * Pages call these functions and never touch storage themselves. Reads are
 * plain arrays, writes go through `store/library.ts` and end up back in
 * `localStorage`.
 */
export type LibraryApi = {
  books: Book[];
  getBook: (id: number) => Book | null;
  notesFor: (bookId: number) => Note[];
  addBook: (input: { title: string; author: string; status: string }) => void;
  addNote: (input: { bookId: number; body: string; page: number | null }) => void;
  setStatus: (id: number, status: string) => void;
};

const LibraryContext = createContext<LibraryApi | null>(null);

export function useLibrary(): LibraryApi {
  const api = useContext(LibraryContext);
  if (!api) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return api;
}

export function LibraryProvider({
  children,
  userId,
}: {
  children: React.ReactNode;
  userId: string;
}) {
  const store = useMemo(() => createLibraryStore(userId), [userId]);
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );

  const api = useMemo<LibraryApi | null>(() => {
    if (!state) return null;

    return {
      books: library.listBooks(state),
      getBook: (id) => library.getBook(state, id),
      notesFor: (bookId) => library.listNotes(state, bookId),
      addBook: (input) =>
        store.update((current) => library.createBook(current, input)),
      addNote: (input) =>
        store.update((current) => library.createNote(current, input)),
      setStatus: (id, status) =>
        store.update((current) =>
          library.updateBookStatus(current, id, status),
        ),
    };
  }, [state, store]);

  // The server render and the first client render both land here, so there is
  // no mismatch to reconcile — the shelf appears once storage has been read.
  if (!api) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <p className="text-sm text-gray-500">Loading your shelf…</p>
      </main>
    );
  }

  return (
    <LibraryContext.Provider value={api}>{children}</LibraryContext.Provider>
  );
}
