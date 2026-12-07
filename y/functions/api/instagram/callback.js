/** Instagram Login OAuth callback. Stores the long-lived token in the private IG_KV binding. */
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error_description') || url.searchParams.get('error');
  const cookieState = (request.headers.get('Cookie') || '').split(';').map(part => part.trim()).find(part => part.startsWith('gen22_ig_state='))?.slice('gen22_ig_state='.length);
  if (error) return page('Instagram authorization was not completed', 'The account owner declined or Instagram returned an authorization error. You can try connecting again.');
  if (!code || !state || !cookieState || cookieState !== state || !env.IG_KV || !env.IG_APP_ID || !env.IG_APP_SECRET || !env.IG_REDIRECT_URI) return new Response('Missing, mismatched or expired OAuth state, or server configuration.', { status: 400, headers: { 'Set-Cookie': 'gen22_ig_state=; HttpOnly; Secure; SameSite=Lax; Path=/api/instagram/callback; Max-Age=0', 'Cache-Control': 'no-store' } });
  const stateKey = `ig-oauth-state:${state}`;
  const savedState = await env.IG_KV.get(stateKey);
  if (!savedState) return new Response('Invalid or expired Instagram authorization state. Restart the connection process.', { status: 400, headers: { 'Set-Cookie': 'gen22_ig_state=; HttpOnly; Secure; SameSite=Lax; Path=/api/instagram/callback; Max-Age=0', 'Cache-Control': 'no-store' } });
  await env.IG_KV.delete(stateKey);
  try {
    const form = new URLSearchParams({ client_id: env.IG_APP_ID, client_secret: env.IG_APP_SECRET, grant_type: 'authorization_code', redirect_uri: env.IG_REDIRECT_URI, code });
    const shortResponse = await fetch('https://api.instagram.com/oauth/access_token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
    const shortData = await shortResponse.json();
    if (!shortResponse.ok || !shortData.access_token) return page('Instagram token exchange failed', shortData.error_message || 'Meta did not return an access token. Check the app configuration and redirect URI.');
    const exchangeUrl = new URL('https://graph.instagram.com/access_token');
    exchangeUrl.search = new URLSearchParams({ grant_type: 'ig_exchange_token', client_secret: env.IG_APP_SECRET, access_token: shortData.access_token }).toString();
    const longResponse = await fetch(exchangeUrl);
    const longData = await longResponse.json();
    if (!longResponse.ok || !longData.access_token) return page('Long-lived token exchange failed', longData.error?.message || 'Meta did not return a long-lived token.');
    const expiresIn = Number(longData.expires_in || 5184000);
    const record = { access_token: longData.access_token, user_id: longData.user_id || shortData.user_id || null, issued_at: Date.now(), expires_at: Date.now() + expiresIn * 1000 };
    await env.IG_KV.put('instagram:authorized-token', JSON.stringify(record));
    const response = page('GEN 22 Instagram connected', 'The account authorization succeeded. The website can now retrieve media from the connected Instagram professional account.', true);
    response.headers.append('Set-Cookie', 'gen22_ig_state=; HttpOnly; Secure; SameSite=Lax; Path=/api/instagram/callback; Max-Age=0');
    return response;
  } catch (_) {
    const response = page('Instagram connection failed', 'A server-side error occurred during authorization. Check the Cloudflare function logs and try again.');
    response.headers.append('Set-Cookie', 'gen22_ig_state=; HttpOnly; Secure; SameSite=Lax; Path=/api/instagram/callback; Max-Age=0');
    return response;
  }
}
function page(title, message, success = false) {
  const color = success ? '#17834b' : '#E5232E';
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="margin:0;background:#f5f5f5;color:#171717;font:16px/1.6 Arial,sans-serif;display:grid;min-height:100vh;place-items:center"><main style="max-width:560px;margin:24px;background:white;padding:36px;border-top:5px solid ${color};box-shadow:0 12px 40px #0001"><p style="color:${color};font-weight:bold;letter-spacing:2px">GEN 22 / INSTAGRAM</p><h1>${title}</h1><p>${message}</p><a href="/" style="display:inline-block;background:#E5232E;color:white;text-decoration:none;padding:13px 18px;font-weight:bold">RETURN TO WEBSITE</a></main></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
