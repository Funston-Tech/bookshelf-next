import { handleRequest, requireAccount } from "@/app/api/utils";

export async function GET(request: Request): Promise<Response> {
  return handleRequest(() => Response.json(requireAccount(request)));
}
