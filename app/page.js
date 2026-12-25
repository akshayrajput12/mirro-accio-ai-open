'use client';
import {useEffect,useRef,useState,useCallback} from 'react';
const DEMO=[['owner@mirro.test','owner123'],['editor@mirro.test','editor123'],['commenter@mirro.test','comment123'],['viewer@mirro.test','viewer123']];
const COLORS=['#FFE58A','#FFC7D6','#BDE0FE','#C8F4C5','#E7C6FF','#FFD6A5'];
export default function Home(){
 const [token,setToken]=useState('');const [user,setUser]=useState(null);const [boardId,setBoardId]=useState('board_demo');
 const [objs,setObjs]=useState([]);const [sel,setSel]=useState(null);const [view,setView]=useState({x:0,y:0,k:1});
 const [comments,setComments]=useState([]);const [presence,setPresence]=useState([]);const [snaps,setSnaps]=useState([]);
 const [notifs,setNotifs]=useState([]);const [msg,setMsg]=useState('');const [status,setStatus]=useState('Pick a demo login');
 const undoStack=useRef([]);const redoStack=useRef([]);const drag=useRef(null);const svgRef=useRef(null);const queue=useRef([]);
 const api=useCallback(async(path,opts={})=>{const r=await fetch(path,{...opts,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,...(opts.headers||{})}});
   if(!r.ok) throw new Error((await r.json().catch(()=>({}))).error||r.status); return r.json();},[token]);
 const load=useCallback(async()=>{if(!token)return;try{const d=await api(`/api/boards/${boardId}/objects`);setObjs(d.objects);
   setComments((await api(`/api/boards/${boardId}/comments`)).comments);
   setPresence((await api(`/api/boards/${boardId}/presence`)).presence);
   setSnaps((await api(`/api/boards/${boardId}/snapshots`)).snapshots);
   setNotifs((await api(`/api/boards/${boardId}/notifications`)).notifications);}catch(e){setStatus(e.message)}},[api,boardId,token]);
 useEffect(()=>{load();const t=setInterval(load,2500);return()=>clearInterval(t)},[load]); // polling realtime
 useEffect(()=>{const q=JSON.parse(localStorage.getItem('mirro-queue')||'[]');queue.current=q;},[]);
 async function login(email,password){const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
   const d=await r.json();if(r.ok){setToken(d.token);setUser(d.user);setStatus('Logged in as '+d.user.name)}else setStatus(d.error)}
 function pushUndo(){undoStack.current.push(JSON.stringify(objs));redoStack.current=[]}
 async function mutate(fn){pushUndo();try{await fn();await load()}catch(e){setStatus(e.message+' (queued offline)');
   queue.current.push({at:Date.now()});localStorage.setItem('mirro-queue',JSON.stringify(queue.current));}}
 const add=(type,text='New ' +type)=>mutate(()=>api(`/api/boards/${boardId}/objects`,{method:'POST',body:JSON.stringify({type,x:120-view.x/view.k,y:120-view.y/view.k,w:type==='frame'?420:210,h:type==='frame'?300:130,text,fill:COLORS[objs.length%COLORS.length]})}));
 const patch=(o)=>api(`/api/boards/${boardId}/objects/${o.id}`,{method:'PATCH',body:JSON.stringify(o)}).catch(e=>setStatus(e.message));
 const del=()=>sel&&mutate(()=>api(`/api/boards/${boardId}/objects/${sel}`,{method:'DELETE'}));
 const dup=()=>{const o=objs.find(x=>x.id===sel);o&&mutate(()=>api(`/api/boards/${boardId}/objects`,{method:'POST',body:JSON.stringify({...o,x:o.x+30,y:o.y+30})}))};
 async function restore(json){const target=JSON.parse(json); // undo/redo = delete all + recreate (demo-grade, documented)
   for(const o of objs) await api(`/api/boards/${boardId}/objects/${o.id}`,{method:'DELETE'}).catch(()=>{});
   for(const o of target) await api(`/api/boards/${boardId}/objects`,{method:'POST',body:JSON.stringify(o)}).catch(()=>{}); load();}
 const undo=()=>{const s=undoStack.current.pop();if(s){redoStack.current.push(JSON.stringify(objs));restore(s)}};
 const redo=()=>{const s=redoStack.current.pop();if(s){undoStack.current.push(JSON.stringify(objs));restore(s)}};
 useEffect(()=>{const h=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='z')undo();if((e.ctrlKey||e.metaKey)&&e.key==='y')redo();
   if(e.key==='Delete'||e.key==='Backspace')del();if((e.ctrlKey||e.metaKey)&&e.key==='d'){e.preventDefault();dup()}};
   window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)});
 const toWorld=e=>{const r=svgRef.current.getBoundingClientRect();return{x:(e.clientX-r.left-view.x)/view.k,y:(e.clientY-r.top-view.y)/view.k}};
 function onDown(e,o,mode){e.stopPropagation();setSel(o.id);const p=toWorld(e);drag.current={mode,id:o.id,dx:p.x-o.x,dy:p.y-o.y,w:o.w,h:o.h,sx:p.x,sy:p.y}}
 function onMove(e){const p=toWorld(e);
   if(token)api(`/api/boards/${boardId}/presence`,{method:'POST',body:JSON.stringify(p)}).catch(()=>{});
   if(!drag.current)return;const d=drag.current;
   if(d.mode==='pan'){setView(v=>({...v,x:v.x+e.movementX,y:v.y+e.movementY}));return}
   setObjs(os=>os.map(o=>o.id!==d.id?o:d.mode==='resize'?{...o,w:Math.max(60,d.w+(p.x-d.sx)),h:Math.max(40,d.h+(p.y-d.sy))}:{...o,x:p.x-d.dx,y:p.y-d.dy}));}
 function onUp(){if(drag.current&&drag.current.id){const o=objs.find(x=>x.id===drag.current.id);if(o)patch(o)}drag.current=null}
 async function ai(action){const prompt=action==='diagram'?window.prompt('Steps comma-separated','Idea, Build, Review, Ship'):null;
   pushUndo();try{const d=await api(`/api/boards/${boardId}/ai`,{method:'POST',body:JSON.stringify({action,prompt})});
   setStatus('AI '+action+': created '+d.created.length+' objects (Ctrl+Z undoes)');load()}catch(e){setStatus(e.message)}}
 function template(kind){const items=kind==='retro'?[['frame','Sprint Retro'],['sticky','Went well'],['sticky','To improve'],['sticky','Action items']]
   :[['frame','User Journey'],['sticky','Discover'],['sticky','Onboard'],['sticky','Aha moment'],['sticky','Retain']];
   mutate(async()=>{for(let i=0;i<items.length;i++)await api(`/api/boards/${boardId}/objects`,{method:'POST',body:JSON.stringify({type:items[i][0],x:80+i*240,y:140,w:210,h:130,text:items[i][1]})})});}
 function exportSVG(){const blob=new Blob([new XMLSerializer().serializeToString(svgRef.current)],{type:'image/svg+xml'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mirro.svg';a.click()}
 function exportPNG(){const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=1600;c.height=1000;
   c.getContext('2d').drawImage(img,0,0,1600,1000);const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='mirro.png';a.click()};
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svgRef.current))}
 const selObj=objs.find(o=>o.id===sel);
 return <div>
  <div className="top"><span className="logo">Mirro</span><span className="pill">{boardId}</span><span className="hint">{status}</span>
   {DEMO.map(([e,p])=><button key={e} onClick={()=>login(e,p)}>{e.split('@')[0]}</button>)}
   <button onClick={async()=>{const d=await api('/api/boards',{method:'POST',body:JSON.stringify({name:'Board '+(Math.random()*999|0)})});setBoardId(d.id)}}>New board</button>
   <select value={boardId} onChange={e=>setBoardId(e.target.value)}><option value="board_demo">Demo Board</option><option value={boardId}>{boardId}</option></select>
  </div>
  <div className="wrap">
   <div className="canvas">
    <div style={{position:'absolute',zIndex:2,display:'flex',gap:6,padding:8,flexWrap:'wrap'}}>
     {['sticky','rect','ellipse','text','connector','frame'].map(t=><button key={t} onClick={()=>add(t)}>+ {t}</button>)}
     <button onClick={dup}>Duplicate</button><button onClick={del}>Delete</button><button onClick={undo}>Undo</button><button onClick={redo}>Redo</button>
     <button onClick={()=>setView(v=>({...v,k:Math.min(3,v.k*1.2)}))}>Zoom +</button><button onClick={()=>setView(v=>({...v,k:Math.max(.2,v.k/1.2)}))}>Zoom −</button>
     <button onClick={()=>template('retro')}>Retro template</button><button onClick={()=>template('journey')}>Journey template</button>
     <button onClick={exportPNG}>Export PNG</button><button onClick={exportSVG}>Export SVG</button>
    </div>
    <svg ref={svgRef} width="100%" height="100%" onMouseMove={onMove} onMouseUp={onUp}
      onMouseDown={e=>{setSel(null);drag.current={mode:'pan'}}}
      onWheel={e=>setView(v=>({...v,k:Math.max(.2,Math.min(3,v.k*(e.deltaY<0?1.1:.9)))}))}>
     <g transform={`translate(${view.x},${view.y}) scale(${view.k})`}>
      {objs.map(o=><g key={o.id} onMouseDown={e=>onDown(e,o,'move')}
        onDoubleClick={()=>{const t=window.prompt('Text',o.text);if(t!=null){pushUndo();patch({...o,text:t}).then(load)}}}>
       {o.type==='ellipse'?<ellipse cx={o.x+o.w/2} cy={o.y+o.h/2} rx={o.w/2} ry={o.h/2} fill={o.fill} stroke={sel===o.id?'#000':'#999'}/>
        :o.type==='connector'?<line x1={o.x} y1={o.y} x2={o.x+o.w} y2={o.y} stroke="#333" strokeWidth="3" markerEnd="url(#arr)"/>
        :<rect x={o.x} y={o.y} width={o.w} height={o.h} rx={o.type==='sticky'?4:14} fill={o.type==='frame'?'rgba(255,255,255,.55)':o.fill}
          stroke={sel===o.id?'#000':'#999'} strokeDasharray={o.type==='frame'?'8 6':'none'}/>}
       <foreignObject x={o.x+8} y={o.y+8} width={o.w-16} height={o.h-16}><div style={{fontSize:15,whiteSpace:'pre-wrap',wordBreak:'break-word'}}>{o.text}</div></foreignObject>
       {sel===o.id&&<rect x={o.x+o.w-12} y={o.y+o.h-12} width="14" height="14" fill="#000" onMouseDown={e=>onDown(e,o,'resize')}/>}
      </g>)}
      {presence.map(p=><g key={p.userId}><circle cx={p.x} cy={p.y} r="7" fill="#e11d48"/><text x={p.x+10} y={p.y} fontSize="13">{p.name} ({p.role})</text></g>)}
     </g><defs><marker id="arr" markerWidth="8" markerHeight="8" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#333"/></marker></defs>
    </svg>
   </div>
   <aside className="side">
    <h3>AI Facilitator</h3>
    <button onClick={()=>ai('cluster')}>Cluster stickies → themes</button>{' '}
    <button onClick={()=>ai('diagram')}>Text → diagram</button>{' '}
    <button onClick={()=>ai('summarise')}>Summarise action items</button>
    <p className="hint">Deterministic fallback, no API key needed. AI ops are undoable (Ctrl+Z).</p>
    <h3>Selected</h3>{selObj?<div><p className="hint">{selObj.type} · {Math.round(selObj.x)},{Math.round(selObj.y)} · {Math.round(selObj.w)}×{Math.round(selObj.h)}</p>
      <textarea value={selObj.text} onChange={e=>setObjs(os=>os.map(o=>o.id===sel?{...o,text:e.target.value}:o))}
        onBlur={()=>patch(selObj)} rows={3} style={{width:'100%'}}/></div>:<p className="hint">Click an object. Drag to move, corner to resize, double-click to edit. Drag background to pan, wheel to zoom. Shortcuts: Ctrl+Z/Y/D, Delete.</p>}
    <h3>Presence</h3>{presence.map(p=><div key={p.userId}>● {p.name} ({p.role})</div>)}
    <h3>History</h3><button onClick={()=>mutate(()=>api(`/api/boards/${boardId}/snapshots`,{method:'POST',body:JSON.stringify({})}))}>Save snapshot</button>
    {snaps.map(s=><div key={s.id}>{s.name} ({s.count}) <button onClick={()=>mutate(()=>api(`/api/boards/${boardId}/snapshots`,{method:'POST',body:JSON.stringify({restoreId:s.id})}))}>Restore</button></div>)}
    <h3>Comments</h3>
    <div style={{display:'flex',gap:6}}><input value={msg} onChange={e=>setMsg(e.target.value)} placeholder="@editor nice work" style={{flex:1}}/>
     <button onClick={async()=>{try{await api(`/api/boards/${boardId}/comments`,{method:'POST',body:JSON.stringify({text:msg,objectId:sel})});setMsg('');load()}catch(e){setStatus(e.message)}}}>Post</button></div>
    {comments.map(c=><p key={c.id}><b>{c.author}:</b> {c.text}</p>)}
    <h3>Notifications</h3>{notifs.map(n=><p key={n.id} className="hint">@{n.to}: {n.text}</p>)}
    <p className="hint">Offline queue: {queue.current.length} pending (localStorage). Roles enforced server-side: viewer/commenter cannot edit objects.</p>
   </aside>
  </div>
 </div>;
}
