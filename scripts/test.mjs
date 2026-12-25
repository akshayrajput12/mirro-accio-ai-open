const B=process.env.BASE||'http://localhost:3000';
let pass=0,fail=0;const ok=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};
const j=async(p,o={})=>{const r=await fetch(B+p,{...o,headers:{'Content-Type':'application/json',...(o.headers||{})}});return{status:r.status,body:await r.json().catch(()=>({}))}};
const s=await j('/api/eval/session',{method:'POST'});ok('eval session 200',s.status===200);
const {board_id,owner_token,editor_token,commenter_token,viewer_token}=s.body;
ok('eval fields',!!(board_id&&owner_token&&editor_token&&commenter_token&&viewer_token));
const H=t=>({Authorization:'Bearer '+t});
let r=await j(`/api/boards/${board_id}/objects`,{headers:H(owner_token)});ok('GET objects',r.status===200&&Array.isArray(r.body.objects));
r=await j(`/api/boards/${board_id}/objects`,{method:'POST',headers:H(editor_token),body:JSON.stringify({type:'sticky',x:10,y:20,w:200,h:120,text:'hello'})});
ok('POST create editor',r.status===201&&!!r.body.id);const oid=r.body.id;
r=await j(`/api/boards/${board_id}/objects/${oid}`,{method:'PATCH',headers:H(owner_token),body:JSON.stringify({x:99,text:'moved'})});
ok('PATCH owner',r.status===200&&r.body.object.x===99);
r=await j(`/api/boards/${board_id}/objects`,{method:'POST',headers:H(viewer_token),body:JSON.stringify({type:'sticky',x:0,y:0,w:10,h:10,text:'x'})});
ok('viewer create 403',r.status===403);
r=await j(`/api/boards/${board_id}/objects/${oid}`,{method:'PATCH',headers:H(commenter_token),body:JSON.stringify({x:1})});
ok('commenter patch 403',r.status===403);
r=await j(`/api/boards/${board_id}/comments`,{method:'POST',headers:H(commenter_token),body:JSON.stringify({text:'@editor hi'})});
ok('commenter comment 201',r.status===201);
r=await j(`/api/boards/${board_id}/comments`,{method:'POST',headers:H(viewer_token),body:JSON.stringify({text:'hi'})});
ok('viewer comment 403',r.status===403);
r=await j(`/api/boards/${board_id}/objects`);ok('no auth 401',r.status===401);
for(const a of ['cluster','diagram','summarise']){r=await j(`/api/boards/${board_id}/ai`,{method:'POST',headers:H(owner_token),body:JSON.stringify({action:a,prompt:'A,B,C'})});ok('AI '+a,r.status===200&&r.body.created.length>0)}
r=await j(`/api/boards/${board_id}/snapshots`,{method:'POST',headers:H(owner_token),body:JSON.stringify({name:'t'})});ok('snapshot',r.status===201);
const snap=r.body.id;r=await j(`/api/boards/${board_id}/snapshots`,{method:'POST',headers:H(owner_token),body:JSON.stringify({restoreId:snap})});ok('restore',r.status===200);
// perf: 2000 objects (batch sequential creates on fresh board)
const s2=await j('/api/eval/session',{method:'POST'});const t0=Date.now();
for(let i=0;i<2000;i+=200){await Promise.all(Array.from({length:200},(_,k)=>j(`/api/boards/${s2.body.board_id}/objects`,{method:'POST',headers:H(s2.body.owner_token),body:JSON.stringify({type:'sticky',x:i+k,y:0,w:100,h:80,text:'n'+(i+k)})})))}
const t1=Date.now();r=await j(`/api/boards/${s2.body.board_id}/objects`,{headers:H(s2.body.owner_token)});
console.log(`PERF 2000 creates: ${t1-t0}ms, GET ${r.body.objects.length} objects: ${Date.now()-t1}ms`);
ok('2000 objects',r.body.objects.length>=2000);
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
