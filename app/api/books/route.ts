import { handleRequest, readJson, requireAccount } from "@/app/api/utils";
import { createBook, listBooks } from "@/store/store";
import { parseBookCreate } from "@/store/validation";

export async function GET(request: Request): Promise<Response> {
  return handleRequest(() => {
    const account = requireAccount(request);
    return Response.json(listBooks(account.id));
  });
}

export async function POST(request: Request): Promise<Response> {
  return handleRequest(async () => {
    const account = requireAccount(request);
    const input = parseBookCreate(await readJson(request));
    return Response.json(createBook(account.id, input), { status: 201 });
  });
}
