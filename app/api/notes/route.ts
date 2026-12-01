import { handleRequest, HttpError, readJson } from "@/app/api/utils";
import { createNote, getBook, listNotes } from "@/store/store";
import { parseId, parseNoteCreate } from "@/store/validation";

export async function GET(request: Request): Promise<Response> {
  return handleRequest(() => {
    const value = new URL(request.url).searchParams.get("bookId");
    if (value === null) return Response.json(listNotes());

    const bookId = parseId(value, "Book");
    if (!getBook(bookId)) throw new HttpError(404, "Book not found.");
    return Response.json(listNotes(bookId));
  });
}

export async function POST(request: Request): Promise<Response> {
  return handleRequest(async () => {
    const input = parseNoteCreate(await readJson(request));
    const note = createNote(input);
    if (!note) throw new HttpError(404, "Book not found.");
    return Response.json(note, { status: 201 });
  });
}
