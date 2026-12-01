"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { STATUSES, useLibrary } from "@/store";

export default function BookPage() {
  const params = useParams<{ id: string }>();
  const bookId = Number(params.id);

  const { getBook, notesFor, addNote, setStatus } = useLibrary();
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const book = getBook(bookId);
  if (!book) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <Link href="/" className="text-sm underline">
          Back
        </Link>
        <p className="mt-6 text-sm text-gray-500">That book is not on the shelf.</p>
      </main>
    );
  }

  const bookNotes = notesFor(book.id);

  async function onAddNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);
    const body = String(data.get("body") ?? "").trim();
    const pageValue = data.get("page");
    const page = pageValue ? Number(pageValue) : null;

    if (!body) {
      setError("Note text is required.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await addNote({ bookId, body, page });
      form.reset();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "The note could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function onSetStatus(event: React.ChangeEvent<HTMLSelectElement>) {
    setIsUpdatingStatus(true);
    setError(null);
    try {
      await setStatus(bookId, event.target.value);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "The status could not be saved.",
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" className="text-sm underline">
        Back
      </Link>

      <h1 className="mt-6 text-2xl font-semibold">{book.title}</h1>
      <p className="text-gray-500">{book.author}</p>

      <div className="mt-6 flex items-center gap-2">
        <select
          value={book.status}
          onChange={onSetStatus}
          disabled={isUpdatingStatus}
          className="rounded border border-gray-300 px-2 py-1 text-sm"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <h2 className="mt-10 text-lg font-medium">Notes</h2>
      {bookNotes.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">No notes yet.</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {bookNotes.map((note) => (
            <li key={note.id} className="text-sm">
              {note.page ? (
                <span className="text-gray-500">p.{note.page} — </span>
              ) : null}
              {note.body}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onAddNote} className="mt-6 space-y-2">
        <textarea
          name="body"
          rows={3}
          placeholder="Add a note"
          required
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
        />
        <div className="flex items-center gap-2">
          <input
            type="number"
            name="page"
            placeholder="Page"
            min={1}
            step={1}
            className="w-24 rounded border border-gray-300 px-2 py-1 text-sm"
          />
          <button
            type="submit"
            disabled={isSaving}
            className="text-sm underline disabled:text-gray-400"
          >
            {isSaving ? "Saving…" : "Save note"}
          </button>
        </div>
      </form>
    </main>
  );
}
