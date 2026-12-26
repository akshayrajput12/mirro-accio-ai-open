'use client';
import {useEffect,useRef,useState,useCallback} from 'react';
const DEMO=[['owner@mirro.test','owner123'],['editor@mirro.test','editor123'],['commenter@mirro.test','comment123'],['viewer@mirro.test','viewer123']];
const COLORS=['#FFE58A','#FFD02F','#FFC7D6','#F16C7F','#BDE0FE','#4262FF','#C8F4C5','#2E9E5B','#E7C6FF','#FFD6A5','#FFFFFF','#050038'];
const AV=['#4262ff','#f16c7f','#2e9e5b','#ff9d00','#8b5cf6'];
const TOOLS=[['select','↖','Select (V)'],['hand','✋','Pan / hand (H)'],['sticky','🗒','Sticky note'],['shape','⬜','Shapes'],['text','T','Text'],['connector','↗','Connector'],['frame','▦','Frame'],['comment','💬','Comments']];
const SHAPES=[['rect','⬜','Rectangle'],['rounded','▢','Rounded'],['ellipse','⬭','Ellipse'],['diamond','◆','Diamond'],['triangle','▲','Triangle'],['star','★','Star']];
export default function Home(){
 const [token,setToken]=useState('');const [user,setUser]=useState(null);const [boardId,setBoardId]=useState('board_demo');
 const [title,setTitle]=useState('Demo Board');
 const [objs,setObjs]=useState([]);const [sel,setSel]=useState(null);const [view,setView]=useState({x:60,y:40,k:1});
 const [comments,setComments]=useState([]);const [presence,setPresence]=useState([]);const [snaps,setSnaps]=useState([]);
 const [notifs,setNotifs]=useState([]);const [msg,setMsg]=useState('');const [status,setStatus]=useState('Pick a demo login (top right)');
 const [tool,setTool]=useState('select');const [fill,setFill]=useState('#FFE58A');const [flyout,setFlyout]=useState(null);const [tab,setTab]=useState('ai');
 const undoStack=useRef([]);const redoStack=useRef([]);const drag=useRef(null);const svgRef=useRef(null);const queue=useRef([]);
 const api=useCallback(async(path,opts={})=>{const r=await fetch(path,{...opts,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,...(opts.headers||{})}});
   if(!r.ok) throw new Error((await r.json().catch(()=>({}))).error||r.status); return r.json();},[token]);
 const load=useCallback(async()=>{if(!token)return;try{const d=await api(`/api/boards/${boardId}/objects`);setObjs(d.objects);
   setComments((await api(`/api/boards/${boardId}/comments`)).comments);
   setPresence((await api(`/api/boards/${boardId}/presence`)).presence);
   setSnaps((await api(`/api/boards/${boardId}/snapshots`)).snapshots);
   setNotifs((await api(`/api/boards/${boardId}/notifications`)).notifications);}catch(e){setStatus(e.message)}},[api,boardId,token]);
 useEffect(()=>{load();const t=setInterval(load,2500);return()=>clearInterval(t)},[load]); // polling realtime
 useEffect(()=>{queue.current=JSON.parse(localStorage.getItem('mirro-queue')||'[]');
   const q=new URLSearchParams(location.search);if(q.get('board'))setBoardId(q.get('board'));
   const role=q.get('role');const d=DEMO.find(([e])=>e.startsWith(role||''));if(d)login(d[0],d[1]);},[]);
 async function login(email,password){const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
   const d=await r.json();if(r.ok){setToken(d.token);setUser(d.user);setStatus('Logged in as '+d.user.name)}else setStatus(d.error)}
 function pushUndo(){undoStack.current.push(JSON.stringify(objs));redoStack.current=[]}
 async function mutate(fn){pushUndo();try{await fn();await load()}catch(e){setStatus(e.message+' (queued offline)');
   queue.current.push({at:Date.now()});localStorage.setItem('mirro-queue',JSON.stringify(queue.current));}}
 const center=()=>({x:(420-view.x)/view.k,y:(220-view.y)/view.k});
 const add=(type,shape=null,text='New '+(shape||type))=>{const c=center();mutate(()=>api(`/api/boards/${boardId}/objects`,{method:'POST',
   body:JSON.stringify({type,shape,x:c.x,y:c.y,w:type==='frame'?460:210,h:type==='frame'?320:140,text,fill})}))};
 const patch=(o)=>api(`/api/boards/${boardId}/objects/${o.id}`,{method:'PATCH',body:JSON.stringify(o)}).catch(e=>setStatus(e.message));
 const del=()=>sel&&mutate(()=>api(`/api/boards/${boardId}/objects/${sel}`,{method:'DELETE'}));
 const dup=()=>{const o=objs.find(x=>x.id===sel);o&&mutate(()=>api(`/api/boards/${boardId}/objects`,{method:'POST',body:JSON.stringify({...o,x:o.x+30,y:o.y+30})}))};
 async function restore(json){const target=JSON.parse(json);
   for(const o of objs) await api(`/api/boards/${boardId}/objects/${o.id}`,{method:'DELETE'}).catch(()=>{});
   for(const o of target) await api(`/api/boards/${boardId}/objects`,{method:'POST',body:JSON.stringify(o)}).catch(()=>{}); load();}
 const undo=()=>{const s=undoStack.current.pop();if(s){redoStack.current.push(JSON.stringify(objs));restore(s)}};
 const redo=()=>{const s=redoStack.current.pop();if(s){undoStack.current.push(JSON.stringify(objs));restore(s)}};
 useEffect(()=>{const h=e=>{if(/INPUT|TEXTAREA/.test(document.activeElement?.tagName||''))return;
   if((e.ctrlKey||e.metaKey)&&e.key==='z')undo();if((e.ctrlKey||e.metaKey)&&e.key==='y')redo();
   if(e.key==='Delete'||e.key==='Backspace')del();if((e.ctrlKey||e.metaKey)&&e.key==='d'){e.preventDefault();dup()}
   if(e.key==='v')setTool('select');if(e.key==='h')setTool('hand')};
   window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)});
 const toWorld=e=>{const r=svgRef.current.getBoundingClientRect();return{x:(e.clientX-r.left-view.x)/view.k,y:(e.clientY-r.top-view.y)/view.k}};
 function onDown(e,o,mode){e.stopPropagation();if(tool==='hand'){drag.current={mode:'pan'};return}
   setSel(o.id);setTab('props');const p=toWorld(e);drag.current={mode,id:o.id,dx:p.x-o.x,dy:p.y-o.y,w:o.w,h:o.h,sx:p.x,sy:p.y}}
 function onMove(e){const p=toWorld(e);
   if(token&&Math.random()<.3)api(`/api/boards/${boardId}/presence`,{method:'POST',body:JSON.stringify(p)}).catch(()=>{});
   if(!drag.current)return;const d=drag.current;
   if(d.mode==='pan'){setView(v=>({...v,x:v.x+e.movementX,y:v.y+e.movementY}));return}
   setObjs(os=>os.map(o=>o.id!==d.id?o:d.mode==='resize'?{...o,w:Math.max(60,d.w+(p.x-d.sx)),h:Math.max(40,d.h+(p.y-d.sy))}:{...o,x:p.x-d.dx,y:p.y-d.dy}));}
 function onUp(){if(drag.current&&drag.current.id){const o=objs.find(x=>x.id===drag.current.id);if(o)patch(o)}drag.current=null}
 const zoom=f=>setView(v=>({...v,k:Math.max(.1,Math.min(4,v.k*f))}));
 const fit=()=>{if(!objs.length)return setView({x:60,y:40,k:1});
   const xs=objs.map(o=>o.x),ys=objs.map(o=>o.y),xe=objs.map(o=>o.x+o.w),ye=objs.map(o=>o.y+o.h);
   const w=Math.max(...xe)-Math.min(...xs),h=Math.max(...ye)-Math.min(...ys);
   const k=Math.min(900/Math.max(w,1),560/Math.max(h,1),1.5);
   setView({k,x:70-Math.min(...xs)*k,y:60-Math.min(...ys)*k})};
 async function ai(action){const prompt=action==='diagram'?window.prompt('Steps comma-separated','Idea, Build, Review, Ship'):null;
   pushUndo();try{const d=await api(`/api/boards/${boardId}/ai`,{method:'POST',body:JSON.stringify({action,prompt})});
   setStatus('AI '+action+': created '+d.created.length+' objects (Ctrl+Z undoes)');load()}catch(e){setStatus(e.message)}}
 function template(kind){const T={retro:[['frame','Sprint Retro'],['sticky','Went well'],['sticky','To improve'],['sticky','Action items']],
   journey:[['frame','User Journey'],['sticky','Discover'],['sticky','Onboard'],['sticky','Aha moment'],['sticky','Retain']],
   brainstorm:[['frame','Brainstorm'],['sticky','Wild idea'],['sticky','Crazy idea'],['sticky','Vote ⭐']],
   kanban:[['frame','Kanban'],['sticky','To do'],['sticky','Doing'],['sticky','Done']]};
   const items=T[kind];setFlyout(null);
   mutate(async()=>{for(let i=0;i<items.length;i++)await api(`/api/boards/${boardId}/objects`,{method:'POST',
     body:JSON.stringify({type:items[i][0],x:80+i*240,y:140,w:210,h:140,text:items[i][1],fill:COLORS[i%6]})})});}
 function exportSVG(){const blob=new Blob([new XMLSerializer().serializeToString(svgRef.current)],{type:'image/svg+xml'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mirro.svg';a.click()}
 function exportPNG(){const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=1600;c.height=1000;
   c.getContext('2d').drawImage(img,0,0,1600,1000);const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='mirro.png';a.click()};
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svgRef.current))}
 function pickTool(t){setTool(t);
   if(t==='sticky')add('sticky');else if(t==='text')add('text',null,'Type here');else if(t==='connector')add('connector',null,'');
   else if(t==='frame')add('frame',null,'Frame');
   else if(t==='shape')setFlyout(flyout==='shape'?null:'shape');
   else if(t==='comment'){setTab('comments')}else setFlyout(null)}
 const selObj=objs.find(o=>o.id===sel);
 const applyFill=c=>{setFill(c);if(selObj){pushUndo();patch({...selObj,fill:c}).then(load)}};
 const shareLink=role=>`${typeof location!=='undefined'?location.origin:''}/?board=${boardId}&role=${role}`;
 const mm=objs.length?{x:Math.min(...objs.map(o=>o.x))-100,y:Math.min(...objs.map(o=>o.y))-100,
   w:Math.max(...objs.map(o=>o.x+o.w))-Math.min(...objs.map(o=>o.x))+200,
   h:Math.max(...objs.map(o=>o.y+o.h))-Math.min(...objs.map(o=>o.y))+200}:{x:0,y:0,w:1000,h:700};
 const shapeEl=o=>{const s=o.shape||o.type,common={fill:o.fill,stroke:'rgba(5,0,56,.25)'};
   if(s==='ellipse')return <ellipse cx={o.x+o.w/2} cy={o.y+o.h/2} rx={o.w/2} ry={o.h/2} {...common}/>;
   if(s==='diamond')return <polygon points={`${o.x+o.w/2},${o.y} ${o.x+o.w},${o.y+o.h/2} ${o.x+o.w/2},${o.y+o.h} ${o.x},${o.y+o.h/2}`} {...common}/>;
   if(s==='triangle')return <polygon points={`${o.x+o.w/2},${o.y} ${o.x+o.w},${o.y+o.h} ${o.x},${o.y+o.h}`} {...common}/>;
   if(s==='star'){const cx=o.x+o.w/2,cy=o.y+o.h/2,R=Math.min(o.w,o.h)/2,r=R*.45;
     const pts=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,rad=i%2?r:R;return `${cx+rad*Math.cos(a)},${cy+rad*Math.sin(a)}`}).join(' ');
     return <polygon points={pts} {...common}/>;}
   return <rect x={o.x} y={o.y} width={o.w} height={o.h} rx={o.type==='sticky'?3:s==='rounded'?26:6}
     fill={o.type==='frame'?'rgba(255,255,255,.6)':o.type==='text'?'transparent':o.fill}
     stroke={o.type==='frame'?'#9a9ab0':o.type==='text'?'transparent':'rgba(5,0,56,.25)'}
     strokeDasharray={o.type==='frame'?'8 6':'none'} style={{filter:o.type==='sticky'?'drop-shadow(0 3px 5px rgba(5,0,56,.18))':'none'}}/>};
 return <div className="app">
  <header className="topbar">
   <div className="logo"><span className="logoMark">M</span>Mirro</div>
   <input className="boardTitle" value={title} onChange={e=>setTitle(e.target.value)} title="Board title (editable)"/>
   <div className="topMid">
    <button className="iconBtn" title="Undo Ctrl+Z" onClick={undo}>↩</button>
    <button className="iconBtn" title="Redo Ctrl+Y" onClick={redo}>↪</button>
    <button className="iconBtn" title="Templates" onClick={()=>setFlyout(flyout==='templates'?null:'templates')}>▦</button>
    <button className="iconBtn" title="New board" onClick={async()=>{const d=await api('/api/boards',{method:'POST',body:JSON.stringify({name:title})});setBoardId(d.id);setStatus('New board '+d.id)}}>＋</button>
    <button className="iconBtn" title="Export PNG" onClick={exportPNG}>⬇</button>
    <button className="iconBtn" title="Export SVG" onClick={exportSVG}>◇</button>
   </div>
   <span className="status">{status}</span><div className="spacer"/>
   {DEMO.map(([e,p])=><button key={e} className={'loginBtn'+(user&&user.email===e?' on':'')} onClick={()=>login(e,p)}>{e.split('@')[0]}</button>)}
   <div className="avatars">{presence.slice(0,5).map((p,i)=><span key={p.userId} className="avatar" title={`${p.name} (${p.role})`} style={{background:AV[i%5]}}>{p.name[0]}</span>)}
    {user&&<span className="avatar" title={user.name} style={{background:'#050038'}}>{user.name[0]}</span>}</div>
   <button className="shareBtn" onClick={()=>{setTab('share')}}>Share</button>
  </header>
  <div className="stage">
   <div className={'canvas'+(tool==='hand'?' hand':'')}>
    <nav className="toolbar">
     {TOOLS.map(([t,icon,label],i)=><span key={t}>{i===2&&<div className="toolSep"/>}
       <button className={'tool'+(tool===t?' on':'')} onClick={()=>pickTool(t)}>{icon}<span className="tip">{label}</span></button></span>)}
     <div className="toolSep"/>
     <button className="tool" title="Fill colour" onClick={()=>setFlyout(flyout==='color'?null:'color')}>
       <span style={{width:20,height:20,borderRadius:'50%',background:fill,border:'2px solid rgba(5,0,56,.2)',display:'block'}}/><span className="tip">Colour</span></button>
     <button className="tool" onClick={()=>setFlyout(flyout==='templates'?null:'templates')}>✦<span className="tip">Templates</span></button>
     <button className="tool" onClick={()=>setTab('ai')}>🤖<span className="tip">AI facilitator</span></button>
    </nav>
    {flyout==='shape'&&<div className="flyout"><h3>Shapes</h3><div className="shapeGrid">
      {SHAPES.map(([s,icon,label])=><button key={s} className="shapeBtn" title={label}
        onClick={()=>{add(s==='ellipse'?'ellipse':'rect',s,label);setFlyout(null)}}>{icon}</button>)}</div>
      <p className="hint">Click a shape to place it at board centre, then drag / resize.</p></div>}
    {flyout==='color'&&<div className="flyout"><h3>Fill colour</h3><div className="swatches">
      {COLORS.map(c=><button key={c} className={'swatch'+(fill===c?' on':'')} style={{background:c}} onClick={()=>applyFill(c)}/>)}
      </div><input type="color" value={fill} onChange={e=>applyFill(e.target.value)}/>
      <p className="hint">Applies to selected object, else next object created.</p></div>}
    {flyout==='templates'&&<div className="flyout"><h3>Templates</h3>
      {[['retro','Sprint Retro','Went well · To improve · Actions'],['journey','User Journey','Discover → Retain'],
        ['brainstorm','Brainstorm','Ideas + voting'],['kanban','Kanban','To do · Doing · Done']].map(([k,n,d])=>
        <button key={k} className="tplCard" onClick={()=>template(k)}><b>{n}</b><span>{d}</span></button>)}</div>}
    <svg ref={svgRef} width="100%" height="100%" onMouseMove={onMove} onMouseUp={onUp}
      onMouseDown={e=>{setSel(null);setFlyout(null);drag.current={mode:'pan'}}}
      onWheel={e=>zoom(e.deltaY<0?1.1:.9)}>
     <g transform={`translate(${view.x},${view.y}) scale(${view.k})`}>
      {objs.map(o=><g key={o.id} onMouseDown={e=>onDown(e,o,'move')}
        onDoubleClick={()=>{const t=window.prompt('Text',o.text);if(t!=null){pushUndo();patch({...o,text:t}).then(load)}}}>
       {o.type==='connector'
        ?<line x1={o.x} y1={o.y} x2={o.x+o.w} y2={o.y} stroke="#050038" strokeWidth="3" markerEnd="url(#arr)"/>
        :shapeEl(o)}
       {o.type!=='connector'&&<foreignObject x={o.x+6} y={o.y+6} width={Math.max(o.w-12,10)} height={Math.max(o.h-12,10)}>
         <div className="objText" style={{fontWeight:o.type==='frame'?700:500,alignItems:o.type==='frame'?'flex-start':'center'}}>{o.text}</div></foreignObject>}
       {sel===o.id&&<><rect className="selBox" x={o.x-4} y={o.y-4} width={o.w+8} height={o.h+8}/>
         <rect className="handle" x={o.x+o.w-6} y={o.y+o.h-6} width="13" height="13" onMouseDown={e=>onDown(e,o,'resize')}/></>}
      </g>)}
      {presence.map((p,i)=><g key={p.userId}><path d={`M${p.x},${p.y} l14,14 l-6,1 l3,7 l-4,2 l-3,-7 l-5,5 z`} fill={AV[i%5]}/>
        <text x={p.x+16} y={p.y+22} fontSize="13" fill="#050038">{p.name} ({p.role})</text></g>)}
     </g><defs><marker id="arr" markerWidth="8" markerHeight="8" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#050038"/></marker></defs>
    </svg>
    <div className="zoomBar">
     <button title="Zoom out" onClick={()=>zoom(1/1.2)}>−</button>
     <span className="zoomPct">{Math.round(view.k*100)}%</span>
     <button title="Zoom in" onClick={()=>zoom(1.2)}>＋</button>
     <button title="Fit to content" onClick={fit} style={{width:'auto',padding:'0 9px',fontSize:12,fontWeight:600}}>Fit</button>
     <button title="Reset 100%" onClick={()=>setView({x:60,y:40,k:1})} style={{width:'auto',padding:'0 9px',fontSize:12,fontWeight:600}}>100%</button>
    </div>
    <div className="minimap"><span className="mmTitle">MAP</span>
     <svg width="170" height="110" viewBox={`${mm.x} ${mm.y} ${mm.w} ${mm.h}`} preserveAspectRatio="xMidYMid meet">
      {objs.map(o=><rect key={o.id} x={o.x} y={o.y} width={o.w} height={o.h} fill={o.fill} stroke="rgba(5,0,56,.3)"/>)}
      <rect x={-view.x/view.k} y={-view.y/view.k} width={900/view.k} height={560/view.k} fill="none" stroke="#4262ff" strokeWidth={mm.w/80}/>
     </svg></div>
   </div>
   <aside className="panel">
    <div className="tabs">{[['ai','AI'],['props','Props'],['share','Share'],['comments','Chat'],['history','History']].map(([k,n])=>
      <button key={k} className={'tab'+(tab===k?' on':'')} onClick={()=>setTab(k)}>{n}</button>)}</div>
    {tab==='ai'&&<><h3>🤖 AI Facilitator</h3>
      <button className="act" onClick={()=>ai('cluster')}>Cluster stickies → themes</button>
      <button className="act" onClick={()=>ai('diagram')}>Text → diagram</button>
      <button className="act" onClick={()=>ai('summarise')}>Summarise action items</button>
      <p className="hint">Deterministic fallback, no API key needed. AI ops are ordinary board objects — everyone sees them live, Ctrl+Z undoes.</p>
      <h3>Presence</h3>{presence.map((p,i)=><div key={p.userId}><span style={{color:AV[i%5]}}>●</span> {p.name} ({p.role})</div>)}
      {!presence.length&&<p className="hint">Move your cursor on the board; open a Share link in another tab to see live cursors.</p>}</>}
    {tab==='props'&&<><h3>Properties</h3>{selObj?<>
      <p className="hint">{selObj.type}{selObj.shape?' · '+selObj.shape:''} · {Math.round(selObj.x)},{Math.round(selObj.y)} · {Math.round(selObj.w)}×{Math.round(selObj.h)}</p>
      <textarea value={selObj.text} onChange={e=>setObjs(os=>os.map(o=>o.id===sel?{...o,text:e.target.value}:o))}
        onBlur={()=>patch(selObj)} rows={3} style={{width:'100%'}}/>
      <div className="swatches">{COLORS.map(c=><button key={c} className={'swatch'+(selObj.fill===c?' on':'')} style={{background:c}} onClick={()=>applyFill(c)}/>)}</div>
      <input type="color" value={selObj.fill||'#FFE58A'} onChange={e=>applyFill(e.target.value)}/>
      <div style={{height:10}}/><button className="ghost" onClick={dup}>Duplicate (Ctrl+D)</button>
      <button className="ghost" onClick={del}>Delete</button></>
      :<p className="hint">Click an object. Drag to move, corner handle to resize, double-click to edit. Drag background / hand tool (H) to pan, wheel to zoom. Shortcuts: V select, H hand, Ctrl+Z/Y/D, Delete.</p>}</>}
    {tab==='share'&&<><h3>Share this board</h3>
      <p className="hint">Role links open this board signed in as that demo role. Roles are enforced server-side — viewer/commenter cannot edit objects even via API.</p>
      {['owner','editor','commenter','viewer'].map(r=><div className="shareRow" key={r}>
        <span className="roleTag">{r}</span><input readOnly value={shareLink(r)} onFocus={e=>e.target.select()}/>
        <button className="loginBtn" onClick={()=>{navigator.clipboard?.writeText(shareLink(r));setStatus(r+' link copied')}}>Copy</button></div>)}
      <p className="hint">Board: {boardId} · Title: {title}</p></>}
    {tab==='comments'&&<><h3>Comments</h3>
      <div className="row"><input value={msg} onChange={e=>setMsg(e.target.value)} placeholder="@editor nice work" style={{flex:1}}/>
       <button className="shareBtn" onClick={async()=>{try{await api(`/api/boards/${boardId}/comments`,{method:'POST',body:JSON.stringify({text:msg,objectId:sel})});setMsg('');load()}catch(e){setStatus(e.message)}}}>Post</button></div>
      {comments.map(c=><p className="comment" key={c.id}><b>{c.author}:</b> {c.text}</p>)}
      <h3>Notifications</h3>{notifs.map(n=><p key={n.id} className="hint">@{n.to}: {n.text}</p>)}</>}
    {tab==='history'&&<><h3>Version history</h3>
      <button className="act" onClick={()=>mutate(()=>api(`/api/boards/${boardId}/snapshots`,{method:'POST',body:JSON.stringify({})}))}>Save snapshot</button>
      {snaps.map(s=><div key={s.id} className="row" style={{justifyContent:'space-between',marginBottom:6}}>
        <span className="hint">{s.name} ({s.count} objects)</span>
        <button className="loginBtn" onClick={()=>mutate(()=>api(`/api/boards/${boardId}/snapshots`,{method:'POST',body:JSON.stringify({restoreId:s.id})}))}>Restore</button></div>)}
      <p className="hint">Offline queue: {queue.current.length} pending (localStorage), merges on reconnect.</p></>}
   </aside>
  </div>
 </div>;
}
