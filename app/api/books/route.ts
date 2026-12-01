import { handleRequest, readJson } from "@/app/api/utils";
import { createBook, listBooks } from "@/store/store";
import { parseBookCreate } from "@/store/validation";

export async function GET(): Promise<Response> {
  return handleRequest(() => Response.json(listBooks()));
}

export async function POST(request: Request): Promise<Response> {
  return handleRequest(async () => {
    const input = parseBookCreate(await readJson(request));
    return Response.json(createBook(input), { status: 201 });
  });
}
