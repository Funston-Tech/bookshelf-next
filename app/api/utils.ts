import {
  accountForSession,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  sessionToken,
} from "@/store/auth";
import type { Account } from "@/store/schema";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function requireAccount(request: Request): Account {
  const account = accountForSession(sessionToken(request));
  if (!account) throw new HttpError(401, "Sign in required.");
  return account;
}

export function setSessionCookie(response: Response, token: string): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}${secure}`,
  );
}

export function clearSessionCookie(response: Response): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`,
  );
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Request body must be valid JSON.");
  }
}

export async function handleRequest(
  handler: () => Response | Promise<Response>,
): Promise<Response> {
  try {
    const response = await handler();
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("API request failed", error);
    return Response.json(
      { error: "The request could not be completed." },
      { status: 500 },
    );
  }
}
