"use client";

import { createContext, useContext } from "react";
import {
  ConvexProvider,
  ConvexReactClient,
  useMutation,
  useQuery,
} from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Book, BookId, Note, NoteId, Status } from "./schema";

export type { Book, BookId, Library, Note, NoteId, Status } from "./schema";
export { STATUSES, STATUS_LABELS, isStatus } from "./schema";

export type LibraryApi = {
  books: Book[];
  getBook: (id: BookId) => Book | null;
  notesFor: (bookId: BookId) => Note[];
  addBook: (input: {
    title: string;
    author: string;
    status: Status;
  }) => Promise<BookId>;
  addNote: (input: {
    bookId: BookId;
    body: string;
    page: number | null;
  }) => Promise<NoteId>;
  setStatus: (id: BookId, status: Status) => Promise<void>;
  removeBook: (id: BookId) => Promise<void>;
  removeNote: (id: NoteId) => Promise<void>;
};

const LibraryContext = createContext<LibraryApi | null>(null);
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

export function useLibrary(): LibraryApi {
  const api = useContext(LibraryContext);
  if (!api) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return api;
}

function LoadingShelf() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <p className="text-sm text-gray-500">Loading your shelf…</p>
    </main>
  );
}

function LibraryConnection({ children }: { children: React.ReactNode }) {
  const library = useQuery(api.library.get);
  const createBook = useMutation(api.books.create);
  const updateBook = useMutation(api.books.update);
  const deleteBook = useMutation(api.books.remove);
  const createNote = useMutation(api.notes.create);
  const deleteNote = useMutation(api.notes.remove);

  if (library === undefined) return <LoadingShelf />;

  const value: LibraryApi = {
    books: library.books,
    getBook: (id) => library.books.find((book) => book._id === id) ?? null,
    notesFor: (bookId) =>
      library.notes.filter((note) => note.bookId === bookId),
    addBook: async (input) => await createBook(input),
    addNote: async (input) => await createNote(input),
    setStatus: async (id, status) => {
      await updateBook({ id, status });
    },
    removeBook: async (id) => {
      await deleteBook({ id });
    },
    removeNote: async (id) => {
      await deleteNote({ id });
    },
  };

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  if (!convex) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <p className="text-sm text-gray-500">
          Set NEXT_PUBLIC_CONVEX_URL in .env.local to connect your shelf.
        </p>
      </main>
    );
  }

  return (
    <ConvexProvider client={convex}>
      <LibraryConnection>{children}</LibraryConnection>
    </ConvexProvider>
  );
}
