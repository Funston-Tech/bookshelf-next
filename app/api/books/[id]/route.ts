import {
  handleRequest,
  HttpError,
  readJson,
  requireAccount,
} from "@/app/api/utils";
import { deleteBook, getBook, updateBook } from "@/store/store";
import { parseBookUpdate, parseId } from "@/store/validation";

type BookRouteContext = { params: Promise<{ id: string }> };

async function bookId(context: BookRouteContext): Promise<number> {
  return parseId((await context.params).id, "Book");
}

function requireBook(accountId: number, id: number) {
  const book = getBook(accountId, id);
  if (!book) throw new HttpError(404, "Book not found.");
  return book;
}

export async function GET(
  request: Request,
  context: BookRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const account = requireAccount(request);
    return Response.json(requireBook(account.id, await bookId(context)));
  });
}

export async function PATCH(
  request: Request,
  context: BookRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const account = requireAccount(request);
    const id = await bookId(context);
    requireBook(account.id, id);
    const input = parseBookUpdate(await readJson(request));
    return Response.json(updateBook(account.id, id, input));
  });
}

export async function DELETE(
  request: Request,
  context: BookRouteContext,
): Promise<Response> {
  return handleRequest(async () => {
    const account = requireAccount(request);
    const id = await bookId(context);
    if (!deleteBook(account.id, id)) {
      throw new HttpError(404, "Book not found.");
    }
    return new Response(null, { status: 204 });
  });
}
