/** GET /api/instagram/feed — securely serves recent authorized Instagram media. */
export async function onRequestGet({ env }) {
  let record = null;
  if (env.IG_KV) {
    const saved = await env.IG_KV.get('instagram:authorized-token');
    if (saved) { try { record = JSON.parse(saved); } catch (_) {} }
  }
  let token = record?.access_token || env.IG_ACCESS_TOKEN;
  if (!token) return json({ error: 'Instagram account has not been connected yet.' }, 503, 60);
  // Refresh a stored long-lived token before expiry when possible.
  if (record && env.IG_KV && record.expires_at && record.expires_at - Date.now() < 7 * 86400000 && Date.now() - Number(record.issued_at || 0) > 86400000) {
    try {
      const refreshUrl = new URL('https://graph.instagram.com/refresh_access_token');
      refreshUrl.search = new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: token }).toString();
      const refreshed = await fetch(refreshUrl);
      const refreshData = await refreshed.json();
      if (refreshed.ok && refreshData.access_token) {
        token = refreshData.access_token;
        record = { ...record, access_token: token, issued_at: Date.now(), expires_at: Date.now() + Number(refreshData.expires_in || 5184000) * 1000 };
        await env.IG_KV.put('instagram:authorized-token', JSON.stringify(record));
      }
    } catch (_) { /* Continue with the still-valid token; Meta may require reauthorization. */ }
  }
  const fields = 'id,caption,media_type,media_url,permalink,thumbnail_url,timestamp';
  const endpoint = `https://graph.instagram.com/me/media?fields=${fields}&limit=6&access_token=${encodeURIComponent(token)}`;
  try {
    const upstream = await fetch(endpoint, { headers: { 'Accept': 'application/json' } });
    const payload = await upstream.json();
    if (!upstream.ok) return json({ error: 'Instagram could not provide the feed.', details: payload?.error?.message || 'Upstream API error' }, 502, 60);
    const data = Array.isArray(payload.data) ? payload.data.filter(item => item.media_url || item.thumbnail_url).slice(0, 6) : [];
    return json({ data }, 200, 900);
  } catch (_) { return json({ error: 'Instagram feed temporarily unavailable.' }, 502, 60); }
}
function json(body, status = 200, maxAge = 300) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=60, s-maxage=${maxAge}`, 'X-Content-Type-Options': 'nosniff' } });
}
