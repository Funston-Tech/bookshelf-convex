"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  isStatus,
  STATUSES,
  useLibrary,
  type BookId,
  type NoteId,
} from "@/store";

export default function BookPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const bookId = params.id as BookId;

  const { getBook, notesFor, addNote, setStatus, removeBook, removeNote } =
    useLibrary();
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [isDeletingBook, setIsDeletingBook] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState<NoteId | null>(null);
  const [error, setError] = useState<string | null>(null);

  const book = getBook(bookId);
  if (!book) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <Link href="/" className="text-sm underline">
          Back
        </Link>
        <p className="mt-6 text-sm text-gray-500">
          That book is not on the shelf.
        </p>
      </main>
    );
  }

  const bookNotes = notesFor(book._id);

  async function onAddNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);
    const body = String(data.get("body") ?? "").trim();
    const pageValue = data.get("page");
    const page = pageValue ? Number(pageValue) : null;

    if (!body) return;

    setIsSavingNote(true);
    setError(null);
    try {
      await addNote({ bookId, body, page });
      form.reset();
    } catch {
      setError("Could not save the note. Try again.");
    } finally {
      setIsSavingNote(false);
    }
  }

  async function onStatusChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const status = event.target.value;
    if (!isStatus(status)) return;

    setIsChangingStatus(true);
    setError(null);
    try {
      await setStatus(bookId, status);
    } catch {
      setError("Could not update the reading status. Try again.");
    } finally {
      setIsChangingStatus(false);
    }
  }

  async function onDeleteBook() {
    if (!window.confirm("Delete this book and all of its notes?")) return;

    setIsDeletingBook(true);
    setError(null);
    try {
      await removeBook(bookId);
      router.push("/");
    } catch {
      setError("Could not delete the book. Try again.");
      setIsDeletingBook(false);
    }
  }

  async function onDeleteNote(id: NoteId) {
    setDeletingNoteId(id);
    setError(null);
    try {
      await removeNote(id);
    } catch {
      setError("Could not delete the note. Try again.");
    } finally {
      setDeletingNoteId(null);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" className="text-sm underline">
        Back
      </Link>

      <h1 className="mt-6 text-2xl font-semibold">{book.title}</h1>
      <p className="text-gray-500">{book.author}</p>

      <div className="mt-6 flex items-center gap-4">
        <select
          value={book.status}
          disabled={isChangingStatus}
          onChange={onStatusChange}
          className="rounded border border-gray-300 px-2 py-1 text-sm"
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onDeleteBook}
          disabled={isDeletingBook}
          className="text-sm text-red-600 underline disabled:opacity-50"
        >
          {isDeletingBook ? "Deleting…" : "Delete book"}
        </button>
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <h2 className="mt-10 text-lg font-medium">Notes</h2>
      {bookNotes.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">No notes yet.</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {bookNotes.map((note) => (
            <li key={note._id} className="flex items-start gap-3 text-sm">
              <span className="flex-1">
                {note.page ? (
                  <span className="text-gray-500">p.{note.page} — </span>
                ) : null}
                {note.body}
              </span>
              <button
                type="button"
                onClick={() => onDeleteNote(note._id)}
                disabled={deletingNoteId === note._id}
                className="shrink-0 text-xs text-gray-500 underline disabled:opacity-50"
              >
                {deletingNoteId === note._id ? "Deleting…" : "Delete"}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onAddNote} className="mt-6 space-y-2">
        <textarea
          name="body"
          rows={3}
          placeholder="Add a note"
          required
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
        />
        <div className="flex items-center gap-2">
          <input
            type="number"
            name="page"
            placeholder="Page"
            min={1}
            step={1}
            className="w-24 rounded border border-gray-300 px-2 py-1 text-sm"
          />
          <button
            type="submit"
            disabled={isSavingNote}
            className="text-sm underline disabled:opacity-50"
          >
            {isSavingNote ? "Saving…" : "Save note"}
          </button>
        </div>
      </form>
    </main>
  );
}
