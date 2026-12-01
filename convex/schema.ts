import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { statusValidator } from "./model";

export default defineSchema({
  books: defineTable({
    title: v.string(),
    author: v.string(),
    status: statusValidator,
    rating: v.union(v.number(), v.null()),
    addedAt: v.string(),
  }).index("by_addedAt", ["addedAt"]),
  notes: defineTable({
    bookId: v.id("books"),
    body: v.string(),
    page: v.union(v.number(), v.null()),
    createdAt: v.string(),
  }).index("by_bookId", ["bookId", "createdAt"]),
});
