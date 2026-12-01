import { clearSessionCookie, handleRequest } from "@/app/api/utils";
import { revokeSession, sessionToken } from "@/store/auth";

export async function POST(request: Request): Promise<Response> {
  return handleRequest(() => {
    revokeSession(sessionToken(request));
    const response = new Response(null, { status: 204 });
    clearSessionCookie(response);
    return response;
  });
}
