import type { Library } from "./schema";
import { seedLibrary } from "./seed";
import { readLibrary, writeLibrary } from "./storage";

/**
 * A user's library as an external store, in the shape `useSyncExternalStore`
 * wants: one snapshot, a set of listeners, and a mutation that replaces the
 * snapshot and writes it back to the browser. Each store is bound to one user.
 *
 * `null` means "not read yet". Browser storage does not exist during the server
 * render, so the server snapshot is always null and the real one arrives when a
 * component subscribes.
 */

export function createLibraryStore(userId: string) {
  let snapshot: Library | null = null;
  const listeners = new Set<() => void>();

  function emit(): void {
    for (const listener of listeners) listener();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);

    // The first subscriber loads only this user's library. React re-reads the
    // snapshot straight after subscribing, so there is nothing to notify.
    if (snapshot === null) {
      snapshot = readLibrary(userId) ?? seedLibrary();
      writeLibrary(userId, snapshot);
    }

    return () => {
      listeners.delete(listener);
    };
  }

  function getSnapshot(): Library | null {
    return snapshot;
  }

  function getServerSnapshot(): Library | null {
    return null;
  }

  /** Applies a change, persists the result, and tells React about it. */
  function update(change: (library: Library) => Library): void {
    if (snapshot === null) return;

    snapshot = change(snapshot);
    writeLibrary(userId, snapshot);
    emit();
  }

  return { subscribe, getSnapshot, getServerSnapshot, update };
}
