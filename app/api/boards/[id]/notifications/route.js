import {json,guard} from '../../../../../lib/store';
export async function GET(req,{params}){ const g=guard(req,params.id,'view'); if(g.err) return g.err; return json({notifications:g.board.notifications}); }
