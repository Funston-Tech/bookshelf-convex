import { v } from "convex/values";

export const STATUSES = ["want-to-read", "reading", "finished"] as const;

export type Status = (typeof STATUSES)[number];

export const statusValidator = v.union(
  v.literal("want-to-read"),
  v.literal("reading"),
  v.literal("finished"),
);

export function isStatus(value: string): value is Status {
  return (STATUSES as readonly string[]).includes(value);
}
