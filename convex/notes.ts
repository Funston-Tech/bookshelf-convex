import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";

function validPage(page: number | null): number | null {
  if (page !== null && (!Number.isInteger(page) || page < 1)) {
    throw new ConvexError("Page must be a positive whole number.");
  }
  return page;
}

export const listForBook = query({
  args: { bookId: v.id("books") },
  handler: async (ctx, args) =>
    await ctx.db
      .query("notes")
      .withIndex("by_bookId", (q) => q.eq("bookId", args.bookId))
      .order("asc")
      .collect(),
});

export const create = mutation({
  args: {
    bookId: v.id("books"),
    body: v.string(),
    page: v.union(v.number(), v.null()),
  },
  returns: v.id("notes"),
  handler: async (ctx, args) => {
    const book = await ctx.db.get(args.bookId);
    if (!book) throw new ConvexError("Add the book before adding notes.");

    const body = args.body.trim();
    if (!body) throw new ConvexError("Note text is required.");

    return await ctx.db.insert("notes", {
      bookId: args.bookId,
      body,
      page: validPage(args.page),
      createdAt: new Date().toISOString(),
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("notes"),
    body: v.optional(v.string()),
    page: v.optional(v.union(v.number(), v.null())),
  },
  returns: v.id("notes"),
  handler: async (ctx, args) => {
    const note = await ctx.db.get(args.id);
    if (!note) throw new ConvexError("That note does not exist.");

    const patch: { body?: string; page?: number | null } = {};
    if (args.body !== undefined) {
      const body = args.body.trim();
      if (!body) throw new ConvexError("Note text is required.");
      patch.body = body;
    }
    if (args.page !== undefined) patch.page = validPage(args.page);

    await ctx.db.patch(args.id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.id("notes") },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const note = await ctx.db.get(args.id);
    if (!note) return false;
    await ctx.db.delete(args.id);
    return true;
  },
});
