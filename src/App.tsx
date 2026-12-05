import { FormEvent, useEffect, useState } from "react";
import { Activity, ArrowRight, CheckCircle2, CircleHelp, ClipboardList, Clock3, LogOut, ShieldCheck } from "lucide-react";

type Employee = { id: string; fullName: string; email: string; role: string; departmentId: string | null };
type Task = { id: string; title: string; category: string; department_id: string; assignee_id: string; status: string; priority: string; due_date: string | null };

const API = "";

const BRAND_LOGO = "data:image/webp;base64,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";

function BrandLogo({ compact = false }: { compact?: boolean }) {
  return <img className={compact ? "brand-logo compact" : "brand-logo"} src={BRAND_LOGO} alt="AL MAASE — Audit & Business Solutions — The Complete Business Solutions" />;
}

export default function App() {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadSession() {
    try {
      const response = await fetch(API + "/api/auth/me", { credentials: "same-origin" });
      if (!response.ok) { setEmployee(null); return; }
      const data = await response.json();
      setEmployee(data.employee);
    } catch {
      setError("Unable to reach the operations service. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function loadTasks() {
    try {
      const response = await fetch(API + "/api/tasks", { credentials: "same-origin" });
      if (!response.ok) throw new Error("Tasks could not be loaded.");
      const data = await response.json();
      setTasks(data.data || []);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Tasks could not be loaded.");
    }
  }

  useEffect(() => { void loadSession(); }, []);
  useEffect(() => { if (employee) void loadTasks(); }, [employee]);

  async function login(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch(API + "/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Sign-in failed.");
      setEmployee(data.employee);
      setPassword("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function logout() {
    await fetch(API + "/api/auth/logout", { method: "POST", credentials: "same-origin" });
    setEmployee(null);
    setTasks([]);
    setNotice("");
  }

  if (loading) return <div className="loading-screen"><div className="brand-symbol">AM</div><p>Securing your workspace…</p></div>;

  if (!employee) return <main className="login-screen">
    <section className="login-brand">
      <div className="login-logo-panel"><BrandLogo /></div>
      <div className="brand-wordmark"><span>OPERATIONS HUB</span></div>
      <div className="login-message"><span className="overline">ONE WORKSPACE. CLEAR ACCOUNTABILITY.</span><h1>Bring every task<br/>into focus.</h1><p>A secure workspace for teams, deadlines and delivery across AL MAASE.</p></div>
      <div className="login-foot"><ShieldCheck size={16}/> Private company workspace</div>
    </section>
    <section className="login-panel">
      <form className="login-card" onSubmit={login}>
        <div className="mobile-brand"><div className="login-logo-panel"><BrandLogo /></div></div>
        <span className="overline">TEAM ACCESS</span>
        <h2>Welcome back</h2>
        <p className="muted">Sign in using your company account.</p>
        {error && <div className="alert-error" role="alert">{error}</div>}
        <label htmlFor="email">Company email</label>
        <input id="email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@company.com"/>
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password"/>
        <button className="sign-in" type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"} <ArrowRight size={17}/></button>
        <div className="login-security"><ShieldCheck size={16}/><span>Your session is protected with a secure, HTTP-only sign-in cookie.</span></div>
        <p className="help-line"><CircleHelp size={14}/> Need access? Contact your company administrator.</p>
      </form>
    </section>
  </main>;

  const completed = tasks.filter(t => t.status === "COMPLETED").length;
  const inProgress = tasks.filter(t => t.status === "IN_PROGRESS").length;
  const open = tasks.filter(t => !["COMPLETED", "CANCELLED"].includes(t.status)).length;

  return <div className="app-shell">
    <aside className="app-sidebar">
      <div className="app-brand"><div className="sidebar-logo-panel"><BrandLogo compact /></div><span className="app-brand-caption">OPERATIONS HUB</span></div>
      <div className="nav-caption">WORKSPACE</div>
      <div className="nav-item selected"><Activity size={17}/> Overview</div>
      <div className="nav-item"><ClipboardList size={17}/> Task Register</div>
      <div className="nav-item disabled"><span className="nav-dot"/> Employees <small>Next</small></div>
      <div className="nav-item disabled"><span className="nav-dot"/> Clients <small>Next</small></div>
      <div className="sidebar-bottom"><div className="avatar">{employee.fullName.slice(0,1).toUpperCase()}</div><div className="profile-text"><strong>{employee.fullName}</strong><span>{employee.role}</span></div><button className="icon-button" title="Sign out" onClick={logout}><LogOut size={16}/></button></div>
    </aside>
    <main className="app-main">
      <header className="main-header"><div><span className="overline">AL MAASE / WORKSPACE</span><h1>Operations overview</h1><p>Welcome back, {employee.fullName.split(" ")[0]}.</p></div><div className="role-chip"><ShieldCheck size={15}/> {employee.role}</div></header>
      <section className="welcome-card"><div><span className="overline light">COMPANY WORKSPACE</span><h2>Your work, clearly in view.</h2><p>One place to manage responsibilities, priorities and delivery.</p></div><div className="welcome-art"><Activity size={38}/></div></section>
      <section className="metric-grid">
        <article className="metric-card"><span className="metric-icon"><ClipboardList size={18}/></span><span>Open tasks</span><strong>{open}</strong><small>Active work items</small></article>
        <article className="metric-card"><span className="metric-icon green"><CheckCircle2 size={18}/></span><span>Completed</span><strong>{completed}</strong><small>Approved completion status</small></article>
        <article className="metric-card"><span className="metric-icon amber"><Clock3 size={18}/></span><span>In progress</span><strong>{inProgress}</strong><small>Currently being worked on</small></article>
        <article className="metric-card"><span className="metric-icon violet"><ShieldCheck size={18}/></span><span>Your access</span><strong className="access-value">{employee.role}</strong><small>Authenticated account</small></article>
      </section>
      {notice && <div className="alert-error">{notice}</div>}
      <section className="content-card">
        <div className="content-heading"><div><h3>Recent tasks</h3><p>Live records from the company database.</p></div><span className="live-pill">LIVE DATABASE</span></div>
        {tasks.length ? <div className="task-list">{tasks.slice(0,8).map(task => <div className="task-row" key={task.id}><div className="task-title"><strong>{task.title}</strong><span>{task.id} · {task.category.replaceAll("_"," ")}</span></div><span className={"status-pill " + task.status.toLowerCase()}>{task.status.replaceAll("_"," ")}</span><span className="task-date">{task.due_date || "No due date"}</span></div>)}</div> : <div className="empty-state"><div className="empty-icon"><ClipboardList size={23}/></div><strong>No tasks have been created yet</strong><p>Your company task register is connected and ready for its first task.</p></div>}
      </section>
      <div className="setup-note"><ShieldCheck size={16}/><span>Secure sign-in is active. Employee administration, department permissions and task workflows are the next implementation stage.</span></div>
    </main>
  </div>;
}
