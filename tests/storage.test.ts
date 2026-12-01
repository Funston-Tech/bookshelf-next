import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import type { Library } from "../store/schema";
import {
  clearLibrary,
  libraryStorageKey,
  readLibrary,
  writeLibrary,
} from "../store/storage";
import { createLibraryStore } from "../store/store";

class MemoryStorage implements Storage {
  private values = new Map<string, string>();

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

let storage = new MemoryStorage();
let originalWindow: PropertyDescriptor | undefined;
let originalStorage: PropertyDescriptor | undefined;

beforeEach(() => {
  originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  storage = new MemoryStorage();

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {},
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
});

afterEach(() => {
  restoreGlobal("window", originalWindow);
  restoreGlobal("localStorage", originalStorage);
});

function restoreGlobal(key: string, descriptor: PropertyDescriptor | undefined) {
  if (descriptor) {
    Object.defineProperty(globalThis, key, descriptor);
  } else {
    Reflect.deleteProperty(globalThis, key);
  }
}

function libraryFor(title: string): Library {
  return {
    books: [
      {
        id: 1,
        title,
        author: "Test Author",
        status: "reading",
        rating: null,
        addedAt: "2026-07-22T09:00:00.000Z",
      },
    ],
    notes: [
      {
        id: 1,
        bookId: 1,
        body: `A note about ${title}`,
        page: 12,
        createdAt: "2026-07-22T10:00:00.000Z",
      },
    ],
  };
}

function openStore(userId: string) {
  const store = createLibraryStore(userId);
  const close = store.subscribe(() => {});
  return { store, close };
}

test("storage keys include the complete, encoded user ID", () => {
  assert.equal(
    libraryStorageKey("user/alice"),
    "bookshelf.library.v1.user%2Falice",
  );
  assert.notEqual(libraryStorageKey("user_alice"), libraryStorageKey("user_bob"));
  assert.throws(() => libraryStorageKey(""), /user ID/);
});

test("writes and clears affect only the selected user", () => {
  const aliceLibrary = libraryFor("Alice's book");
  const bobLibrary = libraryFor("Bob's book");

  writeLibrary("user_alice", aliceLibrary);
  writeLibrary("user_bob", bobLibrary);

  assert.deepEqual(readLibrary("user_alice"), aliceLibrary);
  assert.deepEqual(readLibrary("user_bob"), bobLibrary);
  assert.equal(storage.length, 2);

  clearLibrary("user_alice");

  assert.equal(readLibrary("user_alice"), null);
  assert.deepEqual(readLibrary("user_bob"), bobLibrary);
});

test("switching users restores each user's own books and notes", () => {
  const aliceLibrary = libraryFor("Alice's book");
  const bobLibrary = libraryFor("Bob's book");

  const alice = openStore("user_alice");
  alice.store.update(() => aliceLibrary);
  alice.close();

  const bob = openStore("user_bob");
  assert.equal(
    bob.store.getSnapshot()?.books.some((book) => book.title === "Alice's book"),
    false,
  );
  bob.store.update(() => bobLibrary);
  bob.close();

  const aliceAgain = openStore("user_alice");
  assert.deepEqual(aliceAgain.store.getSnapshot(), aliceLibrary);
  aliceAgain.close();

  const bobAgain = openStore("user_bob");
  assert.deepEqual(bobAgain.store.getSnapshot(), bobLibrary);
  bobAgain.close();
});
