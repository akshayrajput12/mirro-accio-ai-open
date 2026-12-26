# Mirro — realtime collaborative whiteboard with AI facilitator

Built for AccioJob India AI Open Round 2 (Full Stack Developer · Scale).

## Setup
```bash
npm install
cp .env.example .env.local   # EVAL_HOOKS=1
npm run build && npm start   # http://localhost:3000
npm test                     # endpoint tests against running server
```

## Test logins (demo auth, server-side role enforcement)
| Role | Email | Password | Can |
|---|---|---|---|
| Owner | owner@mirro.test | owner123 | everything |
| Editor | editor@mirro.test | editor123 | edit objects, comment |
| Commenter | commenter@mirro.test | comment123 | comment only (object edit → 403) |
| Viewer | viewer@mirro.test | viewer123 | read only (edit/comment → 403) |

## Eval hooks (EVAL_HOOKS=1, default on)
- `POST /api/eval/session` → `{board_id, owner_token, editor_token, commenter_token, viewer_token}`
- `GET /api/boards/{id}/objects` (Bearer) → `{objects:[{id,type,x,y,w,h,text}]}`
- `POST /api/boards/{id}/objects` `{type,x,y,w,h,text}` → `{id}` (owner/editor only)
- `PATCH /api/boards/{id}/objects/{oid}` partial update, LWW merge
- `DELETE /api/boards/{id}/objects/{oid}`

## Features
- Infinite pan/zoom canvas; sticky/rect/ellipse/text/connector/frame; select, drag-move, corner-resize, delete, duplicate, double-click edit
- Shortcuts: Ctrl+Z undo, Ctrl+Y redo, Ctrl+D duplicate, Delete
- Workspaces, boards, roles enforced server-side on every route
- Realtime: 2.5s polling sync + live cursor presence; offline queue in localStorage
- History snapshots + restore; comments with @mentions → notifications
- AI facilitator (3): cluster stickies into labelled themes, text→diagram (shapes+connectors), summarise action items — all undoable
- Templates: Sprint Retro, User Journey; Export PNG/SVG

## AI usage log
AI coding assistant (Muse) used to scaffold and write this codebase under the author's direction; author reviewed architecture, ran tests, and can walk through every file. AI facilitator itself is deterministic local logic (no external API key required); optional OPENAI_API_KEY hook documented in .env.example.

## Deploy (Vercel)
Import repo → framework Next.js → env `EVAL_HOOKS=1` → Deploy. Note: in-memory store resets on cold start / is per-instance; see ARCHITECTURE.md for production persistence path.

## Code0 exploration evidence
This repository was explored with Frigga's Code0 VS Code extension for the Frigga
Cloud PM Intern assessment. The full exploration log — structure map, workflows
traced, friction found, and independent verification — is in
[docs/CODE0-EXPLORATION.md](docs/CODE0-EXPLORATION.md).
