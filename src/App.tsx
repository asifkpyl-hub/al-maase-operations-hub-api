import { FormEvent, useEffect, useState } from "react";
import { Activity, ArrowRight, CheckCircle2, CircleHelp, ClipboardList, Clock3, LogOut, ShieldCheck } from "lucide-react";

type Employee = { id: string; fullName: string; email: string; role: string; departmentId: string | null };
type Task = { id: string; title: string; category: string; department_id: string; assignee_id: string; status: string; priority: string; due_date: string | null };

const API = "";

function BrandLogo({ compact = false }: { compact?: boolean }) {
  return <svg className={compact ? "brand-logo compact" : "brand-logo"} viewBox="0 0 560 112" role="img" aria-label="Al Maase Audit and Business Solutions — The Complete Business Solutions">
    <g transform="translate(2 5)">
      <path d="M4 101 24 22Q29 3 43 3q12 0 19 14l31 57 32-57q7-14 20-14 14 0 19 19l20 79h-40l-9-43-25 43H83L58 58l-10 43Z" fill="#174b4d"/>
      <path d="m132 101 49-83q7-13 19-13 12 0 20 13l49 83h-45l-25-43-24 43Z" fill="#b18445"/>
    </g>
    <text x="292" y="58" fill="#174b4d" fontFamily="Arial, sans-serif" fontSize="53" fontWeight="800" letterSpacing="2">AL MAASE</text>
    <text x="294" y="84" fill="#b18445" fontFamily="Arial, sans-serif" fontSize="17" fontWeight="700" letterSpacing="3">AUDIT &amp; BUSINESS SOLUTIONS</text>
    <text x="14" y="108" fill="#777777" fontFamily="Georgia, serif" fontSize="12" letterSpacing="3.5">THE COMPLETE BUSINESS SOLUTIONS</text>
  </svg>;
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
