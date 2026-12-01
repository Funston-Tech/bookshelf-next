import { HttpError } from "@/app/api/utils";
import {
  isStatus,
  type CreateBookInput,
  type CreateNoteInput,
  type Status,
  type UpdateBookInput,
  type UpdateNoteInput,
} from "./schema";

function fail(message: string): never {
  throw new HttpError(400, message);
}

function has(source: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(source, key);
}

function asObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return fail("Request body must be a JSON object.");
  }
  return value as Record<string, unknown>;
}

function checkKeys(source: Record<string, unknown>, allowed: string[]): void {
  for (const key of Object.keys(source)) {
    if (!allowed.includes(key)) fail(`Unknown field: ${key}.`);
  }
}

function text(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== "string") fail(`${field} must be a string.`);
  const trimmed = value.trim();
  if (!trimmed) fail(`${field} cannot be empty.`);
  if (trimmed.length > maxLength) {
    fail(`${field} must be ${maxLength} characters or fewer.`);
  }
  return trimmed;
}

function status(value: unknown): Status {
  if (!isStatus(value)) {
    fail("status must be want-to-read, reading, or finished.");
  }
  return value;
}

function rating(value: unknown): number | null {
  if (value === null) return null;
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 5
  ) {
    fail("rating must be null or an integer from 1 to 5.");
  }
  return value;
}

function positiveInteger(value: unknown, field: string): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1
  ) {
    fail(`${field} must be a positive integer.`);
  }
  return value;
}

function page(value: unknown): number | null {
  if (value === null) return null;
  return positiveInteger(value, "page");
}

function email(value: unknown): string {
  if (typeof value !== "string") fail("email must be a string.");
  const normalized = value.trim().toLowerCase();
  if (
    normalized.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
  ) {
    fail("email must be a valid email address.");
  }
  return normalized;
}

function password(value: unknown, minimumLength: number): string {
  if (typeof value !== "string") fail("password must be a string.");
  if (value.length < minimumLength) {
    fail(`password must be at least ${minimumLength} characters.`);
  }
  if (value.length > 128) fail("password must be 128 characters or fewer.");
  return value;
}

export function parseSignup(value: unknown): {
  email: string;
  password: string;
} {
  const source = asObject(value);
  checkKeys(source, ["email", "password"]);
  return { email: email(source.email), password: password(source.password, 8) };
}

export function parseSignin(value: unknown): {
  email: string;
  password: string;
} {
  const source = asObject(value);
  checkKeys(source, ["email", "password"]);
  return { email: email(source.email), password: password(source.password, 1) };
}

export function parseId(value: string, resource: string): number {
  if (!/^[1-9]\d*$/.test(value)) {
    fail(`${resource} id must be a positive integer.`);
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id)) {
    fail(`${resource} id must be a positive integer.`);
  }
  return id;
}

export function parseBookCreate(value: unknown): CreateBookInput {
  const source = asObject(value);
  checkKeys(source, ["title", "author", "status", "rating"]);

  return {
    title: text(source.title, "title", 200),
    author: text(source.author, "author", 200),
    status: has(source, "status") ? status(source.status) : "want-to-read",
    rating: has(source, "rating") ? rating(source.rating) : null,
  };
}

export function parseBookUpdate(value: unknown): UpdateBookInput {
  const source = asObject(value);
  checkKeys(source, ["title", "author", "status", "rating"]);
  const input: UpdateBookInput = {};

  if (has(source, "title")) input.title = text(source.title, "title", 200);
  if (has(source, "author")) input.author = text(source.author, "author", 200);
  if (has(source, "status")) input.status = status(source.status);
  if (has(source, "rating")) input.rating = rating(source.rating);

  if (Object.keys(input).length === 0) {
    fail("Provide at least one field to update.");
  }
  return input;
}

export function parseNoteCreate(value: unknown): CreateNoteInput {
  const source = asObject(value);
  checkKeys(source, ["bookId", "body", "page"]);

  return {
    bookId: positiveInteger(source.bookId, "bookId"),
    body: text(source.body, "body", 5000),
    page: has(source, "page") ? page(source.page) : null,
  };
}

export function parseNoteUpdate(value: unknown): UpdateNoteInput {
  const source = asObject(value);
  checkKeys(source, ["body", "page"]);
  const input: UpdateNoteInput = {};

  if (has(source, "body")) input.body = text(source.body, "body", 5000);
  if (has(source, "page")) input.page = page(source.page);

  if (Object.keys(input).length === 0) {
    fail("Provide at least one field to update.");
  }
  return input;
}
