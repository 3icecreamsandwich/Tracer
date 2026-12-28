# Tracer prototype architecture (file-by-file)

This document enumerates the key files/directories in this prototype and explains what they do.

## Nuxt application

Nuxt serves the client-rendered app and Nitro API routes. Run `bun run dev` for development and `bun run build` for production. See [web setup](web-app.md).

## Frontend UI

### Pages (routes)

- `app/pages/index.vue`: Home page; shows sets/study guides list and entry points for Create modes.
- `app/pages/first-run.vue` handles Supabase sign-in and profile setup.
- `app/pages/settings/index.vue`: Settings route. Profile, language, and model picker UI live in `app/components/settings/`.
- `app/pages/library/index.vue`, `app/pages/classes/index.vue`, and `app/pages/folder/[id].vue`: Routes that share `app/components/library/LibraryWorkspace.vue`. Library loading and organization code lives in `app/composables/library/`.

- `app/pages/create/basic.vue`: Manual set creation UI.
- `app/pages/create/synthesize.vue`: Select existing sets and ask AI to synthesize a new set.
- `app/pages/create/generate.vue`: Import PDFs/images and ask AI to generate a set + study guide.

- `app/pages/set/[id].vue`: Flashcard set page; modes (Flashcards/Learn/Match/Chat), export, star terms.
- `app/composables/use-set-viewer.ts`: Coordinates the set viewer. Practice, Match, chat, and session tracking live in `app/composables/study/`.
- `app/pages/study-guide/[setId].vue`: Study guide view tied to a set.

### Components

- `app/layouts/default.vue`: Shared layout (top bar + page container).
- `app/components/layout/AppTopbar.vue`: Top navigation bar (home, search, profile/settings entry).
- `app/components/ui/BackButton.vue`: Consistent back navigation affordance.
- `app/components/content/MarkdownRenderer.vue`: Renders study guide markdown (and any markdown content) safely.

## Data model (SQLite)

This prototype uses SQLite for persistent local storage.

### Schema and migrations

- `app/composables/db/migrations/001_core.sql`: The canonical schema migration.
  - `profile`: singleton user profile.
  - `flashcard_sets`: set metadata + `terms_json` containing a JSON array of terms/definitions.
    - `terms_json` is guarded with `CHECK (json_valid(terms_json))`.
  - `starred_terms`: per-set starred terms.
  - `study_guides`: markdown content for a set.
  - `app_settings`: singleton settings row (`id = 1`), including default model selection.
- `app/composables/db/migrations/003_chats.sql`: Adds explicitly saved, per-set chat history.
  - `chats`: generated title, versioned `messages_json`, and created/updated/last-opened timestamps.
  - `messages_json` is guarded with `CHECK (json_valid(messages_json))`.
- `app/composables/db/migrations/004_folders.sql`: Adds flat homepage folders and nullable set membership.
  - `folders`: persistent folder names and timestamps.
  - `flashcard_sets.folder_id`: links a set to at most one folder and returns it to root when that folder is removed.

### Typed DB access (frontend)

DB access is implemented as typed repositories so UI code stays strongly typed and avoids ad-hoc SQL.

- `app/composables/db/types.ts`: TypeScript types that mirror the schema (`FlashcardSet`, `Term`, `Profile`, `StudyGuide`, `AppSettings`, etc.).
- `app/composables/db/init.ts`: Creates/returns the SQL client (`useTracerDb()`), using SQL.js in a browser worker.
- `app/composables/db/sql.ts`: Shared SQL helpers/utilities used by repos.
- `app/composables/db/index.ts`: Barrel exports for DB composables.

Repositories:

- `app/composables/db/repos/sets.repo.ts`: CRUD for `flashcard_sets` (including parsing/storing `terms_json`).
- `app/composables/db/repos/study-guides.repo.ts`: CRUD for `study_guides`.
- `app/composables/db/repos/stars.repo.ts`: CRUD for `starred_terms`.
- `app/composables/db/repos/profile.repo.ts`: CRUD for `profile`.
- `app/composables/db/repos/settings.repo.ts`: CRUD for `app_settings` (singleton).
- `app/composables/db/repos/chats.repo.ts`: CRUD, ordering, and JSON serialization for saved chats.
- `app/composables/db/repos/folders.repo.ts`: CRUD for folders and batch set moves.
- `app/composables/db/repos/index.ts`: Repo exports.

Validation/parsing:

- `app/composables/db/validators/terms.ts`: Normalization and validation for `Term` objects.
- `app/composables/db/validators/tsv.ts`: TSV import/export parsing.
  - Parser is intentionally strict: each non-empty line must contain exactly one tab (term + definition).
- `app/composables/db/validators/index.ts`: Validator exports.

## AI providers

### Provider catalog and registry

- `app/composables/ai/catalog.ts`: Curated list of available providers/models exposed to the UI.
- `app/composables/ai/ids.ts`: Provider/model identifier helpers.
- `app/composables/ai/registry.ts` and `app/composables/ai/registry/`: Provider registry.
  - Resolves `provider:model` into a Vercel AI SDK model instance.
  - Enforces that the selected provider/model exists in the curated catalog.
- `app/composables/ai/errors.ts`: Centralized error types/helpers for AI flows.

Provider requests use the hosted server endpoints. Browser sign-in uses Supabase OAuth redirects.

### AI usage sites

- `app/composables/ai/chat.ts`: Chat prompt + response flow.
- `app/composables/ai/generate-contract.ts`: Prompt contract/format expectations for generation/synthesis.
- `app/composables/ai/ux-errors.ts` and `app/composables/ai/ux-errors/`: Maps provider, parsing, credential, network, and rate-limit failures to user-facing AI error states.

## Generate source extraction

- `app/composables/generate/source-extraction.ts` and `app/composables/generate/source-extraction/`: Public Generate source extraction API plus focused modules.
  - Keeps source limits, PDF.js extraction, OCR worker setup, extraction orchestration, text normalization, parse decisions, and prompt building separated.
  - Calls the shared ReadableStream compatibility helper before PDF.js and OCR-related stream consumers run.

## Non-AI learning modes

- `app/composables/learn/generator.ts`: Generates learn-mode questions from a set’s terms.
- `app/composables/match/generator.ts`: Generates match-mode prompts/grids.

## Search

- `app/composables/search/set-search.ts`: Shared search logic over set titles/descriptions.
  - Used by navbar search and synthesize selection search.

## Markdown

- `app/composables/markdown/parse.ts`: Markdown-to-HTML rendering used by `MarkdownRenderer` and study guides.
  - Uses `markdown-it` with raw HTML disabled, images disabled, explicit-link attributes, and GFM-style table support.
