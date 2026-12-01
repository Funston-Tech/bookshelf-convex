/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

describe("seed data", () => {
  test("inserts related synthetic records once and preserves shelf order", async () => {
    const t = convexTest(schema, modules);

    await expect(t.mutation(api.seed.seed, {})).resolves.toEqual({
      seeded: true,
      books: 4,
      notes: 3,
    });

    const library = await t.query(api.library.get, {});
    expect(library.books.map((book) => book.title)).toEqual([
      "Station Eleven",
      "The Order of Time",
      "Piranesi",
      "The Left Hand of Darkness",
    ]);
    expect(library.notes).toHaveLength(3);

    for (const note of library.notes) {
      expect(library.books.some((book) => book._id === note.bookId)).toBe(true);
    }

    const leftHand = library.books.find(
      (book) => book.title === "The Left Hand of Darkness",
    );
    expect(leftHand).toBeDefined();
    const leftHandNotes = await t.query(api.notes.listForBook, {
      bookId: leftHand!._id,
    });
    expect(leftHandNotes.map((note) => note.body)).toEqual([
      "The winter setting does so much work here.",
      "Ended up rereading the last three chapters.",
    ]);

    await expect(t.mutation(api.seed.seed, {})).resolves.toEqual({
      seeded: false,
      books: 0,
      notes: 0,
    });
    const afterSecondSeed = await t.query(api.library.get, {});
    expect(afterSecondSeed.books).toHaveLength(4);
    expect(afterSecondSeed.notes).toHaveLength(3);
  });
});

describe("books", () => {
  test("creates, reads, updates, and deletes a book", async () => {
    const t = convexTest(schema, modules);
    const id = await t.mutation(api.books.create, {
      title: "  The Dispossessed  ",
      author: "  Ursula K. Le Guin  ",
      status: "reading",
    });

    await expect(t.query(api.books.get, { id })).resolves.toMatchObject({
      _id: id,
      title: "The Dispossessed",
      author: "Ursula K. Le Guin",
      status: "reading",
      rating: null,
    });

    await t.mutation(api.books.update, {
      id,
      title: "  The Dispossessed: An Ambiguous Utopia  ",
      status: "finished",
      rating: 5,
    });
    await expect(t.query(api.books.get, { id })).resolves.toMatchObject({
      title: "The Dispossessed: An Ambiguous Utopia",
      status: "finished",
      rating: 5,
    });

    await expect(t.mutation(api.books.remove, { id })).resolves.toBe(true);
    await expect(t.query(api.books.get, { id })).resolves.toBeNull();
    await expect(t.mutation(api.books.remove, { id })).resolves.toBe(false);
  });
});

describe("notes", () => {
  test("creates, reads, updates, and deletes a child note", async () => {
    const t = convexTest(schema, modules);
    const bookId = await t.mutation(api.books.create, {
      title: "A Wizard of Earthsea",
      author: "Ursula K. Le Guin",
      status: "reading",
    });
    const noteId = await t.mutation(api.notes.create, {
      bookId,
      body: "  Names and power.  ",
      page: 27,
    });

    await expect(
      t.query(api.notes.listForBook, { bookId }),
    ).resolves.toMatchObject([
      { _id: noteId, bookId, body: "Names and power.", page: 27 },
    ]);

    await t.mutation(api.notes.update, {
      id: noteId,
      body: "  Names, power, and balance.  ",
      page: null,
    });
    await expect(
      t.query(api.notes.listForBook, { bookId }),
    ).resolves.toMatchObject([
      { body: "Names, power, and balance.", page: null },
    ]);

    await expect(t.mutation(api.notes.remove, { id: noteId })).resolves.toBe(
      true,
    );
    await expect(t.query(api.notes.listForBook, { bookId })).resolves.toEqual(
      [],
    );
    await expect(t.mutation(api.notes.remove, { id: noteId })).resolves.toBe(
      false,
    );
  });

  test("requires a parent book and cascades only that book's notes", async () => {
    const t = convexTest(schema, modules);
    const firstBookId = await t.mutation(api.books.create, {
      title: "First book",
      author: "First author",
      status: "reading",
    });
    const secondBookId = await t.mutation(api.books.create, {
      title: "Second book",
      author: "Second author",
      status: "want-to-read",
    });
    await t.mutation(api.notes.create, {
      bookId: firstBookId,
      body: "First note",
      page: 1,
    });
    await t.mutation(api.notes.create, {
      bookId: firstBookId,
      body: "Second note",
      page: 2,
    });
    const survivingNoteId = await t.mutation(api.notes.create, {
      bookId: secondBookId,
      body: "Other book's note",
      page: 3,
    });

    const missingBookId = await t.mutation(api.books.create, {
      title: "Temporary book",
      author: "Temporary author",
      status: "want-to-read",
    });
    await t.mutation(api.books.remove, { id: missingBookId });
    await expect(
      t.mutation(api.notes.create, {
        bookId: missingBookId,
        body: "Orphan note",
        page: null,
      }),
    ).rejects.toThrow("Add the book before adding notes.");

    await t.mutation(api.books.remove, { id: firstBookId });
    await expect(
      t.query(api.notes.listForBook, { bookId: firstBookId }),
    ).resolves.toEqual([]);
    await expect(
      t.query(api.notes.listForBook, { bookId: secondBookId }),
    ).resolves.toMatchObject([{ _id: survivingNoteId }]);

    const library = await t.query(api.library.get, {});
    expect(library.books.map((book) => book._id)).toEqual([secondBookId]);
    expect(library.notes.map((note) => note._id)).toEqual([survivingNoteId]);
  });

  test("rejects blank text and invalid page numbers", async () => {
    const t = convexTest(schema, modules);
    const bookId = await t.mutation(api.books.create, {
      title: "Valid book",
      author: "Valid author",
      status: "reading",
    });

    await expect(
      t.mutation(api.notes.create, { bookId, body: "   ", page: null }),
    ).rejects.toThrow("Note text is required.");
    await expect(
      t.mutation(api.notes.create, { bookId, body: "Valid", page: 0 }),
    ).rejects.toThrow("Page must be a positive whole number.");
    await expect(t.query(api.notes.listForBook, { bookId })).resolves.toEqual(
      [],
    );
  });
});
