import {
  handleRequest,
  HttpError,
  readJson,
  requireAccount,
} from "@/app/api/utils";
import { deleteNote, getNote, updateNote } from "@/store/store";
import { parseId, parseNoteUpdate } from "@/store/validation";

type NoteRouteContext = { params: Promise<{ id: string }> };

async function noteId(context: NoteRouteContext): Promise<number> {
  return parseId((await context.params).id, "Note");
}

function requireNote(accountId: number, id: number) {
  const note = getNote(accountId, id);
  if (!note) throw new HttpError(404, "Note not found.");
  return note;
}

export async function GET(
  request: Request,
  context: NoteRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const account = requireAccount(request);
    return Response.json(requireNote(account.id, await noteId(context)));
  });
}

export async function PATCH(
  request: Request,
  context: NoteRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const account = requireAccount(request);
    const id = await noteId(context);
    requireNote(account.id, id);
    const input = parseNoteUpdate(await readJson(request));
    return Response.json(updateNote(account.id, id, input));
  });
}

export async function DELETE(
  request: Request,
  context: NoteRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const account = requireAccount(request);
    const id = await noteId(context);
    if (!deleteNote(account.id, id)) {
      throw new HttpError(404, "Note not found.");
    }
    return new Response(null, { status: 204 });
  });
}
