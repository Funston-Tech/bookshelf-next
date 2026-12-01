import { handleRequest, HttpError, readJson } from "@/app/api/utils";
import { deleteBook, getBook, updateBook } from "@/store/store";
import { parseBookUpdate, parseId } from "@/store/validation";

type BookRouteContext = { params: Promise<{ id: string }> };

async function bookId(context: BookRouteContext): Promise<number> {
  return parseId((await context.params).id, "Book");
}

function requireBook(id: number) {
  const book = getBook(id);
  if (!book) throw new HttpError(404, "Book not found.");
  return book;
}

export async function GET(
  _request: Request,
  context: BookRouteContext,
): Promise<Response> {
  return handleRequest(async () => Response.json(requireBook(await bookId(context))));
}

export async function PATCH(
  request: Request,
  context: BookRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const id = await bookId(context);
    requireBook(id);
    const input = parseBookUpdate(await readJson(request));
    return Response.json(updateBook(id, input));
  });
}

export async function DELETE(
  _request: Request,
  context: BookRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const id = await bookId(context);
    if (!deleteBook(id)) throw new HttpError(404, "Book not found.");
    return new Response(null, { status: 204 });
  });
}
