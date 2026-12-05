export interface Env {
  DB: D1Database;
  ALLOWED_ORIGIN?: string;
  BOOTSTRAP_SECRET?: string;
  ASSETS?: { fetch(request: Request): Promise<Response> };
}

const SESSION_DAYS = 7;
const PBKDF2_ITERATIONS = 100000;
const COOKIE_NAME = "am_session";

const json = (data: unknown, status = 200, extraHeaders?: HeadersInit) => {
  const headers = new Headers(extraHeaders);
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "no-store");
  return new Response(JSON.stringify(data), { status, headers });
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders(env) });

    try {
      if (url.pathname === "/api/health" && request.method === "GET") {
        return withCors(json({ ok: true, service: "al-maase-operations-hub-api" }), env);
      }

      if (url.pathname === "/api/auth/setup-status" && request.method === "GET") {
        const count = await env.DB.prepare("SELECT COUNT(*) AS total FROM employees").first<{ total: number }>();
        return withCors(json({ setupRequired: (count?.total || 0) === 0 }), env);
      }

      if (url.pathname === "/api/auth/bootstrap" && request.method === "POST") {
        const body = await request.json() as { bootstrapSecret?: string; fullName?: string; email?: string; password?: string };
        if (!env.BOOTSTRAP_SECRET) return withCors(json({ error: "Bootstrap secret is not configured." }, 503), env);
        if (!safeEqual(body.bootstrapSecret || "", env.BOOTSTRAP_SECRET)) return withCors(json({ error: "Invalid setup credentials." }, 401), env);
        const count = await env.DB.prepare("SELECT COUNT(*) AS total FROM employees").first<{ total: number }>();
        if ((count?.total || 0) > 0) return withCors(json({ error: "Initial setup has already been completed." }, 409), env);
        const fullName = (body.fullName || "").trim();
        const email = (body.email || "").trim().toLowerCase();
        const password = body.password || "";
        if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) {
          return withCors(json({ error: "Provide a name, valid email, and password of at least 12 characters." }, 400), env);
        }
        const employeeId = "emp_" + crypto.randomUUID();
        const salt = randomToken(16);
        const hash = await passwordHash(password, salt, PBKDF2_ITERATIONS);
        await env.DB.batch([
          env.DB.prepare("INSERT INTO employees (id,full_name,email,role,department_id) VALUES (?,?,?,'OWNER',NULL)").bind(employeeId, fullName, email),
          env.DB.prepare("INSERT INTO employee_credentials (employee_id,password_salt,password_hash,password_iterations) VALUES (?,?,?,?)").bind(employeeId, salt, hash, PBKDF2_ITERATIONS)
        ]);
        const session = await createSession(env, employeeId);
        return withCors(json({ ok: true, employee: { id: employeeId, fullName, email, role: "OWNER" } }, 201, { "set-cookie": session.cookie }), env);
      }

      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        const body = await request.json() as { email?: string; password?: string };
        const email = (body.email || "").trim().toLowerCase();
        const employee = await env.DB.prepare(
          "SELECT e.id,e.full_name,e.email,e.role,e.department_id,c.password_salt,c.password_hash,c.password_iterations FROM employees e JOIN employee_credentials c ON c.employee_id=e.id WHERE e.email=? AND e.is_active=1"
        ).bind(email).first<any>();
        if (!employee || !await verifyPassword(body.password || "", employee.password_salt, employee.password_hash, employee.password_iterations)) {
          return withCors(json({ error: "Invalid email or password." }, 401), env);
        }
        const session = await createSession(env, employee.id);
        return withCors(json({ ok: true, employee: publicEmployee(employee) }, 200, { "set-cookie": session.cookie }), env);
      }

      if (url.pathname === "/api/auth/logout" && request.method === "POST") {
        const token = readCookie(request, COOKIE_NAME);
        if (token) await env.DB.prepare("DELETE FROM auth_sessions WHERE token_hash=?").bind(await sha256(token)).run();
        return withCors(json({ ok: true }, 200, { "set-cookie": clearCookie() }), env);
      }

      if (url.pathname === "/api/auth/me" && request.method === "GET") {
        const employee = await authenticatedEmployee(request, env);
        return withCors(employee ? json({ employee: publicEmployee(employee) }) : json({ error: "Authentication required." }, 401), env);
      }

      if (url.pathname === "/api/departments" && request.method === "GET") {
        const employee = await authenticatedEmployee(request, env);
        if (!employee) return withCors(json({ error: "Authentication required." }, 401), env);
        const result = await env.DB.prepare("SELECT id,name FROM departments ORDER BY name").all();
        return withCors(json({ data: result.results }), env);
      }

      if (url.pathname === "/api/employees" && request.method === "GET") {
        const employee = await authenticatedEmployee(request, env);
        if (!employee) return withCors(json({ error: "Authentication required." }, 401), env);
        if (!["OWNER", "MD"].includes(employee.role)) return withCors(json({ error: "You do not have permission to view the employee register." }, 403), env);
        const result = await env.DB.prepare(
          "SELECT e.id,e.full_name,e.email,e.role,e.department_id,e.is_active,e.created_at,d.name AS department_name FROM employees e LEFT JOIN departments d ON d.id=e.department_id ORDER BY e.full_name"
        ).all();
        return withCors(json({ data: result.results }), env);
      }

      if (url.pathname === "/api/employees" && request.method === "POST") {
        const actor = await authenticatedEmployee(request, env);
        if (!actor) return withCors(json({ error: "Authentication required." }, 401), env);
        if (actor.role !== "OWNER") return withCors(json({ error: "Only the Owner can create employee accounts." }, 403), env);
        const body = await request.json() as { fullName?: string; email?: string; password?: string; role?: string; departmentId?: string | null };
        const fullName = (body.fullName || "").trim();
        const email = (body.email || "").trim().toLowerCase();
        const password = body.password || "";
        const role = body.role || "";
        const departmentId = body.departmentId || null;
        if (!fullName || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || password.length < 12) {
          return withCors(json({ error: "Enter a name, valid email, and password of at least 12 characters." }, 400), env);
        }
        if (!["MD", "MANAGER", "EXECUTIVE"].includes(role)) return withCors(json({ error: "Choose a valid employee role." }, 400), env);
        if (role !== "MD" && !departmentId) return withCors(json({ error: "Select a department for managers and executives." }, 400), env);
        if (departmentId) {
          const department = await env.DB.prepare("SELECT id FROM departments WHERE id=?").bind(departmentId).first();
          if (!department) return withCors(json({ error: "Selected department was not found." }, 400), env);
        }
        const existing = await env.DB.prepare("SELECT id FROM employees WHERE email=?").bind(email).first();
        if (existing) return withCors(json({ error: "An employee with this email already exists." }, 409), env);
        const id = "emp_" + crypto.randomUUID();
        const salt = randomToken(16);
        const hash = await passwordHash(password, salt, PBKDF2_ITERATIONS);
        await env.DB.batch([
          env.DB.prepare("INSERT INTO employees (id,full_name,email,role,department_id) VALUES (?,?,?,?,?)").bind(id, fullName, email, role, departmentId),
          env.DB.prepare("INSERT INTO employee_credentials (employee_id,password_salt,password_hash,password_iterations) VALUES (?,?,?,?)").bind(id, salt, hash, PBKDF2_ITERATIONS)
        ]);
        return withCors(json({ ok: true, employee: { id, fullName, email, role, departmentId } }, 201), env);
      }

      if (url.pathname === "/api/tasks" && request.method === "GET") {
        const employee = await authenticatedEmployee(request, env);
        if (!employee) return withCors(json({ error: "Authentication required." }, 401), env);
        const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 100), 1), 500);
        const result = await env.DB.prepare(
          "SELECT id,title,category,department_id,assignee_id,status,priority,due_date,created_at,updated_at FROM tasks ORDER BY created_at DESC LIMIT ?"
        ).bind(limit).all();
        return withCors(json({ data: result.results }), env);
      }

      if (env.ASSETS) return env.ASSETS.fetch(request);
      return withCors(json({ error: "Not found." }, 404), env);
    } catch (error) {
      return withCors(json({ error: "Request could not be completed." }, 500), env);
    }
  },
  async scheduled(_controller: ScheduledController, _env: Env, _ctx: ExecutionContext): Promise<void> {
    // Weekly/monthly Google Sheets exports will be enabled after secure integration
    // credentials, idempotent export logs, and retry handling are configured.
  }
};

async function authenticatedEmployee(request: Request, env: Env): Promise<any | null> {
  const token = readCookie(request, COOKIE_NAME);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    "SELECT e.id,e.full_name,e.email,e.role,e.department_id FROM auth_sessions s JOIN employees e ON e.id=s.employee_id WHERE s.token_hash=? AND s.expires_at>? AND e.is_active=1"
  ).bind(tokenHash, new Date().toISOString()).first<any>();
  return row || null;
}
function publicEmployee(e: any) {
  return { id: e.id, fullName: e.full_name, email: e.email, role: e.role, departmentId: e.department_id };
}
async function createSession(env: Env, employeeId: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.prepare("INSERT INTO auth_sessions (id,employee_id,token_hash,expires_at) VALUES (?,?,?,?)")
    .bind(crypto.randomUUID(), employeeId, await sha256(token), expiresAt).run();
  return { cookie: `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DAYS * 86400}` };
}
async function passwordHash(password: string, salt: string, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: decodeBase64(salt), iterations, hash: "SHA-256" }, key, 256);
  return encodeBase64(new Uint8Array(bits));
}
async function verifyPassword(password: string, salt: string, expected: string, iterations: number): Promise<boolean> {
  return safeEqual(await passwordHash(password, salt, iterations), expected);
}
async function sha256(value: string): Promise<string> {
  return encodeBase64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}
function randomToken(bytes: number): string {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return encodeBase64(data).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function encodeBase64(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary);
}
function decodeBase64(value: string): Uint8Array {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function readCookie(request: Request, name: string): string | null {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}
function clearCookie(): string {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}
function corsHeaders(env: Env): HeadersInit {
  return {
    "access-control-allow-origin": env.ALLOWED_ORIGIN || "http://localhost:5173",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-allow-credentials": "true",
    "vary": "Origin"
  };
}
function withCors(response: Response, env: Env): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders(env))) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}
