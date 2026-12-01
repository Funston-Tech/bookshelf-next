import {
  handleRequest,
  HttpError,
  readJson,
  setSessionCookie,
} from "@/app/api/utils";
import { authenticateAccount, createSession } from "@/store/auth";
import { parseSignin } from "@/store/validation";

export async function POST(request: Request): Promise<Response> {
  return handleRequest(async () => {
    const input = parseSignin(await readJson(request));
    const account = await authenticateAccount(input.email, input.password);
    if (!account) throw new HttpError(401, "Invalid email or password.");

    const session = createSession(account.id);
    const response = Response.json(account);
    setSessionCookie(response, session.token);
    return response;
  });
}
