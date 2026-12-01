import {
  handleRequest,
  HttpError,
  readJson,
  setSessionCookie,
} from "@/app/api/utils";
import { createSession, registerAccount } from "@/store/auth";
import { initializeLibrary } from "@/store/store";
import { parseSignup } from "@/store/validation";

export async function POST(request: Request): Promise<Response> {
  return handleRequest(async () => {
    const input = parseSignup(await readJson(request));
    const account = await registerAccount(input.email, input.password);
    if (!account) {
      throw new HttpError(409, "An account with this email already exists.");
    }

    initializeLibrary(account.id);
    const session = createSession(account.id);
    const response = Response.json(account, { status: 201 });
    setSessionCookie(response, session.token);
    return response;
  });
}
