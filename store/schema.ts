/**
 * The shapes held in browser storage. There is no server and no database, so
 * this file is the whole schema — plain objects, serialised to JSON.
 */

export const STATUSES = ["want-to-read", "reading", "finished"] as const;

export type Status = (typeof STATUSES)[number];

export type Book = {
  id: number;
  title: string;
  author: string;
  status: string;
  rating: number | null;
  addedAt: string;
};

export type Note = {
  id: number;
  bookId: number;
  body: string;
  page: number | null;
  createdAt: string;
};

/** Everything the app knows, all of it in one object. */
export type Library = {
  books: Book[];
  notes: Note[];
};

export const STATUS_LABELS: Record<string, string> = {
  "want-to-read": "Want to read",
  reading: "Reading",
  finished: "Finished",
};

export function isStatus(value: string): value is Status {
  return (STATUSES as readonly string[]).includes(value);
}

export function emptyLibrary(): Library {
  return { books: [], notes: [] };
}
