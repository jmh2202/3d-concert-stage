export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/state') {
      const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      };

      if (!env.STAGE_KV) {
        return new Response(JSON.stringify({ ok: false, reason: 'no_kv' }), {
          status: 200,
          headers,
        });
      }

      const KEY = 'stage_state_v1';

      if (request.method === 'GET') {
        const raw = await env.STAGE_KV.get(KEY);
        return new Response(
          JSON.stringify({ ok: true, state: raw ? JSON.parse(raw) : null }),
          { status: 200, headers }
        );
      }

      if (request.method === 'PUT' || request.method === 'POST') {
        const text = await request.text();
        if (!text || text.length > 512 * 1024) {
          return new Response(JSON.stringify({ ok: false, reason: 'invalid_size' }), {
            status: 400,
            headers,
          });
        }
        try {
          JSON.parse(text);
        } catch {
          return new Response(JSON.stringify({ ok: false, reason: 'invalid_json' }), {
            status: 400,
            headers,
          });
        }
        await env.STAGE_KV.put(KEY, text);
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
      }

      if (request.method === 'DELETE') {
        await env.STAGE_KV.delete(KEY);
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
      }

      return new Response(JSON.stringify({ ok: false, reason: 'method_not_allowed' }), {
        status: 405,
        headers,
      });
    }

    return env.ASSETS.fetch(request);
  },
};
