import { useMemo, useState } from "react";
import { Activity, AlertCircle, ArrowDownToLine, BriefcaseBusiness, CalendarDays, CheckCircle2, ChevronDown, CirclePlus, ClipboardList, LayoutDashboard, Search, Users } from "lucide-react";

type TaskStatus = "New" | "Assigned" | "In Progress" | "On Hold" | "Under Review" | "Rework Required" | "Completed" | "Cancelled";
type Priority = "Low" | "Medium" | "High" | "Urgent";
type Task = { id: string; title: string; client: string; department: string; assignee: string; due: string; status: TaskStatus; priority: Priority };

const initialTasks: Task[] = [
  { id: "AM-1001", title: "Prepare monthly VAT return", client: "North Star Trading", department: "Tax", assignee: "Tax Executive", due: "2026-12-08", status: "In Progress", priority: "High" },
  { id: "AM-1002", title: "Complete audit fieldwork checklist", client: "Crescent Building Materials", department: "Auditing", assignee: "Audit Executive", due: "2026-12-09", status: "Under Review", priority: "Medium" },
  { id: "AM-1003", title: "Follow up on business health check leads", client: "Internal", department: "Sales & Marketing", assignee: "Sales Executive", due: "2026-12-05", status: "Assigned", priority: "Urgent" },
  { id: "AM-1004", title: "Prepare corporate services proposal", client: "Internal", department: "Business Solutions", assignee: "Solutions Executive", due: "2026-12-11", status: "New", priority: "Medium" }
];

const statuses: TaskStatus[] = ["New", "Assigned", "In Progress", "On Hold", "Under Review", "Rework Required", "Completed", "Cancelled"];
const departments = ["All Departments", "Auditing", "Tax", "Sales & Marketing", "Business Solutions"];

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState({ title: "", client: "", department: "Sales & Marketing", assignee: "", due: "", priority: "Medium" as Priority });

  const filtered = useMemo(() => tasks.filter(task =>
    (statusFilter === "All Statuses" || task.status === statusFilter) &&
    (departmentFilter === "All Departments" || task.department === departmentFilter) &&
    [task.id, task.title, task.client, task.assignee].join(" ").toLowerCase().includes(search.toLowerCase())
  ), [tasks, statusFilter, departmentFilter, search]);

  const completed = tasks.filter(t => t.status === "Completed").length;
  const overdue = tasks.filter(t => t.status !== "Completed" && t.status !== "Cancelled" && t.due < new Date().toISOString().slice(0, 10)).length;

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.title.trim() || !draft.assignee.trim() || !draft.due) return;
    setTasks(prev => [{ ...draft, id: `AM-${1001 + prev.length}`, client: draft.client || "Internal", status: "New" }, ...prev]);
    setDraft({ title: "", client: "", department: "Sales & Marketing", assignee: "", due: "", priority: "Medium" });
    setShowCreate(false);
  }

  function changeStatus(id: string, status: TaskStatus) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status } : t));
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">AM</div><div><strong>AL MAASE</strong><span>OPERATIONS HUB</span></div></div>
      <div className="nav-label">WORKSPACE</div>
      <a className="nav active"><LayoutDashboard size={18}/> Overview</a>
      <a className="nav"><ClipboardList size={18}/> Task Register</a>
      <a className="nav"><Users size={18}/> Employees</a>
      <a className="nav"><BriefcaseBusiness size={18}/> Clients</a>
      <a className="nav"><Activity size={18}/> Reports & Activity</a>
      <div className="sidebar-bottom"><div className="user-avatar">AM</div><div><strong>Workspace preview</strong><span>Setup in progress</span></div><ChevronDown size={15}/></div>
    </aside>

    <main className="main">
      <header className="topbar"><div><div className="eyebrow">AL MAASE / WORKSPACE</div><h1>Operations overview</h1></div><div className="top-actions"><span className="date-label"><CalendarDays size={16}/> {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span><button className="primary" onClick={() => setShowCreate(true)}><CirclePlus size={17}/> Create task</button></div></header>

      <section className="welcome"><div><div className="welcome-kicker">COMPANY WORKSPACE</div><h2>Good work starts with clarity.</h2><p>Track responsibilities, deadlines and delivery across every department.</p></div><div className="welcome-icon"><ClipboardList size={42}/></div></section>

      <section className="stats">
        <div className="stat"><span className="stat-icon green"><ClipboardList size={19}/></span><span className="stat-label">Total tasks</span><strong>{tasks.length}</strong><small>In this preview</small></div>
        <div className="stat"><span className="stat-icon blue"><CheckCircle2 size={19}/></span><span className="stat-label">Completed</span><strong>{completed}</strong><small>Awaiting live database connection</small></div>
        <div className="stat"><span className="stat-icon orange"><AlertCircle size={19}/></span><span className="stat-label">Overdue</span><strong>{overdue}</strong><small>Based on due date</small></div>
        <div className="stat"><span className="stat-icon purple"><Users size={19}/></span><span className="stat-label">Departments</span><strong>4</strong><small>Configured for AL MAASE</small></div>
      </section>

      <section className="section-head"><div><h3>Task register</h3><p>Review work items and current delivery status.</p></div><button className="secondary" onClick={() => window.alert("Excel export will be enabled after the live API and reporting module are connected.")}><ArrowDownToLine size={16}/> Export</button></section>

      <section className="filters">
        <div className="search"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks, clients or assignees"/></div>
        <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)}>{departments.map(d => <option key={d}>{d}</option>)}</select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option>All Statuses</option>{statuses.map(s => <option key={s}>{s}</option>)}</select>
      </section>

      <section className="table-wrap"><table><thead><tr><th>TASK</th><th>CLIENT / PROJECT</th><th>DEPARTMENT</th><th>ASSIGNEE</th><th>DUE DATE</th><th>PRIORITY</th><th>STATUS</th></tr></thead><tbody>
        {filtered.map(task => <tr key={task.id}><td><strong>{task.title}</strong><small>{task.id}</small></td><td>{task.client}</td><td>{task.department}</td><td>{task.assignee}</td><td>{new Date(task.due + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</td><td><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span></td><td><select className="status-select" value={task.status} onChange={e => changeStatus(task.id, e.target.value as TaskStatus)}>{statuses.map(s => <option key={s}>{s}</option>)}</select></td></tr>)}
        {filtered.length === 0 && <tr><td colSpan={7} className="empty">No tasks match these filters.</td></tr>}
      </tbody></table></section>
      <p className="prototype-note"><AlertCircle size={15}/> Preview data only. Changes are held in this browser session and are not saved to company records.</p>
    </main>

    {showCreate && <div className="modal-backdrop" onClick={() => setShowCreate(false)}><form className="modal" onSubmit={addTask} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">TASK REGISTER</span><h2>Create a task</h2></div><button type="button" className="close" onClick={() => setShowCreate(false)}>×</button></div>
      <label>Task title<input required value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Enter task title"/></label>
      <label>Client / project<input value={draft.client} onChange={e => setDraft({ ...draft, client: e.target.value })} placeholder="Client name or Internal"/></label>
      <div className="form-grid"><label>Department<select value={draft.department} onChange={e => setDraft({ ...draft, department: e.target.value })}>{departments.slice(1).map(d => <option key={d}>{d}</option>)}</select></label><label>Priority<select value={draft.priority} onChange={e => setDraft({ ...draft, priority: e.target.value as Priority })}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></label></div>
      <label>Assignee<input required value={draft.assignee} onChange={e => setDraft({ ...draft, assignee: e.target.value })} placeholder="Employee name"/></label>
      <label>Due date<input required type="date" value={draft.due} onChange={e => setDraft({ ...draft, due: e.target.value })}/></label>
      <div className="modal-actions"><button type="button" className="secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="primary" type="submit">Add preview task</button></div>
    </form></div>}
  </div>;
}