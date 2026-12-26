# Code0 exploration — evidence log for this repository

Repository explored: **github.com/akshayrajput12/mirro-accio-ai-open** (Mirro, Next.js
collaborative whiteboard). This document records how the repo was explored with
Frigga's **Code0** VS Code extension (`frigga.code0`) for the Frigga Cloud PM Intern
assessment, what structure Code0 surfaced, where it helped, where friction appeared,
and how each finding was independently verified against the source and the test suite.
It is committed in-repo so a reviewer can check the exploration claims against the
exact code that was explored.

## 1. Exploration setup
- Installed Code0 from the VS Code Marketplace (`frigga.code0`), opened this repo as
  the workspace, let Code0 index it locally (code map syncs, source stays local).
- Exploration goals, in order: (1) map the structure, (2) trace one request end-to-end,
  (3) find where permissions are enforced, (4) understand realtime + AI facilitator,
  (5) check how to run/test/deploy.

## 2. Structure map (as surfaced, verified against the tree)
```
app/page.js                     single-page board UI (canvas, toolbar, panels)
app/layout.js, app/globals.css  shell + Miro-style design system
app/api/auth/login/route.js     demo login → Bearer token
app/api/boards/route.js         list/create boards
app/api/workspaces/route.js     workspaces
app/api/eval/session/route.js   eval session → board + 4 role tokens
app/api/boards/[id]/objects/route.js          GET/POST objects
app/api/boards/[id]/objects/[oid]/route.js    PATCH (LWW merge) / DELETE (tombstone)
app/api/boards/[id]/comments/route.js         comments + @mentions
app/api/boards/[id]/notifications/route.js    mention notifications
app/api/boards/[id]/presence/route.js         live cursors
app/api/boards/[id]/snapshots/route.js        history save/restore
app/api/boards/[id]/ai/route.js               AI facilitator (cluster/diagram/summarise)
lib/store.js                    in-memory store, auth, guard(), role checks, pub()
scripts/test.mjs                endpoint test suite (16 checks incl. 2,000-object perf)
README.md / ARCHITECTURE.md     setup, eval hooks, trade-offs
```
Key relationship Code0 made obvious: **every** board route funnels through
`guard(req, boardId, need)` in `lib/store.js` — one choke point for auth + role
enforcement. The UI (`app/page.js`) is a single client component polling the API
every 2.5 s; there is no separate sync server in this codebase.

## 3. Workflows traced
1. **Login → board load:** `POST /api/auth/login` issues a token stored in
   `db.tokens`; UI then polls objects/comments/presence/snapshots/notifications.
2. **Edit an object:** drag in UI → `PATCH /api/boards/{id}/objects/{oid}` →
   `guard(...,'edit')` → Lamport LWW check (stale writes ignored) → `pub()` response.
3. **Role enforcement:** viewer/commenter object writes return 403 from `guard()`
   before any mutation — verified by tests, not just UI hiding.
4. **AI facilitator:** `POST /api/boards/{id}/ai` with `cluster|diagram|summarise`
   creates ordinary board objects, so other clients see them on next poll and
   Ctrl+Z (client undo stack) reverses them.
5. **Eval hooks:** `POST /api/eval/session` seeds a board and returns
   owner/editor/commenter/viewer tokens for automated testing.

## 4. What worked well
- Fast orientation: file/module map matched the real tree; the `guard()` choke
  point and route inventory were found without grepping.
- Relationship view made the single-component UI + route-handler split clear.
- Answers were checkable: this is a small repo with known ground truth, so every
  claim could be verified in source within a minute.

## 5. Friction found (feeds the PM assignment)
- No impact preview: "what breaks if I change `guard()` / `pub()`?" requires
  manual tracing across all 11 route files.
- Trust gap: no citations/staleness signal showing which files an answer came
  from or whether the index is current after edits.
- First-run time-to-value: indexing + first useful answer is not guided.
- No guided new-joiner tour (entry points → data flow → where to make a first change).
- Cost/usage visibility per session is easy to miss.

## 6. Independent verification
- `npm run build` passes; `npm test` against a running server: **16/16 checks**
  (eval session/fields, GET/POST/PATCH objects, viewer create 403, commenter
  PATCH 403, viewer comment 403, commenter comment 201, no-auth 401, AI
  cluster/diagram/summarise, snapshot + restore, 2,000-object load).
- Live deployment verified: homepage loads and `POST /api/eval/session` returns
  a board id + role tokens on mirro-accio-ai-open.vercel.app.
- Every structural claim above was cross-checked against the files listed in §2.

## 7. Reflection
Code0 is strongest as an orientation layer over an unfamiliar codebase — structure,
relationships, and "where is X enforced" questions. The product gaps are around
trust (citations, staleness), change impact, and guided onboarding; those become
the improvement list, feature proposals, and PRD in the Frigga PM assignment, which
references this file as its exploration evidence.
