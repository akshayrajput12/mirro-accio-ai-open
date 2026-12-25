# Mirro Architecture

```
Browser (Next.js client, SVG canvas)
  │  fetch + Bearer token, 2.5s polling (objects/comments/presence)
  ▼
Next.js Route Handlers (app/api/**)  ── guard(): auth → board role → permission
  │
  ▼
lib/store.js  in-memory Maps (users, tokens, workspaces, boards{objects,comments,snapshots,presence,notifications})
```
Production path: Postgres (boards/objects/comments), Redis pub/sub + WebSockets for push realtime, Yjs/Automerge doc per board for true CRDT.

## Data model
- User{id,email,name} · Workspace{id,name,members{userId:role}} · Board{id,workspaceId,name,roles,objects,comments,snapshots,presence,notifications}
- Object{id,type,x,y,w,h,text,fill,lamport,deleted(tombstone)} · Comment{id,text,objectId,author,mentions} · Snapshot{id,name,at,objects[]}

## Conflict resolution (CRDT-style LWW)
Each object carries a Lamport timestamp. Server assigns/increments on write; a PATCH with a stale lamport is ignored (`merged:'stale-ignored'`), so concurrent editors converge on the highest-lamport value per object (last-writer-wins register per object). Deletes are tombstones so a stale edit cannot resurrect. Trade-off vs Yjs: simpler, testable, object-level (not character-level) granularity; offline edits queue in localStorage and replay, merging by lamport on reconnect.

## Realtime & presence
Polling every 2.5s (objects/comments/presence/snapshots/notifications); cursor position POSTed on mousemove, presence entries expire after 10s. Chosen over WebSockets for serverless (Vercel) compatibility; SSE/WS + Redis is the documented upgrade.

## Snapshots / history
Snapshot = deep copy of live objects. Restore replaces the object map atomically. Undo/redo in client keeps JSON stacks; AI operations push an undo frame before applying, so AI changes are one Ctrl+Z away.

## AI facilitator
Server endpoint `/api/boards/{id}/ai` with deterministic fallback (no key needed): cluster = group stickies by first significant word into labelled frames; diagram = parse comma/arrow steps into shapes+connectors; summarise = extract TODO/action stickies into an action-items sticky. Returns created object ids; client treats as undoable ops. An LLM provider can replace the heuristics behind the same interface.

## Trade-offs
In-memory store = zero-config eval/demo, resets on cold start, single-instance only. Demo password auth (seeded users) vs OAuth. SVG canvas (crisp export, DOM per object; ~2000 objects verified, canvas/WebGL renderer is the scale path).
