export const STATUSES = ["want-to-read", "reading", "finished"] as const;

export type Account = {
  id: number;
  email: string;
};

export type Status = (typeof STATUSES)[number];

export type Book = {
  id: number;
  title: string;
  author: string;
  status: Status;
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

export type Library = {
  books: Book[];
  notes: Note[];
};

export type CreateBookInput = Pick<Book, "title" | "author" | "status" | "rating">;
export type UpdateBookInput = Partial<CreateBookInput>;
export type CreateNoteInput = Pick<Note, "bookId" | "body" | "page">;
export type UpdateNoteInput = Partial<Pick<Note, "body" | "page">>;

export const STATUS_LABELS: Record<Status, string> = {
  "want-to-read": "Want to read",
  reading: "Reading",
  finished: "Finished",
};

export function isStatus(value: unknown): value is Status {
  return (
    typeof value === "string" &&
    (STATUSES as readonly string[]).includes(value)
  );
}

export function emptyLibrary(): Library {
  return { books: [], notes: [] };
}
