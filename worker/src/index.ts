export interface Env {
  DB: D1Database;
  ALLOWED_ORIGIN?: string;
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(env) });
    }
    if (url.pathname === "/api/health" && request.method === "GET") {
      return withCors(json({ ok: true, service: "al-maase-operations-hub-api" }), env);
    }
    if (url.pathname === "/api/tasks" && request.method === "GET") {
      const limit = Math.min(Number(url.searchParams.get("limit") || 100), 500);
      const result = await env.DB.prepare(
        "SELECT id,title,category,department_id,assignee_id,status,priority,due_date,created_at,updated_at FROM tasks ORDER BY created_at DESC LIMIT ?"
      ).bind(limit).all();
      return withCors(json({ data: result.results }), env);
    }
    // Mutating routes are deliberately disabled until authenticated identity and
    // department-level authorization are implemented. Never trust a client-supplied role.
    return withCors(json({ error: "Route not implemented. Authentication and authorization are required." }, 501), env);
  },
  async scheduled(_controller: ScheduledController, _env: Env, _ctx: ExecutionContext): Promise<void> {
    // Weekly/monthly Google Sheets backup will be added after secure service-account
    // configuration, idempotent export logs, and retry handling are implemented.
  }
};

function corsHeaders(env: Env): HeadersInit {
  return {
    "access-control-allow-origin": env.ALLOWED_ORIGIN || "http://localhost:5173",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type,authorization",
    "vary": "Origin"
  };
}
function withCors(response: Response, env: Env): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders(env))) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}