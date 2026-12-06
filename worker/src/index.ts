export interface Env {
  DB: D1Database;
  ALLOWED_ORIGIN?: string;
  BOOTSTRAP_SECRET?: string;
  GOOGLE_SERVICE_ACCOUNT_JSON?: string;
  GOOGLE_SHEETS_SPREADSHEET_ID?: string;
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

      if (url.pathname === "/api/analytics" && request.method === "GET") {
        const actor = await authenticatedEmployee(request, env);
        if (!actor) return withCors(json({ error: "Authentication required." }, 401), env);
        const scopeClause = actor.role === "MANAGER" ? "t.department_id=?" : actor.role === "EXECUTIVE" ? "(EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id=t.id AND ta.employee_id=?) OR t.assignee_id=?)" : "1=1";
        const scopeValues = actor.role === "MANAGER" ? [actor.department_id] : actor.role === "EXECUTIVE" ? [actor.id,actor.id] : [];
        const taskRows = await env.DB.prepare(`SELECT t.id,t.title,t.status,t.priority,t.due_date,t.created_at,t.completed_at,t.original_due_date,t.department_id,d.name AS department_name,t.assignee_id,
          (SELECT GROUP_CONCAT(e.full_name, ', ') FROM task_assignees ta JOIN employees e ON e.id=ta.employee_id WHERE ta.task_id=t.id) AS assignee_names
          FROM tasks t JOIN departments d ON d.id=t.department_id WHERE ${scopeClause} ORDER BY t.created_at DESC LIMIT 2000`).bind(...scopeValues).all<any>();
        const rows = taskRows.results || [];
        const today = new Date().toISOString().slice(0,10);
        const completedRows = rows.filter((t:any)=>t.status==="COMPLETED");
        const overdueRows = rows.filter((t:any)=>!["COMPLETED","CANCELLED"].includes(t.status) && t.due_date && t.due_date < today);
        const completedWithDeadline = completedRows.filter((t:any)=>t.due_date && t.completed_at);
        const onTimeRows = completedWithDeadline.filter((t:any)=>t.completed_at.slice(0,10)<=t.due_date);
        const durations = completedRows.filter((t:any)=>t.created_at && t.completed_at).map((t:any)=>(new Date(t.completed_at).getTime()-new Date(t.created_at).getTime())/86400000).filter((n:number)=>Number.isFinite(n)&&n>=0);
        const summary = { total:rows.length, open:rows.filter((t:any)=>!["COMPLETED","CANCELLED"].includes(t.status)).length, completed:completedRows.length, inProgress:rows.filter((t:any)=>t.status==="IN_PROGRESS").length, overdue:overdueRows.length, onTimeRate:completedWithDeadline.length ? Math.round(onTimeRows.length/completedWithDeadline.length*100) : 0, averageCompletionDays:durations.length ? Math.round(durations.reduce((a:number,b:number)=>a+b,0)/durations.length*10)/10 : 0 };
        const departmentGroups = new Map<string,any>();
        for(const t of rows){const id=t.department_id;const item=departmentGroups.get(id)||{id,name:t.department_name,total:0,completed:0,completedWithDeadline:0,inProgress:0,overdue:0,onTime:0};item.total++;if(t.status==="COMPLETED"){item.completed++;if(t.due_date&&t.completed_at){item.completedWithDeadline++;if(t.completed_at.slice(0,10)<=t.due_date)item.onTime++;}}if(t.status==="IN_PROGRESS")item.inProgress++;if(!["COMPLETED","CANCELLED"].includes(t.status)&&t.due_date&&t.due_date<today)item.overdue++;departmentGroups.set(id,item);}
        const departments=Array.from(departmentGroups.values()).map(v=>({...v,onTimeRate:v.completedWithDeadline?Math.round(v.onTime/v.completedWithDeadline*100):0})).sort((a,b)=>b.total-a.total);
        let employees:any[]=[];
        if(actor.role!=="EXECUTIVE"){
          const employeeScope=actor.role==="MANAGER"?"AND t.department_id=?":"";
          const employeeValues=actor.role==="MANAGER"?[actor.department_id]:[];
          const employeeResult=await env.DB.prepare(`SELECT e.id,e.full_name AS name,COUNT(DISTINCT t.id) AS total,
            SUM(CASE WHEN t.status='COMPLETED' THEN 1 ELSE 0 END) AS completed,
            SUM(CASE WHEN t.status='COMPLETED' AND t.due_date IS NOT NULL THEN 1 ELSE 0 END) AS completedWithDeadline,
            SUM(CASE WHEN t.status='IN_PROGRESS' THEN 1 ELSE 0 END) AS inProgress,
            SUM(CASE WHEN t.status NOT IN ('COMPLETED','CANCELLED') AND t.due_date IS NOT NULL AND date(t.due_date)<date('now') THEN 1 ELSE 0 END) AS overdue,
            SUM(CASE WHEN t.status='COMPLETED' AND t.due_date IS NOT NULL AND t.completed_at IS NOT NULL AND date(t.completed_at)<=date(t.due_date) THEN 1 ELSE 0 END) AS onTime
            FROM employees e JOIN (SELECT task_id,employee_id FROM task_assignees UNION SELECT id AS task_id,assignee_id AS employee_id FROM tasks WHERE assignee_id IS NOT NULL) x ON x.employee_id=e.id
            JOIN tasks t ON t.id=x.task_id WHERE 1=1 ${employeeScope} GROUP BY e.id,e.full_name ORDER BY total DESC`).bind(...employeeValues).all<any>();
          employees=(employeeResult.results||[]).map((v:any)=>({...v,onTimeRate:v.completedWithDeadline?Math.round(v.onTime/v.completedWithDeadline*100):0}));
        }
        return withCors(json({ summary, departments, employees, recentTasks:rows.slice(0,12) }),env);
      }

      if (url.pathname === "/api/reports/tasks" && request.method === "GET") {
        const actor = await authenticatedEmployee(request, env);
        if (!actor) return withCors(json({ error: "Authentication required." }, 401), env);
        const params = url.searchParams;
        const clauses:string[] = [];
        const values:any[] = [];
        if(actor.role==="MANAGER"){clauses.push("t.department_id=?");values.push(actor.department_id);}
        else if(actor.role==="EXECUTIVE"){clauses.push("(EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id=t.id AND ta.employee_id=?) OR t.assignee_id=?)");values.push(actor.id,actor.id);}
        if(params.get("departmentId") && ["OWNER","MD"].includes(actor.role)){clauses.push("t.department_id=?");values.push(params.get("departmentId"));}
        if(params.get("employeeId") && actor.role!=="EXECUTIVE"){clauses.push("(EXISTS (SELECT 1 FROM task_assignees tx WHERE tx.task_id=t.id AND tx.employee_id=?) OR t.assignee_id=?)");values.push(params.get("employeeId"),params.get("employeeId"));}
        if(params.get("from")){clauses.push("date(t.created_at)>=date(?)");values.push(params.get("from"));}
        if(params.get("to")){clauses.push("date(t.created_at)<=date(?)");values.push(params.get("to"));}
        if(params.get("status")){clauses.push("t.status=?");values.push(params.get("status"));}
        if(params.get("overdue")==="1"){clauses.push("t.status NOT IN ('COMPLETED','CANCELLED') AND t.due_date IS NOT NULL AND date(t.due_date)<date('now')");}
        const where=clauses.length?" WHERE "+clauses.join(" AND "):"";
        const result=await env.DB.prepare(`SELECT t.id,t.title,t.description,t.category,t.status,t.priority,t.due_date,t.original_due_date,t.created_at,t.completed_at,t.approved_at,d.name AS department_name,
          COALESCE((SELECT GROUP_CONCAT(e.full_name, ', ') FROM task_assignees ta JOIN employees e ON e.id=ta.employee_id WHERE ta.task_id=t.id),assignee.full_name,'') AS assignees,
          creator.full_name AS created_by_name,approver.full_name AS approved_by_name
          FROM tasks t JOIN departments d ON d.id=t.department_id LEFT JOIN employees assignee ON assignee.id=t.assignee_id
          LEFT JOIN employees creator ON creator.id=t.created_by LEFT JOIN employees approver ON approver.id=t.approved_by ${where} ORDER BY t.created_at DESC LIMIT 5000`).bind(...values).all<any>();
        return withCors(json({data:result.results||[]}),env);
      }

      if (url.pathname === "/api/employees" && request.method === "GET") {
        const employee = await authenticatedEmployee(request, env);
        if (!employee) return withCors(json({ error: "Authentication required." }, 401), env);
        if (!["OWNER", "MD", "MANAGER"].includes(employee.role)) return withCors(json({ error: "You do not have permission to view the employee register." }, 403), env);
        const sql = "SELECT e.id,e.full_name,e.email,e.role,e.department_id,e.is_active,e.created_at,d.name AS department_name FROM employees e LEFT JOIN departments d ON d.id=e.department_id";
        const result = employee.role === "MANAGER"
          ? await env.DB.prepare(sql + " WHERE e.department_id=? AND e.is_active=1 ORDER BY e.full_name").bind(employee.department_id).all()
          : await env.DB.prepare(sql + " ORDER BY e.full_name").all();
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
        if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) {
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

      const resetPasswordMatch = url.pathname.match(/^\/api\/employees\/([^/]+)\/reset-password$/);
      if (resetPasswordMatch && request.method === "POST") {
        const actor = await authenticatedEmployee(request, env);
        if (!actor) return withCors(json({ error: "Authentication required." }, 401), env);
        if (actor.role !== "OWNER") return withCors(json({ error: "Only the Owner can reset employee passwords." }, 403), env);
        const employeeId = resetPasswordMatch[1];
        if (employeeId === actor.id) return withCors(json({ error: "You cannot reset your own password from this screen. Use the account recovery process instead." }, 400), env);
        const target = await env.DB.prepare("SELECT id,full_name,email,is_active FROM employees WHERE id=?").bind(employeeId).first<any>();
        if (!target) return withCors(json({ error: "Employee account was not found." }, 404), env);
        if (!target.is_active) return withCors(json({ error: "This employee account is inactive. Activate it before resetting the password." }, 409), env);
        const temporaryPassword = randomToken(18);
        const salt = randomToken(16);
        const hash = await passwordHash(temporaryPassword, salt, PBKDF2_ITERATIONS);
        await env.DB.batch([
          env.DB.prepare("UPDATE employee_credentials SET password_salt=?,password_hash=?,password_iterations=? WHERE employee_id=?").bind(salt,hash,PBKDF2_ITERATIONS,employeeId),
          env.DB.prepare("DELETE FROM auth_sessions WHERE employee_id=?").bind(employeeId)
        ]);
        return withCors(json({ ok:true, employee:{id:target.id,fullName:target.full_name,email:target.email}, temporaryPassword }), env);
      }

      if (url.pathname === "/api/reports/activity" && request.method === "GET") {
        const actor=await authenticatedEmployee(request,env);
        if(!actor)return withCors(json({error:"Authentication required."},401),env);
        const params=url.searchParams;const clauses:string[]=[];const values:any[]=[];
        if(actor.role==="MANAGER"){clauses.push("t.department_id=?");values.push(actor.department_id);}
        else if(actor.role==="EXECUTIVE"){clauses.push("(EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id=t.id AND ta.employee_id=?) OR t.assignee_id=?)");values.push(actor.id,actor.id);}
        if(params.get("departmentId")&&["OWNER","MD"].includes(actor.role)){clauses.push("t.department_id=?");values.push(params.get("departmentId"));}
        if(params.get("employeeId")&&actor.role!=="EXECUTIVE"){clauses.push("(EXISTS (SELECT 1 FROM task_assignees tx WHERE tx.task_id=t.id AND tx.employee_id=?) OR t.assignee_id=?)");values.push(params.get("employeeId"),params.get("employeeId"));}
        if(params.get("from")){clauses.push("date(a.created_at)>=date(?)");values.push(params.get("from"));}
        if(params.get("to")){clauses.push("date(a.created_at)<=date(?)");values.push(params.get("to"));}
        if(params.get("status")){clauses.push("t.status=?");values.push(params.get("status"));}
        if(params.get("overdue")==="1"){clauses.push("t.status NOT IN ('COMPLETED','CANCELLED') AND t.due_date IS NOT NULL AND date(t.due_date)<date('now')");}
        const where=clauses.length?" WHERE "+clauses.join(" AND "):"";
        const result=await env.DB.prepare(`SELECT a.id,a.task_id,t.title AS task_title,d.name AS department_name,e.full_name AS actor_name,a.event_type,a.old_value,a.new_value,a.reason,a.created_at
          FROM task_activity a JOIN tasks t ON t.id=a.task_id JOIN departments d ON d.id=t.department_id LEFT JOIN employees e ON e.id=a.actor_id ${where} ORDER BY a.created_at DESC LIMIT 10000`).bind(...values).all<any>();
        return withCors(json({data:result.results||[]}),env);
      }

      if (url.pathname === "/api/backups/logs" && request.method === "GET") {
        const actor=await authenticatedEmployee(request,env);
        if(!actor)return withCors(json({error:"Authentication required."},401),env);
        if(actor.role!=="OWNER")return withCors(json({error:"Only the Owner can view backup history."},403),env);
        const result=await env.DB.prepare("SELECT id,period_type,period_key,status,task_count,activity_count,error_message,started_at,completed_at FROM backup_runs ORDER BY started_at DESC LIMIT 30").all();
        return withCors(json({data:result.results||[],configured:Boolean(env.GOOGLE_SERVICE_ACCOUNT_JSON&&env.GOOGLE_SHEETS_SPREADSHEET_ID)}),env);
      }
      if (url.pathname === "/api/backups/run" && request.method === "POST") {
        const actor=await authenticatedEmployee(request,env);
        if(!actor)return withCors(json({error:"Authentication required."},401),env);
        if(actor.role!=="OWNER")return withCors(json({error:"Only the Owner can run or retry backups."},403),env);
        const body=await request.json() as {periodType?:string};
        const periodType=body.periodType==="MONTHLY"?"MONTHLY":"WEEKLY";
        const result=await runGoogleSheetsBackup(env,periodType,true);
        return withCors(json(result,result.ok?200:502),env);
      }

      if (url.pathname === "/api/tasks" && request.method === "GET") {
        const employee = await authenticatedEmployee(request, env);
        if (!employee) return withCors(json({ error: "Authentication required." }, 401), env);
        const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 200), 1), 500);
        let sql = `SELECT t.id,t.title,t.description,t.category,t.department_id,t.assignee_id,t.status,t.priority,t.original_due_date,t.due_date,t.created_by,t.approved_by,t.approved_at,t.completed_at,t.created_at,t.updated_at,d.name AS department_name,
          (SELECT GROUP_CONCAT(e.full_name, ', ') FROM task_assignees ta JOIN employees e ON e.id=ta.employee_id WHERE ta.task_id=t.id) AS assignee_names
          FROM tasks t JOIN departments d ON d.id=t.department_id`;
        let query = env.DB.prepare(sql);
        if (["OWNER","MD"].includes(employee.role)) {
          query = env.DB.prepare(sql + " ORDER BY t.created_at DESC LIMIT ?").bind(limit);
        } else if (employee.role === "MANAGER") {
          query = env.DB.prepare(sql + " WHERE t.department_id=? ORDER BY t.created_at DESC LIMIT ?").bind(employee.department_id, limit);
        } else {
          query = env.DB.prepare(sql + " WHERE (EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id=t.id AND ta.employee_id=?) OR t.assignee_id=?) ORDER BY t.created_at DESC LIMIT ?").bind(employee.id, employee.id, limit);
        }
        const result = await query.all();
        return withCors(json({ data: result.results }), env);
      }

      if (url.pathname === "/api/tasks" && request.method === "POST") {
        const actor = await authenticatedEmployee(request, env);
        if (!actor) return withCors(json({ error: "Authentication required." }, 401), env);
        if (!["OWNER","MD","MANAGER"].includes(actor.role)) return withCors(json({ error: "Only management can create tasks." }, 403), env);
        const body = await request.json() as any;
        const title = String(body.title || "").trim();
        const description = String(body.description || "").trim();
        const category = String(body.category || "INTERNAL_OPERATIONS");
        const departmentId = String(body.departmentId || actor.department_id || "");
        const assigneeIds = Array.isArray(body.assigneeIds) ? [...new Set(body.assigneeIds.map((v: unknown) => String(v)))] : [];
        const priority = String(body.priority || "MEDIUM");
        const dueDate = body.dueDate ? String(body.dueDate) : null;
        const categories = ["CLIENT_SERVICES","SALES_MARKETING","INTERNAL_OPERATIONS","BUSINESS_GROWTH"];
        if (!title || title.length > 180 || !departmentId || !assigneeIds.length) return withCors(json({ error: "Enter a task title, department and at least one assignee." }, 400), env);
        if (!categories.includes(category) || !["LOW","MEDIUM","HIGH","URGENT"].includes(priority)) return withCors(json({ error: "Choose a valid category and priority." }, 400), env);
        if (actor.role === "MANAGER" && departmentId !== actor.department_id) return withCors(json({ error: "Managers can only create tasks in their own department." }, 403), env);
        const dept = await env.DB.prepare("SELECT id FROM departments WHERE id=?").bind(departmentId).first();
        if (!dept) return withCors(json({ error: "Selected department was not found." }, 400), env);
        const placeholders = assigneeIds.map(() => "?").join(",");
        const people = await env.DB.prepare(`SELECT id,department_id,is_active FROM employees WHERE id IN (${placeholders})`).bind(...assigneeIds).all<any>();
        if (people.results.length !== assigneeIds.length || people.results.some((p:any) => !p.is_active || p.department_id !== departmentId)) return withCors(json({ error: "Every assignee must be an active employee in the selected department." }, 400), env);
        const id = "tsk_" + crypto.randomUUID();
        const now = new Date().toISOString();
        const statements = [
          env.DB.prepare("INSERT INTO tasks (id,title,description,category,department_id,created_by,assignee_id,status,priority,original_due_date,due_date,created_at,updated_at) VALUES (?,?,?,?,?,?,?,'ASSIGNED',?,?,?,?,?)").bind(id,title,description || null,category,departmentId,actor.id,assigneeIds[0],priority,dueDate,dueDate,now,now),
          ...assigneeIds.map((personId:string) => env.DB.prepare("INSERT INTO task_assignees (task_id,employee_id,assigned_by) VALUES (?,?,?)").bind(id,personId,actor.id)),
          env.DB.prepare("INSERT INTO task_activity (id,task_id,actor_id,event_type,new_value,reason) VALUES (?,?,?,'TASK_CREATED',?,?)").bind(crypto.randomUUID(),id,actor.id,title,"Task created"),
          env.DB.prepare("INSERT INTO task_activity (id,task_id,actor_id,event_type,new_value) VALUES (?,?,?,'ASSIGNEES_SET',?)").bind(crypto.randomUUID(),id,actor.id,assigneeIds.join(","))
        ];
        await env.DB.batch(statements);
        return withCors(json({ ok:true, id }, 201), env);
      }

      const taskMatch = url.pathname.match(/^\/api\/tasks\/([^/]+)(?:\/(activity|action))?$/);
      if (taskMatch && request.method === "GET" && taskMatch[2] === "activity") {
        const actor = await authenticatedEmployee(request, env);
        if (!actor) return withCors(json({ error: "Authentication required." }, 401), env);
        const taskId = taskMatch[1];
        const task = await env.DB.prepare("SELECT id,department_id,assignee_id FROM tasks WHERE id=?").bind(taskId).first<any>();
        if (!task) return withCors(json({ error: "Task not found." }, 404), env);
        const allowed = ["OWNER","MD"].includes(actor.role) || (actor.role === "MANAGER" && actor.department_id === task.department_id) || task.assignee_id === actor.id || !!(await env.DB.prepare("SELECT 1 AS ok FROM task_assignees WHERE task_id=? AND employee_id=?").bind(taskId,actor.id).first());
        if (!allowed) return withCors(json({ error: "You do not have access to this task." }, 403), env);
        const rows = await env.DB.prepare("SELECT a.id,a.event_type,a.old_value,a.new_value,a.reason,a.created_at,e.full_name AS actor_name FROM task_activity a JOIN employees e ON e.id=a.actor_id WHERE a.task_id=? ORDER BY a.created_at DESC").bind(taskId).all();
        return withCors(json({ data: rows.results }), env);
      }

      if (taskMatch && request.method === "POST" && taskMatch[2] === "action") {
        const actor = await authenticatedEmployee(request, env);
        if (!actor) return withCors(json({ error: "Authentication required." }, 401), env);
        const taskId = taskMatch[1];
        const task = await env.DB.prepare("SELECT * FROM tasks WHERE id=?").bind(taskId).first<any>();
        if (!task) return withCors(json({ error: "Task not found." }, 404), env);
        const body = await request.json() as any;
        const action = String(body.action || "");
        const isManager = ["OWNER","MD"].includes(actor.role) || (actor.role === "MANAGER" && actor.department_id === task.department_id);
        const isAssignee = task.assignee_id === actor.id || !!(await env.DB.prepare("SELECT 1 AS ok FROM task_assignees WHERE task_id=? AND employee_id=?").bind(taskId,actor.id).first());
        if (!isManager && !isAssignee) return withCors(json({ error: "You do not have access to update this task." }, 403), env);
        const now = new Date().toISOString();
        let update: D1PreparedStatement | null = null;
        let eventType = "";
        let oldValue = "";
        let newValue = "";
        let reason = String(body.reason || body.comment || "").trim();
        if (action === "COMMENT") {
          if (!reason || reason.length > 2000) return withCors(json({ error: "Enter a progress remark (up to 2,000 characters)." }, 400), env);
          eventType = "PROGRESS_REMARK"; newValue = reason; reason = "";
        } else if (action === "STATUS") {
          const status = String(body.status || "");
          const managerCanUpdate = isManager;
          const allowedForAssignee = ["IN_PROGRESS","ON_HOLD","CANCELLED"].includes(status) && isAssignee;
          const allowedForManager = ["ASSIGNED","IN_PROGRESS","ON_HOLD","CANCELLED"].includes(status) && managerCanUpdate;
          if (!allowedForAssignee && !allowedForManager) return withCors(json({ error: "This status update is not permitted." }, 403), env);
          if (["COMPLETED","CANCELLED","UNDER_REVIEW"].includes(task.status)) return withCors(json({ error: "This task cannot be moved to that status." }, 409), env);
          const progressRemark=String(body.comment||"").trim();
          if(!progressRemark||progressRemark.length>2000)return withCors(json({error:"Add a progress remark (up to 2,000 characters) before changing the task status."},400),env);
          const cancellationReason=String(body.reason||"").trim();
          if(status==="CANCELLED"&&!cancellationReason)return withCors(json({error:"A reason is required to cancel a task."},400),env);
          oldValue = task.status; newValue = status; reason = status==="CANCELLED" ? "Cancellation reason: "+cancellationReason+" | Progress remark: "+progressRemark : progressRemark; eventType = status === "CANCELLED" ? "TASK_CANCELLED" : "STATUS_CHANGED";
          update = env.DB.prepare("UPDATE tasks SET status=?,updated_at=? WHERE id=?").bind(status,now,taskId);
        } else if (action === "SUBMIT_REVIEW") {
          if (!isAssignee || !["IN_PROGRESS","REWORK_REQUIRED","ON_HOLD"].includes(task.status)) return withCors(json({ error: "Only an assigned employee can submit active work for review." }, 403), env);
          const reviewRemark=String(body.comment||"").trim(); if(!reviewRemark||reviewRemark.length>2000)return withCors(json({error:"Add a progress remark before submitting for review."},400),env);
          oldValue = task.status; newValue = "UNDER_REVIEW"; reason=reviewRemark; eventType = "SUBMITTED_FOR_REVIEW";
          update = env.DB.prepare("UPDATE tasks SET status='UNDER_REVIEW',updated_at=? WHERE id=?").bind(now,taskId);
        } else if (action === "APPROVE" || action === "REWORK") {
          if (!isManager || task.status !== "UNDER_REVIEW") return withCors(json({ error: "Only the relevant manager can approve or return a task under review." }, 403), env);
          if (action === "REWORK" && !reason) return withCors(json({ error: "Provide a reason for rework." }, 400), env);
          const approvalRemark=String(body.comment||body.reason||"").trim(); if(!approvalRemark||approvalRemark.length>2000)return withCors(json({error:"Add a progress remark before changing the review status."},400),env);
          reason=approvalRemark;
          oldValue = task.status; newValue = action === "APPROVE" ? "COMPLETED" : "REWORK_REQUIRED";
          eventType = action === "APPROVE" ? "TASK_APPROVED" : "REWORK_REQUESTED";
          update = action === "APPROVE"
            ? env.DB.prepare("UPDATE tasks SET status='COMPLETED',approved_by=?,approved_at=?,completed_at=?,updated_at=? WHERE id=?").bind(actor.id,now,now,now,taskId)
            : env.DB.prepare("UPDATE tasks SET status='REWORK_REQUIRED',approved_by=NULL,approved_at=NULL,completed_at=NULL,updated_at=? WHERE id=?").bind(now,taskId);
        } else if (action === "CHANGE_DEADLINE") {
          if (!isManager || !body.dueDate || !reason) return withCors(json({ error: "Management must provide a new deadline and a reason." }, 403), env);
          oldValue = task.due_date || ""; newValue = String(body.dueDate); eventType = "DEADLINE_CHANGED";
          update = env.DB.prepare("UPDATE tasks SET due_date=?,updated_at=? WHERE id=?").bind(newValue,now,taskId);
        } else if (action === "CANCEL") {
          if (!isManager || task.status === "COMPLETED") return withCors(json({ error: "Only management can cancel a task that is not completed." }, 403), env);
          oldValue = task.status; newValue = "CANCELLED"; eventType = "TASK_CANCELLED";
          update = env.DB.prepare("UPDATE tasks SET status='CANCELLED',updated_at=? WHERE id=?").bind(now,taskId);
        } else {
          return withCors(json({ error: "Unsupported task action." }, 400), env);
        }
        const statements = [];
        if (update) statements.push(update);
        statements.push(env.DB.prepare("INSERT INTO task_activity (id,task_id,actor_id,event_type,old_value,new_value,reason) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(),taskId,actor.id,eventType,oldValue || null,newValue || null,reason || null));
        if(["STATUS","SUBMIT_REVIEW","APPROVE","REWORK"].includes(action)) statements.push(env.DB.prepare("INSERT INTO task_activity (id,task_id,actor_id,event_type,new_value) VALUES (?,?,?,'PROGRESS_REMARK',?)").bind(crypto.randomUUID(),taskId,actor.id,String(action==="REWORK"?(body.comment||body.reason):(body.comment)).trim()));
        await env.DB.batch(statements);
        return withCors(json({ ok:true }), env);
      }

      if (env.ASSETS) return env.ASSETS.fetch(request);
      return withCors(json({ error: "Not found." }, 404), env);
    } catch (error) {
      const incidentId = crypto.randomUUID();
      console.error("Operations API request failed", { incidentId, path: new URL(request.url).pathname, method: request.method, error: error instanceof Error ? error.message : String(error) });
      return withCors(json({ error: "Request could not be completed. Please share reference " + incidentId + " with the administrator.", incidentId }, 500), env);
    }
  },
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const periodType = controller.cron === "0 4 1 * *" ? "MONTHLY" : "WEEKLY";
    ctx.waitUntil(runGoogleSheetsBackup(env,periodType,false).then(result=>{if(!result.ok)console.error("Scheduled Google Sheets backup failed",result);}));
  }
};


function base64Url(value:string):string {
  return btoa(value).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
}
function bytesBase64Url(value:ArrayBuffer):string {
  let binary="";new Uint8Array(value).forEach(b=>binary+=String.fromCharCode(b));return btoa(binary).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
}
async function googleAccessToken(serviceJson:string):Promise<string>{
  const account=JSON.parse(serviceJson);
  if(!account.client_email||!account.private_key)throw new Error("Google service account JSON is missing client_email or private_key.");
  const now=Math.floor(Date.now()/1000);
  const header=base64Url(JSON.stringify({alg:"RS256",typ:"JWT"}));
  const claims=base64Url(JSON.stringify({iss:account.client_email,scope:"https://www.googleapis.com/auth/spreadsheets",aud:account.token_uri||"https://oauth2.googleapis.com/token",iat:now,exp:now+3600}));
  const unsigned=header+"."+claims;
  const pem=String(account.private_key).replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"");
  const binary=atob(pem);const keyBytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));
  const key=await crypto.subtle.importKey("pkcs8",keyBytes,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const signature=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(unsigned));
  const assertion=unsigned+"."+bytesBase64Url(signature);
  const tokenResponse=await fetch(account.token_uri||"https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
  const tokenData=await tokenResponse.json() as any;
  if(!tokenResponse.ok||!tokenData.access_token)throw new Error("Google OAuth failed: "+(tokenData.error_description||tokenData.error||tokenResponse.status));
  return tokenData.access_token;
}
async function appendUniqueSheetRows(token:string,spreadsheetId:string,tab:string,headers:string[],rows:any[][]):Promise<number>{
  const base="https://sheets.googleapis.com/v4/spreadsheets/"+encodeURIComponent(spreadsheetId)+"/values/";
  const range=encodeURIComponent(tab+"!A:Z");
  const existingResponse=await fetch(base+range,{headers:{authorization:"Bearer "+token}});
  const existingData=await existingResponse.json() as any;
  if(!existingResponse.ok)throw new Error("Google Sheets read failed for "+tab+": "+(existingData.error?.message||existingResponse.status));
  const values:any[][]=existingData.values||[];
  let existingRows=values;
  if(!values.length){
    const headerUrl=base+encodeURIComponent(tab+"!A1")+":append?valueInputOption=RAW&insertDataOption=INSERT_ROWS";
    const headerResponse=await fetch(headerUrl,{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({majorDimension:"ROWS",values:[headers]})});
    const headerData=await headerResponse.json() as any;
    if(!headerResponse.ok)throw new Error("Google Sheets header creation failed for "+tab+": "+(headerData.error?.message||headerResponse.status));
    existingRows=[headers];
  }else if(String(values[0]?.[0]||"")!=="Record ID"&&String(values[0]?.[0]||"")!=="Activity ID"){
    throw new Error("The first row in "+tab+" is not the expected header. Please clear the tab or add the documented header row before retrying.");
  }
  const existing=new Set<string>(existingRows.slice(1).map((row:any[])=>String(row[0]||"")));
  const fresh=rows.filter(row=>row[0]&&!existing.has(String(row[0])));
  if(!fresh.length)return 0;
  const appendUrl=base+encodeURIComponent(tab+"!A1")+":append?valueInputOption=RAW&insertDataOption=INSERT_ROWS";
  const appendResponse=await fetch(appendUrl,{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({majorDimension:"ROWS",values:fresh})});
  const appendData=await appendResponse.json() as any;
  if(!appendResponse.ok)throw new Error("Google Sheets append failed for "+tab+": "+(appendData.error?.message||appendResponse.status));
  return fresh.length;
}
async function runGoogleSheetsBackup(env:Env,periodType:"WEEKLY"|"MONTHLY",force:boolean):Promise<any>{
  if(!env.GOOGLE_SERVICE_ACCOUNT_JSON||!env.GOOGLE_SHEETS_SPREADSHEET_ID)return {ok:false,error:"Google Sheets integration is not configured. Add GOOGLE_SERVICE_ACCOUNT_JSON and GOOGLE_SHEETS_SPREADSHEET_ID as Worker secrets/variables."};
  const now=new Date();
  let start:Date,end:Date,key:string;
  if(periodType==="MONTHLY"){
    start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1));end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1));key=start.toISOString().slice(0,7);
  }else{
    end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));start=new Date(end.getTime()-7*86400000);key=start.toISOString().slice(0,10)+"_"+new Date(end.getTime()-86400000).toISOString().slice(0,10);
  }
  const startIso=start.toISOString(),endIso=end.toISOString();
  const prior=await env.DB.prepare("SELECT id,status FROM backup_runs WHERE period_type=? AND period_key=?").bind(periodType,key).first<any>();
  if(prior?.status==="SUCCESS"&&!force)return {ok:true,skipped:true,periodType,periodKey:key,message:"This period has already been backed up."};
  const runId=prior?.id||crypto.randomUUID();
  await env.DB.prepare("INSERT INTO backup_runs (id,period_type,period_key,status,started_at,error_message) VALUES (?,?,?,'RUNNING',?,NULL) ON CONFLICT(period_type,period_key) DO UPDATE SET status='RUNNING',started_at=excluded.started_at,error_message=NULL").bind(runId,periodType,key,new Date().toISOString()).run();
  try{
    const tasks=await env.DB.prepare("SELECT t.id,t.title,d.name AS department_name,COALESCE((SELECT GROUP_CONCAT(e.full_name, ', ') FROM task_assignees ta JOIN employees e ON e.id=ta.employee_id WHERE ta.task_id=t.id),assignee.full_name,'') AS assignees,t.category,t.status,t.priority,t.created_at,t.original_due_date,t.due_date,t.completed_at FROM tasks t JOIN departments d ON d.id=t.department_id LEFT JOIN employees assignee ON assignee.id=t.assignee_id ORDER BY t.created_at").all<any>();
    const activities=await env.DB.prepare("SELECT a.id,a.task_id,e.full_name AS actor_name,a.event_type,a.old_value,a.new_value,a.reason,a.created_at FROM task_activity a LEFT JOIN employees e ON e.id=a.actor_id ORDER BY a.created_at").all<any>();
    const taskRows=(tasks.results||[]).map((t:any)=>[t.id,t.title,t.department_name,t.assignees,t.category,t.status,t.priority,t.created_at,t.original_due_date,t.due_date,t.completed_at]);
    const activityRows=(activities.results||[]).map((a:any)=>[a.id,a.task_id,a.actor_name,a.event_type,a.old_value,a.new_value,a.reason,a.created_at]);
    const token=await googleAccessToken(env.GOOGLE_SERVICE_ACCOUNT_JSON);
    const prefix=periodType==="WEEKLY"?"AlMaase_Weekly_":"AlMaase_Monthly_";
    const taskCount=await appendUniqueSheetRows(token,env.GOOGLE_SHEETS_SPREADSHEET_ID,prefix+"Tasks",["Record ID","Task title","Department","Assignees","Category","Status","Priority","Created at","Original deadline","Current deadline","Completed at"],taskRows);
    const activityCount=await appendUniqueSheetRows(token,env.GOOGLE_SHEETS_SPREADSHEET_ID,prefix+"Activity",["Activity ID","Task ID","Actor","Event type","Previous value","New value","Reason","Created at"],activityRows);
    await env.DB.prepare("UPDATE backup_runs SET status='SUCCESS',task_count=?,activity_count=?,completed_at=?,error_message=NULL WHERE id=?").bind(taskCount,activityCount,new Date().toISOString(),runId).run();
    return {ok:true,periodType,periodKey:key,taskCount,activityCount};
  }catch(error){
    const message=error instanceof Error?error.message:String(error);
    await env.DB.prepare("UPDATE backup_runs SET status='FAILED',error_message=?,completed_at=? WHERE id=?").bind(message.slice(0,1000),new Date().toISOString(),runId).run();
    return {ok:false,periodType,periodKey:key,error:message};
  }
}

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
