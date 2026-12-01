import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import type { Account } from "./schema";

export const SESSION_COOKIE = "bookshelf_session";
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

const HASH_LENGTH = 64;
const SALT_LENGTH = 16;
const DUMMY_SALT = "bookshelf-sign-in-timing-salt";

type AccountRecord = Account & {
  passwordSalt: string;
  passwordHash: string;
};

type Session = {
  accountId: number;
  expiresAt: number;
};

type AuthState = {
  accounts: AccountRecord[];
  sessions: Map<string, Session>;
  nextAccountId: number;
};

const globalAuth = globalThis as typeof globalThis & {
  __bookshelfAuth?: AuthState;
};

function freshState(): AuthState {
  return { accounts: [], sessions: new Map(), nextAccountId: 1 };
}

function state(): AuthState {
  globalAuth.__bookshelfAuth ??= freshState();
  return globalAuth.__bookshelfAuth;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function publicAccount(account: AccountRecord): Account {
  return { id: account.id, email: account.email };
}

function deriveHash(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, HASH_LENGTH, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

function sessionKey(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

export async function registerAccount(
  email: string,
  password: string,
): Promise<Account | null> {
  const current = state();
  const normalizedEmail = normalizeEmail(email);
  if (current.accounts.some((account) => account.email === normalizedEmail)) {
    return null;
  }

  const passwordSalt = randomBytes(SALT_LENGTH).toString("base64");
  const passwordHash = await deriveHash(password, passwordSalt);
  // Hashing is asynchronous, so check again before committing the account.
  if (current.accounts.some((account) => account.email === normalizedEmail)) {
    return null;
  }
  const account: AccountRecord = {
    id: current.nextAccountId++,
    email: normalizedEmail,
    passwordSalt,
    passwordHash: passwordHash.toString("base64"),
  };
  current.accounts.push(account);
  return publicAccount(account);
}

export async function authenticateAccount(
  email: string,
  password: string,
): Promise<Account | null> {
  const normalizedEmail = normalizeEmail(email);
  const account = state().accounts.find(
    (candidate) => candidate.email === normalizedEmail,
  );

  if (!account) {
    // Keep a missing-account attempt on the same password-hashing path.
    await deriveHash(password, DUMMY_SALT);
    return null;
  }

  const candidate = await deriveHash(password, account.passwordSalt);
  const expected = Buffer.from(account.passwordHash, "base64");
  if (
    candidate.length !== expected.length ||
    !timingSafeEqual(candidate, expected)
  ) {
    return null;
  }
  return publicAccount(account);
}

export function createSession(accountId: number): {
  token: string;
  expiresAt: Date;
} {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);
  state().sessions.set(sessionKey(token), {
    accountId,
    expiresAt: expiresAt.getTime(),
  });
  return { token, expiresAt };
}

export function sessionToken(request: Request): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === SESSION_COOKIE) {
      return part.slice(separator + 1).trim() || null;
    }
  }
  return null;
}

export function accountForSession(token: string | null): Account | null {
  if (!token) return null;

  const current = state();
  const key = sessionKey(token);
  const session = current.sessions.get(key);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    current.sessions.delete(key);
    return null;
  }

  const account = current.accounts.find(
    (candidate) => candidate.id === session.accountId,
  );
  return account ? publicAccount(account) : null;
}

export function revokeSession(token: string | null): void {
  if (token) state().sessions.delete(sessionKey(token));
}

export function resetAuthStore(): void {
  globalAuth.__bookshelfAuth = freshState();
}
