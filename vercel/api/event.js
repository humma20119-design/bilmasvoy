// Vercel Edge Function: Mini App so'rovini Cloudflare'dagi Bilmasvoy serveriga uzatadi.
// Nega kerak: ba'zi mobil operatorlar Cloudflare'ga QUIC (HTTP/3) orqali ulanishni buzadi,
// Vercel esa telefon bilan oddiy HTTP/2 orqali ishlaydi. Imzo tekshiruvi Cloudflare'da qoladi.
export const config = { runtime: 'edge' };

const WORKER_URL = '__WORKER_URL__';

export default async function handler(request) {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const body = await request.text();
  if (body.length > 20000) return new Response('Too large', { status: 413 });
  const res = await fetch(`${WORKER_URL}/api/event`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });
  return new Response(res.body, {
    status: res.status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
