import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { statusValidator, type Status } from "./model";

function requiredText(value: string, field: string): string {
  const text = value.trim();
  if (!text) throw new ConvexError(`${field} is required.`);
  return text;
}

function validRating(rating: number | null): number | null {
  if (
    rating !== null &&
    (!Number.isInteger(rating) || rating < 1 || rating > 5)
  ) {
    throw new ConvexError("Rating must be a whole number from 1 to 5.");
  }
  return rating;
}

export const list = query({
  args: {},
  handler: async (ctx) =>
    await ctx.db.query("books").withIndex("by_addedAt").order("desc").collect(),
});

export const get = query({
  args: { id: v.id("books") },
  handler: async (ctx, args) => await ctx.db.get(args.id),
});

export const create = mutation({
  args: {
    title: v.string(),
    author: v.string(),
    status: statusValidator,
  },
  returns: v.id("books"),
  handler: async (ctx, args) => {
    return await ctx.db.insert("books", {
      title: requiredText(args.title, "Title"),
      author: requiredText(args.author, "Author"),
      status: args.status,
      rating: null,
      addedAt: new Date().toISOString(),
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("books"),
    title: v.optional(v.string()),
    author: v.optional(v.string()),
    status: v.optional(statusValidator),
    rating: v.optional(v.union(v.number(), v.null())),
  },
  returns: v.id("books"),
  handler: async (ctx, args) => {
    const book = await ctx.db.get(args.id);
    if (!book) throw new ConvexError("That book is not on the shelf.");

    const patch: {
      title?: string;
      author?: string;
      status?: Status;
      rating?: number | null;
    } = {};

    if (args.title !== undefined) {
      patch.title = requiredText(args.title, "Title");
    }
    if (args.author !== undefined) {
      patch.author = requiredText(args.author, "Author");
    }
    if (args.status !== undefined) patch.status = args.status;
    if (args.rating !== undefined) patch.rating = validRating(args.rating);

    await ctx.db.patch(args.id, patch);
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.id("books") },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const book = await ctx.db.get(args.id);
    if (!book) return false;

    const notes = await ctx.db
      .query("notes")
      .withIndex("by_bookId", (q) => q.eq("bookId", args.id))
      .collect();

    for (const note of notes) await ctx.db.delete(note._id);
    await ctx.db.delete(args.id);
    return true;
  },
});
