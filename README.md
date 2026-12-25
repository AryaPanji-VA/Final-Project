# Lorekeeper

**The Archive of Imagined Worlds.**

Lorekeeper is a full-stack platform for writers and worldbuilders: it publishes serialised fiction, keeps a structured encyclopedia and timeline for each fictional universe, and runs the tabletop campaigns that happen inside them.

> **Status:** Complete — full-stack, database-backed.

## Overview

Building a fictional universe normally means managing notes across scattered documents. Lorekeeper brings that into one workspace: each universe has its own encyclopedia, chronology and linked stories, and each story is written and published through an editor with autosave.

The application is a React single-page app talking to a REST API backed by PostgreSQL. There is no mock data layer: everything a user creates is stored in the database.

## Features

**Reading**
- Catalogue with search, genre filter, tag filter and sorting
- Story detail with chapter list and reading progress
- Immersive reader with parchment theme and typography controls
- Bookmarks, reading progress and following creators

**Writing**
- Chapter editor with debounced autosave, local draft recovery, unsaved-changes guard and `Ctrl/Cmd + S`
- Story metadata editor with create, publish and unpublish
- Chapter create, edit, delete and reorder
- Markdown-lite rendering: bold, italic, blockquote and scene breaks

**Worldbuilding**
- Universe management with public/private visibility
- Lore encyclopedia with categories, canon status and full CRUD
- Timeline with eras and chronological ordering

**Accounts**
- Registration and login with hashed passwords
- JWT session, restored across reloads
- Content ownership enforced on the server: a user can only modify their own work

## Tech Stack

### Frontend
- React 19 with React Router 8 (data router)
- Vite 8
- Tailwind CSS v4 with CSS-first design tokens
- React Hook Form with Zod validation
- Lucide icons, Radix UI primitives

### Backend
- Node.js with Express 5
- PostgreSQL 18
- `pg` connection pool with parameterised queries
- `bcryptjs` password hashing
- `jsonwebtoken` for session tokens
- Zod validation shared with the frontend

## Architecture

```
LoreKeeper/
├── src/                    React client
│   ├── components/         ui primitives and composites
│   ├── hooks/              useAuth, useAutosave, useClickOutside
│   ├── layouts/            public, workspace, editor, immersive, auth
│   ├── lib/                utils, markdown renderer, draft store
│   ├── pages/              route components
│   ├── routes/             router tree and guards
│   ├── schemas/            Zod schemas
│   └── services/           api-client (single HTTP layer)
└── server/                 Express API
    ├── migrations/         versioned SQL schema
    ├── scripts/            migrate.js, seed.js
    ├── seed/               seed-data.json
    └── src/
        ├── lib/            mappers, repository, ownership resolvers
        ├── middleware/     optionalAuth, requireAuth, requireOwner
        ├── routes/         one router per resource
        └── schemas/        request validation
```

The client never talks to PostgreSQL directly. `src/services/api-client.js` is the only place that performs HTTP requests, and its return shapes match what the pages already expect, so views stay free of data-fetching detail.

Vite proxies `/api` to `http://localhost:3001` in development, so the browser sees a single origin and no CORS configuration is needed.

## Database Schema

Thirteen tables:

| Table | Purpose |
|---|---|
| `users` | accounts, password hashes, profile |
| `universes` | world archive, visibility, owner |
| `stories` | fiction, status, tags, publication date |
| `chapters` | chapter text, ordering, word count |
| `lore_entries` | encyclopedia entries with category and canon |
| `timeline_events` | dated events grouped by era |
| `campaigns` | tabletop campaigns |
| `campaign_quests` | quests belonging to a campaign |
| `campaign_npcs` | NPCs belonging to a campaign |
| `bookmarks` | user → story, composite primary key |
| `reading_progress` | user → story, percent complete |
| `follows` | user → creator, composite primary key |
| `schema_migrations` | applied migration log |

Ownership is enforced with foreign keys and `ON DELETE CASCADE`. Content visibility is enforced in queries, not in the UI: private universes and draft chapters are never selected for a reader who does not own them.

## Getting Started

### Prerequisites

- Node.js 20 or newer
- PostgreSQL 15 or newer, running locally

### 1. Install dependencies

```bash
git clone https://github.com/AryaPanji-VA/Final-Project.git
cd Final-Project

npm install
cd server && npm install && cd ..
```

### 2. Create the database

```bash
psql -U postgres -c "CREATE ROLE lorekeeper_app WITH LOGIN PASSWORD 'pilih-password';"
psql -U postgres -c "CREATE DATABASE lorekeeper OWNER lorekeeper_app;"
```

### 3. Configure the server

```bash
cd server
cp .env.example .env
```

Fill in `server/.env`:

```env
PORT=3001
DATABASE_URL=postgresql://lorekeeper_app:PASSWORD@localhost:5432/lorekeeper
JWT_SECRET=<openssl rand -hex 32>
```

### 4. Create the schema and seed data

```bash
cd server
npm run migrate
npm run seed
```

### 5. Run both processes

Two terminals:

```bash
# terminal 1 — API on :3001
cd server && npm run dev

# terminal 2 — client on :5173
npm run dev
```

Open `http://localhost:5173`.

### Demo accounts

Seed data creates four authors. Every account uses the same password.

| Email | Role |
|---|---|
| `elowen-vance@lorekeeper.test` | 5 stories, 2 universes |
| `tomas-reid@lorekeeper.test` | 3 stories |
| `amara-okonjo@lorekeeper.test` | 2 stories |
| `hollow-press@lorekeeper.test` | 3 stories |

Password: `lorekeeper123`

## Available Scripts

### Root (client)

| Command | Description |
|---|---|
| `npm run dev` | Start Vite on port 5173 |
| `npm run build` | Production build |
| `npm run lint` | ESLint over client and server |

### Server

| Command | Description |
|---|---|
| `npm run dev` | Start the API with `node --watch` |
| `npm start` | Start the API without watching |
| `npm run migrate` | Apply pending migrations |
| `npm run seed` | Reset and reload seed data (destructive) |
| `npm test` | Run the API test suite |

## API

All endpoints are prefixed with `/api`.

| Method | Endpoint | Access |
|---|---|---|
| `POST` | `/auth/register`, `/auth/login` | public |
| `GET` | `/me` · `PATCH /me` | signed in |
| `GET` | `/stories` (`?mine`, `?author`, `?universe`) | public / owner |
| `GET` | `/stories/:idOrSlug` | public / owner for drafts |
| `POST` | `/stories` | signed in |
| `PATCH` `DELETE` | `/stories/:id` | owner |
| `GET` | `/chapters?story=`, `/chapters/:id` | public / owner for drafts |
| `POST` | `/chapters/story/:storyId` | owner of story |
| `PATCH` `DELETE` | `/chapters/:id` | owner |
| `POST` | `/chapters/story/:storyId/reorder` | owner |
| `GET` | `/universes` (`?mine`) | public / owner |
| `GET` | `/universes/:id` | public / owner for private |
| `POST` | `/universes` | signed in |
| `PATCH` `DELETE` | `/universes/:id` | owner |
| `GET` | `/lore?universe=` · `/lore/:id` | public / owner for drafts |
| `POST` | `/lore/universe/:universeId` | owner of universe |
| `PATCH` `DELETE` | `/lore/:id` | owner |
| `GET` | `/timeline?universe=` | public / owner for drafts |
| `POST` | `/timeline/universe/:universeId` | owner of universe |
| `PATCH` `DELETE` | `/timeline/:id` | owner |
| `GET` | `/creators`, `/creators/:handle` | public |
| `GET` | `/dashboard` | signed in |
| `GET` | `/library` | signed in |
| `POST` `DELETE` | `/library/bookmarks/:storyId` | signed in |
| `PUT` | `/library/progress/:storyId` | signed in |
| `POST` `DELETE` | `/library/follows/:creatorId` | signed in |
| `GET` | `/campaigns`, `/campaigns/:id` | owner |
| `POST` | `/campaigns` | signed in |
| `PATCH` `DELETE` | `/campaigns/:id` | owner |

Responses are `{ resource: ... }` objects. Errors are `{ error, fields? }` with a status code of 400 (validation), 401 (not signed in), 403 (not the owner), 404 (not found) or 409 (conflict).

Authentication uses `Authorization: Bearer <token>`.

## Security Notes

- Passwords are hashed with bcrypt (cost 10). The hash never leaves the server: public queries select explicit column lists.
- Login answers identically for an unknown email and a wrong password, so account existence is not disclosed.
- Every write endpoint checks ownership server-side. Editing another user's content returns 403; requesting it returns 404 so its existence cannot be probed.
- All SQL uses parameterised queries (`$1`, `$2`). No user input is concatenated into SQL.
- The narrative Markdown renderer escapes HTML before applying inline formatting, so story content cannot inject script.
- `JWT_SECRET` and the database password live in `server/.env`, which is git-ignored.

## Known Limitations

- Tokens cannot be revoked before they expire (7 days); there is no logout-all or blacklist.
- Login compares bcrypt only when the email exists, so response timing differs slightly between the two failure cases.
- Campaign quests and NPCs are read-only through the API; the RPG Studio board does not yet edit them.
- No test coverage on React components; the API suite covers routes and authorization.

## Project Goals

Developed as an academic web application project, focusing on:

- Component-based frontend architecture
- Client–server separation with a REST API
- Relational data modelling with foreign keys and constraints
- Authentication and authorisation
- Form handling and validation on both sides of the wire

## License

Developed for educational purposes.
