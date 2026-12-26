import {db,json,guard,pub} from '../../../../../../lib/store';
export async function PATCH(req,{params}){ const g=guard(req,params.id,'edit'); if(g.err) return g.err;
 const o=g.board.objects.get(params.oid); if(!o||o.deleted) return json({error:'object not found'},404);
 const b=await req.json().catch(()=>({}));
 // CRDT-style last-writer-wins: ignore stale lamport writes
 if(b.lamport!=null && b.lamport < o.lamport) return json({id:o.id,object:pub(o),merged:'stale-ignored'});
 for(const k of ['type','x','y','w','h','text','fill','shape']) if(b[k]!==undefined) o[k]=k==='text'||k==='type'||k==='fill'||k==='shape'?b[k]:+b[k];
 o.lamport=b.lamport!=null?Math.max(b.lamport,++db.lamport):++db.lamport;
 return json({id:o.id,object:pub(o)}); }
export async function DELETE(req,{params}){ const g=guard(req,params.id,'edit'); if(g.err) return g.err;
 const o=g.board.objects.get(params.oid); if(!o) return json({error:'object not found'},404);
 o.deleted=true; o.lamport=++db.lamport; return json({id:o.id,deleted:true}); }
