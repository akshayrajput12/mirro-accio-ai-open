import {db,token,json,uid,seedBoard} from '../../../../lib/store';
export async function POST(){
 if(process.env.EVAL_HOOKS==='0') return json({error:'eval hooks disabled'},404);
 const board=seedBoard(uid('board'),'ws1','Eval Board'); const out={board_id:board.id};
 for(const [role,uidUser] of [['owner','u_owner'],['editor','u_editor'],['commenter','u_commenter'],['viewer','u_viewer']]){
   const t=token(); db.tokens.set(t,{userId:uidUser,boardId:board.id,role}); out[role+'_token']=t; }
 return json(out); }
