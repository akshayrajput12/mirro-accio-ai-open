import {json,guard} from '../../../../../lib/store';
export async function GET(req,{params}){ const g=guard(req,params.id,'view'); if(g.err) return g.err;
 const now=Date.now(); return json({presence:[...g.board.presence.values()].filter(p=>now-p.at<10000)}); }
export async function POST(req,{params}){ const g=guard(req,params.id,'view'); if(g.err) return g.err;
 const {x,y}=await req.json().catch(()=>({}));
 g.board.presence.set(g.session.userId,{userId:g.session.userId,name:g.session.user.name,role:g.role,x:+x||0,y:+y||0,at:Date.now()});
 return json({ok:true}); }
