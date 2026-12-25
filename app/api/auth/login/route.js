import {db,token,json} from '../../../../lib/store';
export async function POST(req){ const {email,password}=await req.json().catch(()=>({}));
 const u=db.users.find(x=>x.email===email&&x.password===password);
 if(!u) return json({error:'invalid credentials'},401);
 const t=token(); db.tokens.set(t,{userId:u.id});
 return json({token:t,user:{id:u.id,email:u.email,name:u.name}}); }
