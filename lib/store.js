// In-memory store (demo/eval). Production swap: Postgres + Redis pub/sub (see ARCHITECTURE.md).
import crypto from 'crypto';
const g = globalThis;
if (!g.__mirro) {
  g.__mirro = {
    users: [
      { id:'u_owner', email:'owner@mirro.test', password:'owner123', name:'Olivia Owner' },
      { id:'u_editor', email:'editor@mirro.test', password:'editor123', name:'Eddie Editor' },
      { id:'u_commenter', email:'commenter@mirro.test', password:'comment123', name:'Cora Commenter' },
      { id:'u_viewer', email:'viewer@mirro.test', password:'viewer123', name:'Vic Viewer' },
    ],
    tokens: new Map(), // token -> {userId, boardId?, role?}
    workspaces: [{ id:'ws1', name:'Demo Workspace', members:{u_owner:'owner',u_editor:'editor',u_commenter:'commenter',u_viewer:'viewer'} }],
    boards: new Map(), lamport: 0,
  };
}
export const db = g.__mirro;
export const uid = (p='id') => p+'_'+crypto.randomBytes(6).toString('hex');
export const token = () => crypto.randomBytes(24).toString('hex');
if(!db.boards.has('board_demo')) seedBoard('board_demo','ws1','Demo Board');
export function seedBoard(id, workspaceId, name){
  const b = { id, workspaceId, name, objects:new Map(), comments:[], snapshots:[], presence:new Map(), notifications:[],
    roles:{u_owner:'owner',u_editor:'editor',u_commenter:'commenter',u_viewer:'viewer'}, createdAt:Date.now() };
  const demo=[['sticky',80,80,'Welcome to Mirro 👋'],['sticky',320,80,'Double-click to edit text'],['rect',80,280,'Shape'],['frame',560,80,'Frame: Sprint Retro']];
  for(const [type,x,y,text] of demo){ const oid=uid('obj'); b.objects.set(oid,{id:oid,type,x,y,w:200,h:130,text,fill:'#FFE58A',lamport:++g.__mirro.lamport,deleted:false}); }
  g.__mirro.boards.set(id,b); return b;
}
export function auth(req){
  const h = req.headers.get('authorization')||'';
  const t = h.replace(/^Bearer\s+/i,'');
  const s = db.tokens.get(t); if(!s) return null;
  return { ...s, user: db.users.find(u=>u.id===s.userId) };
}
export function roleFor(board, session){
  if(!session) return null;
  if(session.boardId && session.boardId!==board.id) return null;
  if(session.role) return session.role;
  return board.roles[session.userId] || null;
}
export const canEdit = r => r==='owner'||r==='editor';
export const canComment = r => !!r; // viewer may comment? spec: commenter role exists; viewer read-only below
export function pub(o){ return {id:o.id,type:o.type,x:o.x,y:o.y,w:o.w,h:o.h,text:o.text||'',fill:o.fill||'#FFE58A',shape:o.shape||null,lamport:o.lamport}; }
export function json(data,status=200){ return Response.json(data,{status}); }
export function guard(req, boardId, need){
  const board=db.boards.get(boardId); if(!board) return {err:json({error:'board not found'},404)};
  const s=auth(req); if(!s) return {err:json({error:'unauthorized'},401)};
  const role=roleFor(board,s); if(!role) return {err:json({error:'forbidden'},403)};
  if(need==='edit' && !canEdit(role)) return {err:json({error:'forbidden: role cannot edit objects'},403)};
  if(need==='comment' && role==='viewer') return {err:json({error:'forbidden: viewer cannot comment'},403)};
  return {board,session:s,role};
}
