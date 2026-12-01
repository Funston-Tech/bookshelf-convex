import { query } from "./_generated/server";

export const get = query({
  args: {},
  handler: async (ctx) => {
    const [books, notes] = await Promise.all([
      ctx.db.query("books").withIndex("by_addedAt").order("desc").collect(),
      ctx.db.query("notes").collect(),
    ]);

    notes.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return { books, notes };
  },
});
