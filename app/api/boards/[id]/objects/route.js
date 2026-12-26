import {db,json,uid,guard,pub} from '../../../../../lib/store';
export async function GET(req,{params}){ const g=guard(req,params.id,'view'); if(g.err) return g.err;
 return json({objects:[...g.board.objects.values()].filter(o=>!o.deleted).map(pub)}); }
export async function POST(req,{params}){ const g=guard(req,params.id,'edit'); if(g.err) return g.err;
 const b=await req.json().catch(()=>({}));
 const o={id:uid('obj'),type:b.type||'sticky',x:+b.x||0,y:+b.y||0,w:+b.w||200,h:+b.h||130,text:b.text||'',fill:b.fill||'#FFE58A',shape:b.shape||null,lamport:++db.lamport,deleted:false};
 g.board.objects.set(o.id,o); return json({id:o.id,object:pub(o)},201); }
