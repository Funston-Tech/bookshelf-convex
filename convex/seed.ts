import { mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { seedBooks, seedNotes } from "./seedData";

export const seed = mutation({
  args: {},
  returns: v.object({
    seeded: v.boolean(),
    books: v.number(),
    notes: v.number(),
  }),
  handler: async (ctx) => {
    const [existingBook, existingNote] = await Promise.all([
      ctx.db.query("books").first(),
      ctx.db.query("notes").first(),
    ]);

    if (existingBook || existingNote) {
      return { seeded: false, books: 0, notes: 0 };
    }

    const bookIds = new Map<string, Id<"books">>();
    for (const { key, ...book } of seedBooks) {
      bookIds.set(key, await ctx.db.insert("books", book));
    }

    for (const { bookKey, ...note } of seedNotes) {
      const bookId = bookIds.get(bookKey);
      if (!bookId) throw new Error(`Unknown seed book: ${bookKey}`);
      await ctx.db.insert("notes", { ...note, bookId });
    }

    return {
      seeded: true,
      books: seedBooks.length,
      notes: seedNotes.length,
    };
  },
});
