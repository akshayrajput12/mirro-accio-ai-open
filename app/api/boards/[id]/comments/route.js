import {db,json,uid,guard} from '../../../../../lib/store';
export async function GET(req,{params}){ const g=guard(req,params.id,'view'); if(g.err) return g.err; return json({comments:g.board.comments}); }
export async function POST(req,{params}){ const g=guard(req,params.id,'comment'); if(g.err) return g.err;
 const {text,objectId}=await req.json().catch(()=>({})); if(!text) return json({error:'text required'},400);
 const mentions=[...text.matchAll(/@([\w.]+)/g)].map(m=>m[1]);
 const c={id:uid('c'),text,objectId:objectId||null,author:g.session.user.name,mentions,at:Date.now()};
 g.board.comments.push(c);
 for(const m of mentions) g.board.notifications.push({id:uid('n'),to:m,text:`${c.author} mentioned you: ${text}`,at:Date.now(),read:false});
 return json(c,201); }
