import {json,uid,guard,pub} from '../../../../../lib/store';
export async function GET(req,{params}){ const g=guard(req,params.id,'view'); if(g.err) return g.err;
 return json({snapshots:g.board.snapshots.map(s=>({id:s.id,name:s.name,at:s.at,count:s.objects.length}))}); }
export async function POST(req,{params}){ const g=guard(req,params.id,'edit'); if(g.err) return g.err;
 const b=await req.json().catch(()=>({}));
 if(b.restoreId){ const s=g.board.snapshots.find(x=>x.id===b.restoreId); if(!s) return json({error:'snapshot not found'},404);
   g.board.objects=new Map(s.objects.map(o=>[o.id,{...o,deleted:false}])); return json({restored:s.id,objects:s.objects}); }
 const s={id:uid('snap'),name:b.name||'Snapshot '+new Date().toISOString(),at:Date.now(),
   objects:[...g.board.objects.values()].filter(o=>!o.deleted).map(o=>({...o}))};
 g.board.snapshots.push(s); return json({id:s.id,name:s.name,count:s.objects.length},201); }
