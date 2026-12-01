import { handleRequest, HttpError, readJson } from "@/app/api/utils";
import { deleteNote, getNote, updateNote } from "@/store/store";
import { parseId, parseNoteUpdate } from "@/store/validation";

type NoteRouteContext = { params: Promise<{ id: string }> };

async function noteId(context: NoteRouteContext): Promise<number> {
  return parseId((await context.params).id, "Note");
}

function requireNote(id: number) {
  const note = getNote(id);
  if (!note) throw new HttpError(404, "Note not found.");
  return note;
}

export async function GET(
  _request: Request,
  context: NoteRouteContext,
): Promise<Response> {
  return handleRequest(async () => Response.json(requireNote(await noteId(context))));
}

export async function PATCH(
  request: Request,
  context: NoteRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const id = await noteId(context);
    requireNote(id);
    const input = parseNoteUpdate(await readJson(request));
    return Response.json(updateNote(id, input));
  });
}

export async function DELETE(
  _request: Request,
  context: NoteRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const id = await noteId(context);
    if (!deleteNote(id)) throw new HttpError(404, "Note not found.");
    return new Response(null, { status: 204 });
  });
}
