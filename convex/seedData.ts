const now = new Date("2026-07-22T09:00:00Z");

function daysAgo(days: number): string {
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

export const seedBooks = [
  {
    key: "left-hand",
    title: "The Left Hand of Darkness",
    author: "Ursula K. Le Guin",
    status: "finished",
    rating: 5,
    addedAt: daysAgo(60),
  },
  {
    key: "piranesi",
    title: "Piranesi",
    author: "Susanna Clarke",
    status: "reading",
    rating: null,
    addedAt: daysAgo(21),
  },
  {
    key: "order-of-time",
    title: "The Order of Time",
    author: "Carlo Rovelli",
    status: "want-to-read",
    rating: null,
    addedAt: daysAgo(9),
  },
  {
    key: "station-eleven",
    title: "Station Eleven",
    author: "Emily St. John Mandel",
    status: "want-to-read",
    rating: null,
    addedAt: daysAgo(3),
  },
] as const;

export const seedNotes = [
  {
    bookKey: "left-hand",
    body: "The winter setting does so much work here.",
    page: 48,
    createdAt: daysAgo(58),
  },
  {
    bookKey: "left-hand",
    body: "Ended up rereading the last three chapters.",
    page: null,
    createdAt: daysAgo(55),
  },
  {
    bookKey: "piranesi",
    body: "Keeping a list of the statues as they come up.",
    page: 32,
    createdAt: daysAgo(19),
  },
] as const;
