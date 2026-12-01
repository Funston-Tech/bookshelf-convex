# Bookshelf

A small reading-list app built with Next.js and Convex. Track books you want to
read, are reading, and have finished. Each book can have notes with an optional
page number.

The Convex deployment is the system of record. The browser subscribes to a
reactive library query and calls Convex mutations for every write; the app does
not use browser storage for library data.

## Features

- Add books and see them ordered by the date they were added.
- Change a book's reading status and delete a book.
- Add notes with optional page numbers and delete individual notes.
- Keep each note linked to its parent book. Adding a note requires an existing
  book, and deleting a book also deletes its notes.
- Load a fixed set of synthetic books and notes into an empty deployment.

## Setup

Use Node.js 22 and npm. Install the locked dependencies:

```bash
npm ci
```

Start the Convex development command and follow its prompts to sign in and
select or create a project:

```bash
npm run convex:dev
```

This pushes the schema and functions, generates the checked-in types under
`convex/_generated/`, and writes the local deployment configuration to
`.env.local`. Keep the command running while developing. Environment files are
ignored; `.env.example` shows the browser setting:

```dotenv
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
```

The public URL lets the browser connect to the deployment. Admin keys are not
part of the browser configuration.

With the Convex development command running, open another terminal and seed the
empty library:

```bash
npm run seed
```

The first run inserts four books and three notes. The seed mutation is
idempotent: if either table already has a row, it leaves the library unchanged
and reports that nothing was seeded. The synthetic records and their fixed
timestamps are in `convex/seedData.ts`.

Start the web app in another terminal:

```bash
npm run dev
```

Open http://localhost:3000.

## Current structure

- `convex/schema.ts` defines the `books` and `notes` tables. Notes store a
  `bookId` document ID and use a compound `by_bookId` index for ordered child
  queries. Books use `by_addedAt` for shelf order.
- `convex/library.ts` supplies the combined books-and-notes query used by the
  browser provider.
- `convex/books.ts` contains book list/get queries and create, update, and
  delete mutations. Book deletion cascades through the book's notes.
- `convex/notes.ts` contains the per-book note query and create, update, and
  delete mutations. Creates validate the parent book, text, and page number.
- `convex/seed.ts` and `convex/seedData.ts` implement the idempotent seed.
- `store/index.tsx` connects the existing screens to Convex with `useQuery` and
  `useMutation`, and exposes awaited writes to the forms.
- `store/schema.ts` shares the generated document and ID types with the UI.
- `convex/library.test.ts` exercises seeding, book CRUD, note CRUD, validation,
  parent checks, note ordering, and selective cascade deletion.

The app currently represents one shared library and has no account or sign-in
flow.

## Offline and CI checks

After installing dependencies, run:

```bash
npm run check:offline
```

This runs ESLint, TypeScript with no emit, the Vitest suite, and a production
Next.js build. It does not need `NEXT_PUBLIC_CONVEX_URL`, a running deployment,
or vendor credentials. The tests execute the real schema and function handlers
with an in-memory Convex test runtime and do not make hosted backend calls.
CI can use `npm ci` followed by the same check command.

A clean `npm ci` followed by `npm run check:offline` was run for this working
tree and passed: one test file with five tests, plus lint, type checking, and
the production build.

## Live behavior not exercised

No hosted deployment credentials were available for these checks. Provisioning
and pushing to a hosted deployment, running the hosted seed command, and using
the app in a browser against that deployment were not exercised. Live network
error handling, reconnects, and reactive updates between separate browser
clients also remain untested.
