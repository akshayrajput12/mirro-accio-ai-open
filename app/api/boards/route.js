import {db,json,uid,auth,seedBoard} from '../../../lib/store';
export async function GET(req){ if(!auth(req)) return json({error:'unauthorized'},401);
 return json({boards:[...db.boards.values()].map(b=>({id:b.id,name:b.name,workspaceId:b.workspaceId,objects:b.objects.size}))}); }
export async function POST(req){ const s=auth(req); if(!s) return json({error:'unauthorized'},401);
 const {name,workspaceId}=await req.json().catch(()=>({}));
 const b=seedBoard(uid('board'),workspaceId||'ws1',name||'Untitled Board'); b.roles[s.userId]='owner';
 return json({id:b.id,name:b.name},201); }
