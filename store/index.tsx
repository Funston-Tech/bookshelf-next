"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  createBook,
  createNote,
  fetchBooks,
  fetchNotes,
  updateBookStatus,
} from "./client";
import * as library from "./library";
import type { Book, Library, Note } from "./schema";

export type { Book, Library, Note } from "./schema";
export { STATUSES, STATUS_LABELS, isStatus } from "./schema";

export type LibraryApi = {
  books: Book[];
  getBook: (id: number) => Book | null;
  notesFor: (bookId: number) => Note[];
  addBook: (input: {
    title: string;
    author: string;
    status: string;
  }) => Promise<void>;
  addNote: (input: {
    bookId: number;
    body: string;
    page: number | null;
  }) => Promise<void>;
  setStatus: (id: number, status: string) => Promise<void>;
};

const LibraryContext = createContext<LibraryApi | null>(null);

export function useLibrary(): LibraryApi {
  const api = useContext(LibraryContext);
  if (!api) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return api;
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<Library | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([fetchBooks(), fetchNotes()])
      .then(([books, notes]) => {
        if (active) setSnapshot({ books, notes });
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const api = useMemo<LibraryApi | null>(() => {
    if (!snapshot) return null;

    return {
      books: library.listBooks(snapshot),
      getBook: (id) => library.getBook(snapshot, id),
      notesFor: (bookId) => library.listNotes(snapshot, bookId),
      addBook: async (input) => {
        const book = await createBook(input);
        setSnapshot((current) =>
          current ? { ...current, books: [book, ...current.books] } : current,
        );
      },
      addNote: async (input) => {
        const note = await createNote(input);
        setSnapshot((current) =>
          current ? { ...current, notes: [...current.notes, note] } : current,
        );
      },
      setStatus: async (id, status) => {
        const book = await updateBookStatus(id, status);
        setSnapshot((current) =>
          current
            ? {
                ...current,
                books: current.books.map((item) =>
                  item.id === id ? book : item,
                ),
              }
            : current,
        );
      },
    };
  }, [snapshot]);

  if (!api) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <p className="text-sm text-gray-500">
          {loadFailed
            ? "Your shelf could not be loaded. Reload the page to try again."
            : "Loading your shelf…"}
        </p>
      </main>
    );
  }

  return (
    <LibraryContext.Provider value={api}>{children}</LibraryContext.Provider>
  );
}
