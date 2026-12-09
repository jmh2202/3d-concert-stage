export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/state') {
      const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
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
        if (!raw) {
          return new Response(JSON.stringify({ ok: true, state: null, updatedAt: 0 }), {
            status: 200,
            headers,
          });
        }
        const parsed = JSON.parse(raw);
        const state = parsed && parsed.__wrapped ? parsed.state : parsed;
        const updatedAt = parsed && parsed.__wrapped ? parsed.updatedAt : 1;
        return new Response(JSON.stringify({ ok: true, state, updatedAt }), {
          status: 200,
          headers,
        });
      }

      if (request.method === 'PUT' || request.method === 'POST') {
        const text = await request.text();
        if (!text || text.length > 512 * 1024) {
          return new Response(JSON.stringify({ ok: false, reason: 'invalid_size' }), {
            status: 400,
            headers,
          });
        }
        let stateObj;
        try {
          stateObj = JSON.parse(text);
        } catch {
          return new Response(JSON.stringify({ ok: false, reason: 'invalid_json' }), {
            status: 400,
            headers,
          });
        }
        const updatedAt = Date.now();
        await env.STAGE_KV.put(
          KEY,
          JSON.stringify({ __wrapped: true, updatedAt, state: stateObj })
        );
        return new Response(JSON.stringify({ ok: true, updatedAt }), { status: 200, headers });
      }

      if (request.method === 'DELETE') {
        await env.STAGE_KV.delete(KEY);
        return new Response(JSON.stringify({ ok: true, updatedAt: Date.now() }), {
          status: 200,
          headers,
        });
      }

      return new Response(JSON.stringify({ ok: false, reason: 'method_not_allowed' }), {
        status: 405,
        headers,
      });
    }

    return env.ASSETS.fetch(request);
  },
};
