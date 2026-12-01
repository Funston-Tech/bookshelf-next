import type { Library } from "./schema";

/**
 * What a first-time visitor sees. There is no seed script to run because there
 * is nothing to run it against — the app writes this into browser storage the
 * first time it loads and it is a normal, editable library from then on.
 */

const now = new Date("2026-07-22T09:00:00Z");

function daysAgo(n: number) {
  return new Date(now.getTime() - n * 86_400_000).toISOString();
}

export function seedLibrary(): Library {
  return {
    books: [
      {
        id: 1,
        title: "The Left Hand of Darkness",
        author: "Ursula K. Le Guin",
        status: "finished",
        rating: 5,
        addedAt: daysAgo(60),
      },
      {
        id: 2,
        title: "Piranesi",
        author: "Susanna Clarke",
        status: "reading",
        rating: null,
        addedAt: daysAgo(21),
      },
      {
        id: 3,
        title: "The Order of Time",
        author: "Carlo Rovelli",
        status: "want-to-read",
        rating: null,
        addedAt: daysAgo(9),
      },
      {
        id: 4,
        title: "Station Eleven",
        author: "Emily St. John Mandel",
        status: "want-to-read",
        rating: null,
        addedAt: daysAgo(3),
      },
    ],
    notes: [
      {
        id: 1,
        bookId: 1,
        body: "The winter setting does so much work here.",
        page: 48,
        createdAt: daysAgo(58),
      },
      {
        id: 2,
        bookId: 1,
        body: "Ended up rereading the last three chapters.",
        page: null,
        createdAt: daysAgo(55),
      },
      {
        id: 3,
        bookId: 2,
        body: "Keeping a list of the statues as they come up.",
        page: 32,
        createdAt: daysAgo(19),
      },
    ],
  };
}
