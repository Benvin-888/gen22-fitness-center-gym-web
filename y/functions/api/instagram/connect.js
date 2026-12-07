/** Instagram Login. The owner must enter IG_CONNECT_SECRET before account linking. */
export async function onRequestGet({ env }) {
  if (!env.IG_CONNECT_SECRET) return new Response('Instagram connection is not configured. Add the encrypted IG_CONNECT_SECRET secret first.', { status: 503 });
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect GEN 22 Instagram</title><body style="margin:0;background:#f3f3f3;color:#171717;font:16px/1.5 Arial,sans-serif;min-height:100vh;display:grid;place-items:center"><main style="width:min(440px,calc(100% - 40px));background:#fff;padding:32px;border-top:5px solid #E5232E;box-shadow:0 12px 40px #0001"><p style="font-size:12px;letter-spacing:2px;font-weight:bold;color:#E5232E">GEN 22 / PRIVATE SETUP</p><h1>Connect Instagram</h1><p>Only the GEN 22 account owner or authorized website manager should continue.</p><form method="post" action="/api/instagram/connect"><label for="key">Website connection password</label><input id="key" name="key" type="password" required autocomplete="current-password" style="display:block;width:100%;box-sizing:border-box;padding:13px;margin:10px 0 18px;border:1px solid #ccc"><button style="background:#E5232E;color:white;border:0;padding:14px 18px;font-weight:bold;cursor:pointer">CONTINUE TO INSTAGRAM</button></form><p style="font-size:12px;color:#777">Your password is checked by the website server and is not sent to Instagram.</p></main></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

export async function onRequestPost({ request, env }) {
  if (!env.IG_APP_ID || !env.IG_REDIRECT_URI || !env.IG_KV || !env.IG_CONNECT_SECRET) return new Response('Instagram OAuth is not fully configured. Check the required Cloudflare secrets and IG_KV binding.', { status: 503 });
  let submitted = '';
  try { submitted = String((await request.formData()).get('key') || ''); } catch (_) {}
  if (!constantTimeEqual(submitted, env.IG_CONNECT_SECRET)) return new Response('Incorrect connection password. Return to the connect page and try again.', { status: 403, headers: { 'Cache-Control': 'no-store' } });
  const state = randomState();
  await env.IG_KV.put(`ig-oauth-state:${state}`, 'pending', { expirationTtl: 600 });
  const url = new URL('https://www.instagram.com/oauth/authorize');
  url.search = new URLSearchParams({ client_id: env.IG_APP_ID, redirect_uri: env.IG_REDIRECT_URI, response_type: 'code', scope: 'instagram_business_basic', state, enable_fb_login: '0' }).toString();
  return new Response(null, { status: 302, headers: { 'Location': url.toString(), 'Set-Cookie': `gen22_ig_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/api/instagram/callback; Max-Age=600`, 'Cache-Control': 'no-store' } });
}
function randomState() {
  const bytes = new Uint8Array(24); crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}
function constantTimeEqual(a, b) {
  if (typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
