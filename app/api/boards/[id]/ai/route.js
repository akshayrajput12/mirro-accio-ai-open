import {db,json,uid,guard,pub} from '../../../../../lib/store';
// Deterministic AI facilitator fallback (no API key needed). Returns undoable ops; client applies via objects API.
export async function POST(req,{params}){ const g=guard(req,params.id,'edit'); if(g.err) return g.err;
 const {action,prompt}=await req.json().catch(()=>({}));
 const objs=[...g.board.objects.values()].filter(o=>!o.deleted);
 let created=[];
 const add=(type,x,y,text,fill)=>{const o={id:uid('obj'),type,x,y,w:220,h:120,text,fill:fill||'#D6E4FF',lamport:++db.lamport,deleted:false};g.board.objects.set(o.id,o);created.push(pub(o));};
 if(action==='cluster'){
   const themes={}; for(const o of objs.filter(o=>o.type==='sticky')){ const w=(o.text||'misc').toLowerCase().match(/[a-z]{4,}/g)?.[0]||'misc'; (themes[w]=themes[w]||[]).push(o); }
   let i=0; for(const [t,list] of Object.entries(themes)){ add('frame',80+i*280,520,'Theme: '+t+' ('+list.length+')','#EDE9FE');
     list.forEach((o,j)=>{o.x=100+i*280;o.y=580+j*140;o.lamport=++db.lamport;}); i++; }
 } else if(action==='diagram'){
   const steps=(prompt||'Start, Process, Review, Done').split(/,|->|→/).map(s=>s.trim()).filter(Boolean).slice(0,8);
   steps.forEach((s,i)=>{ add(i===0||i===steps.length-1?'ellipse':'rect',80+i*270,760,s,'#D1FAE5');
     if(i>0) add('connector',80+(i-1)*270+220,810,'→','#fff'); });
 } else if(action==='summarise'){
   const items=objs.filter(o=>/todo|action|fix|build|ship|review/i.test(o.text||'')).map(o=>'• '+o.text);
   add('sticky',80,980,'Action items:\n'+(items.join('\n')||'• No explicit action items found — add TODO stickies.'),'#FDE68A');
 } else return json({error:'unknown action'},400);
 return json({created,undoable:true,note:'Delete created ids to undo; client wraps in undo stack.'}); }
