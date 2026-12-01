import type { Library } from "./schema";
import { seedLibrary } from "./seed";
import { readLibrary, writeLibrary } from "./storage";

/**
 * The library as an external store, in the shape `useSyncExternalStore` wants:
 * one snapshot, a set of listeners, and a mutation that replaces the snapshot
 * and writes it back to the browser.
 *
 * `null` means "not read yet". Browser storage does not exist during the server
 * render, so the server snapshot is always null and the real one arrives when a
 * component subscribes.
 */

let snapshot: Library | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  // First subscriber loads the library. React re-reads the snapshot straight
  // after subscribing, so there is nothing to notify.
  if (snapshot === null) {
    snapshot = readLibrary() ?? seedLibrary();
    writeLibrary(snapshot);
  }

  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): Library | null {
  return snapshot;
}

export function getServerSnapshot(): Library | null {
  return null;
}

/** Applies a change, persists the result, and tells React about it. */
export function update(change: (library: Library) => Library): void {
  if (snapshot === null) return;

  snapshot = change(snapshot);
  writeLibrary(snapshot);
  emit();
}

/** Test seam: forget everything this module is holding. */
export function reset(): void {
  snapshot = null;
  listeners.clear();
}
