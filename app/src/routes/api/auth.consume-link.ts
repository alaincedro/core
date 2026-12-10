import { createFileRoute } from '@tanstack/react-router';
import { createSession, db, json, readJson, sameOrigin, sessionCookie, sha256 } from '@/lib/accounts.server';
export const Route=createFileRoute('/api/auth/consume-link')({server:{handlers:{POST:async({request})=>{
 if(!sameOrigin(request))return json({error:'Request origin rejected.'},403);
 const body=await readJson(request);const token=typeof body?.token==='string'?body.token:'';
 if(token.length<30||token.length>128)return json({error:'This sign-in link is invalid or expired.'},400);
 const hash=await sha256(token);const now=Math.floor(Date.now()/1000);
 const row=await db().prepare('SELECT user_id FROM magic_links WHERE token_hash=? AND expires_at>?').bind(hash,now).first<{user_id:string}>();
 if(!row)return json({error:'This sign-in link is invalid or expired.'},400);
 await db().prepare('UPDATE users SET email_verified=1 WHERE id=?').bind(row.user_id).run();
 await db().prepare('DELETE FROM magic_links WHERE token_hash=?').bind(hash).run();
 const session=await createSession(row.user_id);return json({ok:true},200,{'Set-Cookie':sessionCookie(session)});
}}}});
