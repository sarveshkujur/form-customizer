# Formsmith — visual form builder

Build single-page or multistep forms by dragging fields onto a canvas, then share a link where people fill them in.

**Stack:** React 19 · TypeScript · MUI 9 · Vite 8 · dnd-kit · Zustand + Immer · react-hook-form · Express 5 · MongoDB (Mongoose 9) · Zod 4

## Quick start

```bash
npm install
npm run dev          # API on :4000, web app on http://localhost:5173
```

The API runs without any setup. If `MONGODB_URI` isn't set it uses an **in-memory store**, so data is lost when the server restarts. Connect a database to keep your data.

### Connect MongoDB Atlas (free tier)

1. Create a free **M0** cluster at <https://www.mongodb.com/cloud/atlas>.
2. In *Database Access*, add a database user. In *Network Access*, allow your IP address.
3. Click *Connect → Drivers* and copy the connection string.
4. Run `cp packages/server/.env.example packages/server/.env` and paste the string in:

   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB=formsmith
   ```

5. Run `npm run dev` again. The log should show `✔ Connected to MongoDB`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API (tsx watch) and Vite dev server together; `/api` is proxied to `:4000` |
| `npm run build` | Typechecks and builds the client, then bundles the server with tsup |
| `npm start` | Runs the production server, which also serves the built client on `:4000` |
| `npm test` | Vitest: shared validation and conditional-logic tests, plus API tests using supertest |
| `npm run typecheck` | `tsc` across all workspaces |
| `npm run format` | Prettier |

## Pages

| Route | Page |
| --- | --- |
| `/` | Dashboard with templates, your forms, and response counts |
| `/builder/:id` | Visual builder: element palette, drag-and-drop canvas, properties inspector, live preview |
| `/f/:id` | Public page where people fill in the form (single-page or multistep) |
| `/forms/:id/responses` | Responses table, a detail drawer for each response, and CSV export |

## What the builder supports

- **Layouts:** a single page, or a multistep wizard with a step header or a progress bar. You can switch between them at any time without losing content.
- **Structure:** Form → steps → sections → fields. Fields sit on a 12-column grid with widths of ¼, ⅓, ½, ⅔, ¾ or full. On narrow screens they stack, using container queries.
- **22 element types:** short and long text, email, number, phone, URL, password, dropdown, multi-select, radio, checkbox group, checkbox, switch, date, time, date & time, slider, rating, file upload, heading, paragraph and divider.
- **Repeatable sections:** for guests, work history or line items, with min/max counts and custom labels. Answers are stored as an array.
- **Conditional logic:** show or hide any field or section when *all* or *any* rules match. Operators are is, is not, contains, >, <, empty and filled. Inside a repeatable section, rules check fields in the same row.
- **Validation:** required, min/max length, regex with a custom message, number range, min/max selections, date range, and file size and count.
- **Editing:** drag from the palette or click to add, drag to reorder or move fields between sections, drag sections, duplicate, and change a field's type. Undo/redo groups typing into single steps.
- **Theme per form:** accent colour, corner radius, input style and page background. The canvas shows changes as you make them.
- **Autosave** (debounced), a draft/published status, a share dialog, and JSON import/export.
- **Keyboard shortcuts:** `Ctrl/⌘+Z` undo, `Ctrl/⌘+Shift+Z` or `Ctrl+Y` redo, `Ctrl/⌘+D` duplicate, `Del` delete, `Ctrl/⌘+S` save now, `Ctrl/⌘+P` preview, `Esc` deselect.

## Architecture

```
packages/
  shared/   Form schema types, Zod schema, validator, conditional-logic engine (used by both client and server)
  server/   Express API; repository with a MongoDB (Mongoose) implementation and an in-memory one
  client/   Vite + React app
    features/builder/    store.ts (Zustand + Immer, history), canvas/ (dnd-kit), palette/, inspector/, preview/
    features/renderer/   FormRenderer (react-hook-form), FieldControl (MUI controls per field type)
    features/fill/       public form page
    features/responses/  responses table and CSV
```

**One validator everywhere.** `@formsmith/shared/validateForm` is the react-hook-form resolver on the client and the submission check on the server, so the two can't disagree. Before storing a response, the server also removes hidden and unknown fields with `sanitizeValues`.

**Performance choices**

- Pages are code-split by route, so people filling in a form never download the builder, dnd-kit or Immer.
- Builder state uses Zustand selectors and Immer structural sharing. Section and field cards are memoised, so editing one field re-renders only that card.
- The renderer uses uncontrolled react-hook-form. Each conditional field watches only the values its rules depend on (`useWatch` on specific paths), not the whole form.
- The dashboard list reads denormalised `stats` and doesn't load full form pages from Mongo. Submissions are indexed on `{ formId, createdAt }`.
- MUI icons are imported by path, and the Inter variable font is self-hosted with `@fontsource`.

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/forms` | Summaries with field, step and response counts |
| POST | `/api/forms` | Create (body is validated by the Zod schema) |
| GET / PUT / DELETE | `/api/forms/:id` | PUT increments `version` |
| POST | `/api/forms/:id/duplicate` | |
| GET | `/api/forms/:id/submissions?page&limit` | Paginated |
| POST | `/api/forms/:id/submissions` | `{ data }`. Returns 403 if the form isn't published and 422 with per-field errors if validation fails. Rate-limited to 30/min per IP |

## Notes and next steps

- **File uploads** store file metadata only (name, size, type). To keep the files themselves, add an upload endpoint backed by S3/R2 or GridFS and save the returned URL in place of the metadata.
- There is **no authentication** yet, so anyone who can reach the API can edit forms. Add auth (for example Auth.js or Clerk) and an `ownerId` on forms before deploying publicly.
