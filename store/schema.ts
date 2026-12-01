import type { Doc, Id } from "../convex/_generated/dataModel";

export type { Status } from "../convex/model";
export { STATUSES, isStatus } from "../convex/model";

export type Book = Doc<"books">;
export type Note = Doc<"notes">;
export type BookId = Id<"books">;
export type NoteId = Id<"notes">;

export type Library = {
  books: Book[];
  notes: Note[];
};

export const STATUS_LABELS: Record<string, string> = {
  "want-to-read": "Want to read",
  reading: "Reading",
  finished: "Finished",
};
