import {db,json,uid,auth} from '../../../lib/store';
export async function GET(req){ if(!auth(req)) return json({error:'unauthorized'},401); return json({workspaces:db.workspaces}); }
export async function POST(req){ const s=auth(req); if(!s) return json({error:'unauthorized'},401);
 const {name}=await req.json().catch(()=>({})); const ws={id:uid('ws'),name:name||'Workspace',members:{[s.userId]:'owner'}};
 db.workspaces.push(ws); return json(ws,201); }
