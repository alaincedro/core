import { createFileRoute } from '@tanstack/react-router';
import { clearSessionCookie, currentUser, db, json, readJson, sameOrigin } from '@/lib/accounts.server';
export const Route=createFileRoute('/api/auth/delete')({server:{handlers:{POST:async({request})=>{
 if(!sameOrigin(request))return json({error:'Request origin rejected.'},403);
 const user=await currentUser(request);if(!user)return json({error:'Sign in required.'},401);if(user.plan==='demo')return json({error:'The demo account cannot be deleted.'},403);
 const body=await readJson(request);if(body?.confirm!=='DELETE')return json({error:'Confirmation required.'},400);
 await db().prepare('DELETE FROM sessions WHERE user_id=?').bind(user.id).run();
 await db().prepare('DELETE FROM email_tokens WHERE user_id=?').bind(user.id).run();
 await db().prepare('DELETE FROM magic_links WHERE user_id=?').bind(user.id).run();
 await db().prepare('DELETE FROM workspaces WHERE user_id=?').bind(user.id).run();
 await db().prepare('DELETE FROM users WHERE id=?').bind(user.id).run();
 return json({ok:true},200,{'Set-Cookie':clearSessionCookie()});
}}}});
