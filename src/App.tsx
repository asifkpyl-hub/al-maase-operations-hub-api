import { FormEvent, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Activity, ArrowRight, CheckCircle2, CircleHelp, ClipboardList, Clock3, LogOut, ShieldCheck, Plus, BarChart3, FileSpreadsheet, FileText, Download, ListTodo, AlertTriangle, Timer, TrendingUp, CalendarCheck, Database, RefreshCw, Layers } from "lucide-react";
import OperationsExtensions from "./OperationsExtensions";

type Employee = { id: string; fullName: string; email: string; role: string; departmentId: string | null };
type Task = { id: string; title: string; description?: string | null; category: string; department_id: string; assignee_id: string; assignee_ids?: string; assignee_names?: string; department_name?: string; created_by?: string; status: string; priority: string; due_date: string | null };

const API = "";

const BRAND_LOGO = "data:image/png;base64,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";

function BrandLogo({ compact = false }: { compact?: boolean }) {
  return <img className={compact ? "brand-logo compact" : "brand-logo"} src={BRAND_LOGO} alt="AL MAASE — Audit & Business Solutions — The Complete Business Solutions" />;
}

export default function App() {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [setupRequired, setSetupRequired] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [bootstrapSecret, setBootstrapSecret] = useState("");
  const [activeView, setActiveView] = useState<"overview" | "tasks" | "employees" | "departments" | "performance" | "reports" | "backups" | "extensions">("overview");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [managedEmployees, setManagedEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [employeeFormOpen, setEmployeeFormOpen] = useState(false);
  const [newEmployeeName, setNewEmployeeName] = useState("");
  const [newEmployeeEmail, setNewEmployeeEmail] = useState("");
  const [newEmployeePassword, setNewEmployeePassword] = useState("");
  const [newEmployeeRole, setNewEmployeeRole] = useState("EXECUTIVE");
  const [newEmployeeDepartment, setNewEmployeeDepartment] = useState("");
  const [savingEmployee, setSavingEmployee] = useState(false);
  const [resetCredential, setResetCredential] = useState<{ fullName: string; email: string; password: string } | null>(null);
  const [resettingEmployeeId, setResettingEmployeeId] = useState<string | null>(null);
  const [removingEmployeeId, setRemovingEmployeeId] = useState<string | null>(null);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskDepartment, setTaskDepartment] = useState("");
  const [taskAssignees, setTaskAssignees] = useState<string[]>([]);
  const [taskCategory, setTaskCategory] = useState("CLIENT_SERVICES");
  const [taskPriority, setTaskPriority] = useState("MEDIUM");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [savingTask, setSavingTask] = useState(false);
  const [taskFilter, setTaskFilter] = useState("ALL");
  const [taskDepartmentFilter, setTaskDepartmentFilter] = useState("ALL");
  const [taskEmployeeFilter, setTaskEmployeeFilter] = useState("ALL");
  const [analytics, setAnalytics] = useState<any>(null);
  const [reportRows, setReportRows] = useState<any[]>([]);
  const [reportActivityRows, setReportActivityRows] = useState<any[]>([]);
  const [reportOverdue, setReportOverdue] = useState(false);
  const [reportFrom, setReportFrom] = useState("");
  const [reportTo, setReportTo] = useState("");
  const [reportDepartment, setReportDepartment] = useState("");
  const [reportEmployee, setReportEmployee] = useState("");
  const [reportStatus, setReportStatus] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [backupRuns, setBackupRuns] = useState<any[]>([]);
  const [backupConfigured, setBackupConfigured] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [appDialog, setAppDialog] = useState<any>(null);
  const [dialogValue, setDialogValue] = useState("");
  const [dialogReason, setDialogReason] = useState("");
  const [dialogBusy, setDialogBusy] = useState(false);

  async function loadSession() {
    try {
      const setupResponse = await fetch(API + "/api/auth/setup-status", { credentials: "same-origin" });
      if (setupResponse.ok) {
        const setupData = await setupResponse.json();
        setSetupRequired(Boolean(setupData.setupRequired));
      }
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
      const response = await fetch(API + "/api/tasks", { credentials: "same-origin", cache: "no-store", headers: { "cache-control": "no-cache" } });
      if (!response.ok) throw new Error("Tasks could not be loaded.");
      const data = await response.json();
      setTasks(data.data || []);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Tasks could not be loaded.");
    }
  }

  useEffect(() => { void loadSession(); }, []);
  async function loadAdministration() {
    try {
      const [departmentResponse, employeeResponse] = await Promise.all([
        fetch("/api/departments", { credentials: "same-origin" }),
        fetch("/api/employees", { credentials: "same-origin" })
      ]);
      if (!departmentResponse.ok) throw new Error("Departments could not be loaded.");
      const departmentData = await departmentResponse.json();
      setDepartments(departmentData.data || []);
      if (employeeResponse.ok) {
        const employeeData = await employeeResponse.json();
        setManagedEmployees(employeeData.data || []);
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Company administration could not be loaded.");
    }
  }

  async function createTask(e: FormEvent) {
    e.preventDefault(); setSavingTask(true); setNotice("");
    try {
      const response = await fetch("/api/tasks", { method:"POST", credentials:"same-origin", headers:{"content-type":"application/json"}, body:JSON.stringify({title:taskTitle,description:taskDescription,category:taskCategory,departmentId:taskDepartment || employee?.departmentId,assigneeIds:taskAssignees,priority:taskPriority,dueDate:taskDueDate || null}) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Task could not be created.");
      setTaskTitle(""); setTaskDescription(""); setTaskAssignees([]); setTaskDueDate(""); setTaskFormOpen(false); setNotice("Task created and assigned."); await loadTasks(); window.dispatchEvent(new Event("al-maase-task-changed"));
    } catch (e) { setNotice(e instanceof Error ? e.message : "Task could not be created."); } finally { setSavingTask(false); }
  }

  async function updateTask(taskId: string, action: string, extra: Record<string,string> = {}) {
    const response = await fetch("/api/tasks/" + taskId + "/action", {method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({action,...extra})});
    const data = await response.json(); if (!response.ok) { setNotice(data.error || "Task update failed."); return; }
    setNotice("Task updated."); await loadTasks(); window.dispatchEvent(new Event("al-maase-task-changed"));
  }

  function openTextDialog(title: string, description: string, onSubmit: (value: string, reason?: string) => Promise<void>, options: any = {}) { setDialogValue(options.value || ""); setDialogReason(""); setAppDialog({kind:options.kind||"text",title,description,onSubmit,...options}); }
  async function submitAppDialog() { if (!appDialog?.onSubmit || (!dialogValue.trim() && appDialog.kind!=="confirm")) return; if(appDialog.kind==="status" && appDialog.status==="CANCELLED" && !dialogReason.trim()){setNotice("A cancellation reason is required.");return;} setDialogBusy(true); try { await appDialog.onSubmit(dialogValue.trim(),dialogReason.trim()); if(!appDialog.preserveDialog) setAppDialog(null); } catch(e) { const message=e instanceof Error?e.message:"The request could not be completed."; setAppDialog((current:any)=>current?{...current,error:message}:current); setNotice(message); } finally { setDialogBusy(false); } }
  function openTaskDetails(task: Task) { setAppDialog({kind:"task",task,title:task.title,description:"Task details and available actions."}); }
  async function showTaskActivity(task: Task) { setAppDialog({kind:"loading",title:"Task activity",description:task.title,rows:[]}); try { const response=await fetch("/api/tasks/"+task.id+"/activity",{credentials:"same-origin"}); const data=await response.json(); if(!response.ok)throw new Error(data.error||"Activity could not be loaded."); setAppDialog({kind:"activity",title:"Task activity",description:task.title,rows:data.data||[]}); } catch(e) { setAppDialog({kind:"message",title:"Unable to load activity",description:e instanceof Error?e.message:"Please try again."}); } }
  async function addTaskRemark(taskId: string) { openTextDialog("Add progress remark","Enter a clear update about the work completed or progress made.",async comment=>{await updateTask(taskId,"COMMENT",{comment});}); }

  async function addEmployee(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    setSavingEmployee(true);
    try {
      const response = await fetch("/api/employees", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: newEmployeeName,
          email: newEmployeeEmail,
          password: newEmployeePassword,
          role: newEmployeeRole,
          departmentId: newEmployeeDepartment || null
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Employee account could not be created.");
      setNewEmployeeName("");
      setNewEmployeeEmail("");
      setNewEmployeePassword("");
      setNewEmployeeRole("EXECUTIVE");
      setNewEmployeeDepartment("");
      setEmployeeFormOpen(false);
      setNotice("Employee account created successfully.");
      await loadAdministration();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Employee account could not be created.");
    } finally {
      setSavingEmployee(false);
    }
  }

  async function requestEmployeeDeactivation(person: any) {
    setAppDialog({
      kind: "confirm",
      title: "Remove employee from the register?",
      description: `Deactivate ${person.full_name} (${person.email})? They will no longer be able to sign in or receive new task assignments. Existing tasks, reports and activity history will be retained.`,
      onSubmit: async () => {
        setNotice("");
        setRemovingEmployeeId(person.id);
        try {
          const response = await fetch(`/api/employees/${encodeURIComponent(person.id)}/deactivate`, { method: "POST", credentials: "same-origin" });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Employee could not be removed.");
          setNotice(`${person.full_name} has been removed from active employees. Historical records were retained.`);
          await loadAdministration();
        } finally {
          setRemovingEmployeeId(null);
        }
      }
    });
  }

  async function resetEmployeePassword(person: any) {
    setAppDialog({kind:"confirm",title:"Reset employee password?",description:`Reset the password for ${person.full_name}? Their existing sessions will be signed out.`,onSubmit:async()=>{await performEmployeePasswordReset(person);}});
  }

  async function performEmployeePasswordReset(person: any) {
    setNotice("");
    setResetCredential(null);
    setResettingEmployeeId(person.id);
    try {
      const response = await fetch(`/api/employees/${encodeURIComponent(person.id)}/reset-password`, {
        method: "POST",
        credentials: "same-origin"
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Password reset could not be completed.");
      setResetCredential({ fullName: data.employee.fullName, email: data.employee.email, password: data.temporaryPassword });
      setNotice("Temporary password generated. Copy it now and share it securely with the employee.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Password reset could not be completed.");
    } finally {
      setResettingEmployeeId(null);
    }
  }



  function requestClearBackupHistory() {
    setAppDialog({
      kind: "confirm",
      title: "Clear backup history?",
      description: "This permanently deletes only backup history records from Cloudflare D1. Tasks and Google Sheets data will remain unchanged.",
      preserveDialog: true,
      onSubmit: async () => {
        setAppDialog({
          kind: "confirm",
          title: "Confirm clearing backup history",
          description: "Final confirmation: delete all backup history records from the app database?",
          onSubmit: async () => {
            const response = await fetch("/api/backups/clear-history", { method: "POST", credentials: "same-origin" });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Backup history could not be cleared.");
            setNotice("Backup history cleared.");
            await loadBackups();
          }
        });
      }
    });
  }

  async function loadBackups() {
    try {const response=await fetch("/api/backups/logs",{credentials:"same-origin"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Backup history could not be loaded.");setBackupRuns(data.data||[]);setBackupConfigured(Boolean(data.configured));}
    catch(e){setNotice(e instanceof Error?e.message:"Backup history could not be loaded.");}
  }
  async function runBackup(periodType:"WEEKLY"|"MONTHLY") {
    setBackupBusy(true);setNotice("");
    try {const response=await fetch("/api/backups/run",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({periodType})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Backup could not be completed.");setNotice("Backup completed. "+data.taskCount+" task rows and "+data.activityCount+" activity rows appended.");await loadBackups();}
    catch(e){setNotice(e instanceof Error?e.message:"Backup could not be completed.");await loadBackups();}
    finally{setBackupBusy(false);}
  }

  async function loadAnalytics() {
    try { const response=await fetch("/api/analytics",{credentials:"same-origin"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Performance data could not be loaded.");setAnalytics(data); }
    catch(e){setNotice(e instanceof Error?e.message:"Performance data could not be loaded.");}
  }
  async function generateReport() {
    setReportLoading(true);setNotice("");
    try { const params=new URLSearchParams();if(reportFrom)params.set("from",reportFrom);if(reportTo)params.set("to",reportTo);if(reportDepartment)params.set("departmentId",reportDepartment);if(reportEmployee)params.set("employeeId",reportEmployee);if(reportStatus)params.set("status",reportStatus);if(reportOverdue)params.set("overdue","1");
      const [response,activityResponse]=await Promise.all([fetch("/api/reports/tasks?"+params.toString(),{credentials:"same-origin"}),fetch("/api/reports/activity?"+params.toString(),{credentials:"same-origin"})]);const data=await response.json();const activityData=await activityResponse.json();if(!response.ok)throw new Error(data.error||"Task report could not be generated.");if(!activityResponse.ok)throw new Error(activityData.error||"Activity report could not be generated.");setReportRows(data.data||[]);setReportActivityRows(activityData.data||[]);setNotice("Report generated: "+(data.data||[]).length+" tasks and "+(activityData.data||[]).length+" activity records.");
    }catch(e){setNotice(e instanceof Error?e.message:"Report could not be generated.");}finally{setReportLoading(false);}
  }
  function downloadActivityCsv() {
    if(!reportActivityRows.length){setNotice("No activity records are available for this report.");return;}
    const columns=["Activity ID","Task ID","Task title","Department","Actor","Event","Previous value","New value","Progress remark","Reason","Date"];
    const fields=["id","task_id","task_title","department_name","actor_name","event_type","old_value","new_value","progress_remark","reason","created_at"];
    const quote=(v:any)=>'"'+String(v??"").replace(/"/g,'""')+'"';
    const csv=[columns.map(quote).join(","),...reportActivityRows.map(row=>fields.map(k=>quote(k==="progress_remark"?(row.event_type==="PROGRESS_REMARK"?(row.new_value||row.reason||""):(["STATUS_CHANGED","TASK_CANCELLED"].includes(row.event_type)?(row.reason||""):"")):row[k])).join(","))].join("\r\n");
    const blob=new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="AlMaase_Activity_Report_"+new Date().toISOString().slice(0,10)+".csv";link.click();URL.revokeObjectURL(url);
  }
  function downloadTaskCsv() {
    if(!reportRows.length){setNotice("Generate a report with records before downloading.");return;}
    const columns=["Task ID","Task title","Department","Assignees","Category","Status","Priority","Created date","Original deadline","Current deadline","Completed at","Approved by","Progress remarks"];
    const fields=["id","title","department_name","assignees","category","status","priority","created_at","original_due_date","due_date","completed_at","approved_by_name"];
    const remarksByTask=new Map<string,string[]>();reportActivityRows.filter(a=>["PROGRESS_REMARK","STATUS_CHANGED","TASK_CANCELLED"].includes(a.event_type)).forEach(a=>{const remark=a.event_type==="PROGRESS_REMARK"?(a.new_value||a.reason):(a.reason||"");if(remark){const list=remarksByTask.get(a.task_id)||[];list.push((a.actor_name? a.actor_name+": ":"")+String(remark));remarksByTask.set(a.task_id,list);}});
    const quote=(v:any)=>'"'+String(v??"").replace(/"/g,'""')+'"';
    const csv=[columns.map(quote).join(","),...reportRows.map(row=>[...fields.map(k=>row[k]),(remarksByTask.get(row.id)||[]).join(" | ")].map(quote).join(","))].join("\r\n");
    const blob=new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="AlMaase_Task_Report_"+new Date().toISOString().slice(0,10)+".csv";link.click();URL.revokeObjectURL(url);
  }
  useEffect(() => { if (employee) { void loadTasks(); if (["OWNER","MD","MANAGER"].includes(employee.role)) void loadAdministration(); } }, [employee]);
  // Near-real-time synchronization: poll every 5 seconds, refresh immediately when
  // the tab becomes visible/focused or reconnects, and react to in-app task mutations.
  useEffect(() => {
    if (!employee) return;
    let refreshing = false;
    const refresh = async () => {
      if (refreshing || document.visibilityState === "hidden") return;
      refreshing = true;
      try {
        await loadTasks();
        if (activeView === "extensions") window.dispatchEvent(new Event("al-maase-refresh"));
        if (activeView === "performance") await loadAnalytics();
      } finally { refreshing = false; }
    };
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    const onFocus = () => void refresh();
    const onTaskChanged = () => void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    window.addEventListener("al-maase-task-changed", onTaskChanged);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      window.removeEventListener("al-maase-task-changed", onTaskChanged);
    };
  }, [employee, activeView]);
  useEffect(() => {
    if (!employee) { setUnreadNotificationCount(0); return; }
    let active = true;
    const refreshUnreadCount = async () => {
      try {
        const response = await fetch("/api/extensions/notifications/count", { credentials: "same-origin" });
        if (!response.ok) return;
        const result = await response.json();
        if (active) setUnreadNotificationCount(Math.max(0, Number(result.unreadCount) || 0));
      } catch { /* Keep the last known count if the network is temporarily unavailable. */ }
    };
    void refreshUnreadCount();
    const onVisible = () => { if (document.visibilityState === "visible") void refreshUnreadCount(); };
    window.addEventListener("focus", refreshUnreadCount);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => void refreshUnreadCount(), 5000);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", refreshUnreadCount); document.removeEventListener("visibilitychange", onVisible); };
  }, [employee]);
  useEffect(() => { if(employee && activeView === "performance") void loadAnalytics(); }, [employee,activeView]);
  useEffect(() => { if(employee && activeView === "backups" && employee.role === "OWNER") void loadBackups(); }, [employee,activeView]);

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

  async function createOwner(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch(API + "/api/auth/bootstrap", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bootstrapSecret, fullName: ownerName, email, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Initial setup failed.");
      setEmployee(data.employee);
      setSetupRequired(false);
      setPassword("");
      setBootstrapSecret("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Initial setup failed. Please try again.");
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
      <form className="login-card" onSubmit={setupRequired ? createOwner : login}>
        <div className="mobile-brand"><div className="login-logo-panel"><BrandLogo /></div></div>
        <span className="overline">{setupRequired ? "FIRST-TIME CONFIGURATION" : "TEAM ACCESS"}</span>
        <h2>{setupRequired ? "Create owner account" : "Welcome back"}</h2>
        <p className="muted">{setupRequired ? "Set up the first secure administrator account for AL MAASE." : "Sign in using your company account."}</p>
        {error && <div className="alert-error" role="alert">{error}</div>}
        {setupRequired && <>
          <label htmlFor="ownerName">Owner / MD full name</label>
          <input id="ownerName" autoComplete="name" required value={ownerName} onChange={e => setOwnerName(e.target.value)} placeholder="Enter full name"/>
          <label htmlFor="bootstrapSecret">One-time setup secret</label>
          <input id="bootstrapSecret" type="password" autoComplete="off" required value={bootstrapSecret} onChange={e => setBootstrapSecret(e.target.value)} placeholder="Enter the secret configured in Cloudflare"/>
        </>}
        <label htmlFor="email">Company email</label>
        <input id="email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@company.com"/>
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete={setupRequired ? "new-password" : "current-password"} minLength={setupRequired ? 12 : undefined} required value={password} onChange={e => setPassword(e.target.value)} placeholder={setupRequired ? "Create a password (12+ characters)" : "Enter your password"}/>
        <button className="sign-in" type="submit" disabled={submitting}>{submitting ? (setupRequired ? "Creating account…" : "Signing in…") : (setupRequired ? "Create owner account" : "Sign in")} <ArrowRight size={17}/></button>
        <div className="login-security"><ShieldCheck size={16}/><span>{setupRequired ? "The first account receives Owner access. Setup can only be completed once." : "Your session is protected with a secure, HTTP-only sign-in cookie."}</span></div>
        {!setupRequired && <p className="help-line"><CircleHelp size={14}/> Need access? Contact your company administrator.</p>}
      </form>
    </section>
  </main>;

  const completed = tasks.filter(t => t.status === "COMPLETED").length;
  const inProgress = tasks.filter(t => t.status === "IN_PROGRESS").length;
  const underReview = tasks.filter(t => t.status === "UNDER_REVIEW").length;
  const open = tasks.filter(t => !["COMPLETED", "CANCELLED"].includes(t.status)).length;
  const today = new Date();
  const todayKey = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
  const isOverdueTask = (task: Task) => Boolean(task.due_date && task.due_date < todayKey && !["COMPLETED", "CANCELLED"].includes(task.status));
  const onHold = tasks.filter(t => t.status === "ON_HOLD").length;
  const overdue = tasks.filter(isOverdueTask).length;
  const visibleTaskDepartments = departments.filter(d => tasks.some(t => t.department_id === d.id));
  const visibleTaskEmployees = employee.role === "EXECUTIVE"
    ? [{ id: employee.id, full_name: employee.fullName, department_id: employee.departmentId }]
    : managedEmployees.filter(p =>
        (taskDepartmentFilter === "ALL" || p.department_id === taskDepartmentFilter) &&
        tasks.some(t => t.assignee_id === p.id || (t.assignee_ids || "").split(",").includes(p.id))
      );
  const filteredTasks = tasks.filter(t =>
    (taskFilter === "ALL" ||
      (taskFilter === "OPEN" ? !["COMPLETED", "CANCELLED"].includes(t.status) :
      taskFilter === "OVERDUE" ? isOverdueTask(t) : t.status === taskFilter)) &&
    (taskDepartmentFilter === "ALL" || t.department_id === taskDepartmentFilter) &&
    (taskEmployeeFilter === "ALL" || t.assignee_id === taskEmployeeFilter || (t.assignee_ids || "").split(",").includes(taskEmployeeFilter))
  );

  return <div className="app-shell">
    <aside className="app-sidebar">
      <div className="app-brand"><div className="sidebar-logo-panel"><BrandLogo compact /></div><span className="app-brand-caption">OPERATIONS HUB</span></div>
      <button className={"nav-item " + (activeView === "overview" ? "selected" : "")} onClick={() => { setNotice(""); setActiveView("overview"); }}><Activity size={17}/> Overview</button>
      <button className={"nav-item " + (activeView === "tasks" ? "selected" : "")} onClick={() => { setNotice(""); setActiveView("tasks"); }}><ClipboardList size={17}/> Task Register</button>
      <button className={"nav-item " + (activeView === "performance" ? "selected" : "")} onClick={() => { setNotice(""); setActiveView("performance"); }}><BarChart3 size={17}/> Performance</button>
      <button className={"nav-item " + (activeView === "reports" ? "selected" : "")} onClick={() => { setNotice(""); setActiveView("reports"); }}><FileSpreadsheet size={17}/> Reports</button>
      <button className={"nav-item " + (activeView === "extensions" ? "selected" : "")} onClick={() => { setNotice(""); setActiveView("extensions"); }}><CalendarCheck size={17}/> Notifications & Calendar{unreadNotificationCount > 0 && <span className="nav-notification-count" aria-label={`${unreadNotificationCount} unread notifications`}>{unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}</span>}</button>
      {employee.role === "OWNER" && <button className={"nav-item " + (activeView === "backups" ? "selected" : "")} onClick={() => { setNotice(""); setActiveView("backups"); }}><Activity size={17}/> Data backups</button>}
      {(employee.role === "OWNER" || employee.role === "MD") && <>
        <div className="nav-section"><div className="nav-caption">ADMINISTRATION</div></div>
        <button className={"nav-item " + (activeView === "employees" ? "selected" : "")} onClick={() => { setNotice(""); setActiveView("employees"); }}><span className="nav-dot"/> Employees</button>
        <button className={"nav-item " + (activeView === "departments" ? "selected" : "")} onClick={() => { setNotice(""); setActiveView("departments"); }}><span className="nav-dot"/> Departments</button>
      </>}
      <div className="sidebar-bottom"><button className="sidebar-profile-trigger" type="button" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen(v => !v)}><span className="avatar">{employee.fullName.slice(0,1).toUpperCase()}</span><span className="profile-text"><strong>{employee.fullName}</strong><span>{employee.role}</span></span><span className="profile-chevron">⌃</span></button>{profileMenuOpen && <div className="profile-menu sidebar-profile-menu"><span className="profile-menu-heading">ACCOUNT SETTINGS</span><button type="button" onClick={logout}><LogOut size={16}/> Logout</button></div>}</div>
    </aside>
    <main className="app-main">
      <header className="main-header"><div><span className="overline">AL MAASE / WORKSPACE</span><h1>{activeView === "overview" ? "Operations overview" : activeView === "tasks" ? "Task Register" : activeView === "employees" ? "Employee Register" : activeView === "departments" ? "Departments" : activeView === "performance" ? "Performance dashboard" : activeView === "backups" ? "Data backups" : activeView === "extensions" ? "Notifications & Calendar" : "Reports & exports"}</h1><p>{activeView === "overview" ? "Welcome back, " + employee.fullName.split(" ")[0] + "." : activeView === "tasks" ? "Track responsibilities, priorities and delivery." : activeView === "employees" ? "Manage company users, roles and department access." : activeView === "departments" ? "View the company structure and team allocation." : activeView === "performance" ? "Monitor delivery, workload and completion performance." : activeView === "backups" ? "Monitor scheduled Google Sheets backups and retry failed periods." : activeView === "extensions" ? "Task notifications, deadline reminders and monthly calendar." : "Filter, export and print task records."}</p></div><div className="header-account"><div className="role-chip"><ShieldCheck size={15}/> {employee.role}</div><div className="mobile-profile-wrap"><button className="mobile-profile-button" type="button" aria-label="Open profile settings" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen(v => !v)}><span className="avatar">{employee.fullName.slice(0,1).toUpperCase()}</span><span className="mobile-profile-name">{employee.fullName.split(" ")[0]}</span><span className="profile-chevron">⌄</span></button>{profileMenuOpen && <div className="profile-menu mobile-profile-menu"><span className="profile-menu-heading">{employee.fullName}</span><span className="profile-menu-role">{employee.role}</span><button type="button" onClick={logout}><LogOut size={16}/> Logout</button></div>}</div></div></header>
      {activeView === "overview" ? <>
      <section className="welcome-card"><div><span className="overline light">COMPANY WORKSPACE</span><h2>Your work, clearly in view.</h2><p>One place to manage responsibilities, priorities and delivery.</p></div><div className="welcome-art"><Activity size={38}/></div></section>
      <section className="metric-grid">
        <article className="metric-card status-tile" role="button" tabIndex={0} onClick={()=>{setTaskFilter("OPEN");setTaskDepartmentFilter("ALL");setTaskEmployeeFilter("ALL");setActiveView("tasks");}}><span className="metric-icon"><ClipboardList size={18}/></span><span>Open tasks</span><strong>{open}</strong><small>View active tasks</small></article>
        <article className="metric-card status-tile" role="button" tabIndex={0} onClick={()=>{setTaskFilter("COMPLETED");setTaskDepartmentFilter("ALL");setTaskEmployeeFilter("ALL");setActiveView("tasks");}}><span className="metric-icon green"><CheckCircle2 size={18}/></span><span>Completed</span><strong>{completed}</strong><small>View completed tasks</small></article>
        <article className="metric-card status-tile" role="button" tabIndex={0} onClick={()=>{setTaskFilter("IN_PROGRESS");setTaskDepartmentFilter("ALL");setTaskEmployeeFilter("ALL");setActiveView("tasks");}}><span className="metric-icon amber"><Clock3 size={18}/></span><span>In progress</span><strong>{inProgress}</strong><small>View in-progress tasks</small></article>
        <article className="metric-card status-tile" role="button" tabIndex={0} onClick={()=>{setTaskFilter("UNDER_REVIEW");setTaskDepartmentFilter("ALL");setTaskEmployeeFilter("ALL");setActiveView("tasks");}}><span className="metric-icon violet"><ShieldCheck size={18}/></span><span>Awaiting approval</span><strong>{underReview}</strong><small>View tasks under review</small></article>
        <article className="metric-card status-tile" role="button" tabIndex={0} onClick={()=>{setTaskFilter("ON_HOLD");setTaskDepartmentFilter("ALL");setTaskEmployeeFilter("ALL");setActiveView("tasks");}}><span className="metric-icon violet"><Timer size={18}/></span><span>On hold</span><strong>{onHold}</strong><small>View tasks currently on hold</small></article>
        <article className="metric-card status-tile" role="button" tabIndex={0} onClick={()=>{setTaskFilter("OVERDUE");setTaskDepartmentFilter("ALL");setTaskEmployeeFilter("ALL");setActiveView("tasks");}}><span className="metric-icon red"><AlertTriangle size={18}/></span><span>Overdue</span><strong>{overdue}</strong><small>View active tasks past deadline</small></article>
        <article className="metric-card"><span className="metric-icon violet"><ShieldCheck size={18}/></span><span>Your access</span><strong className="access-value">{employee.role}</strong><small>Authenticated account</small></article>
      </section>
      <section className="content-card">
        <div className="content-heading"><div><h3>Recent tasks</h3><p>Live records from the company database.</p></div><span className="live-pill">LIVE DATABASE</span></div>
        {tasks.length ? <div className="task-list">{tasks.slice(0,8).map(task => <div className="task-row clickable-task" key={task.id} role="button" tabIndex={0} onClick={() => openTaskDetails(task)} onKeyDown={e => { if(e.key==="Enter"||e.key===" "){e.preventDefault();openTaskDetails(task);} }}><div className="task-title"><strong>{task.title}</strong><span>{task.id} · {task.category.replaceAll("_"," ")}</span></div><span className={"status-pill " + task.status.toLowerCase()}>{task.status.replaceAll("_"," ")}</span><span className="task-date">{task.due_date || "No due date"}</span></div>)}</div> : <div className="empty-state"><div className="empty-icon"><ClipboardList size={23}/></div><strong>No tasks have been created yet</strong><p>Your company task register is connected and ready for its first task.</p></div>}
      </section>
      <div className="setup-note"><ShieldCheck size={16}/><span>Secure sign-in is active. Company records are stored in the AL MAASE database.</span></div>
      </> : activeView === "extensions" ? <OperationsExtensions employee={employee} onUnreadCountChange={setUnreadNotificationCount}/> : activeView === "backups" ? <section className="content-card admin-page">
         <div className="content-heading"><div><h3>Google Sheets backup</h3><p>Weekly and monthly catch-up backups. Each run appends any records not already present in Google Sheets.</p></div>
         {notice && <div className={notice.toLowerCase().includes("failed") || notice.toLowerCase().includes("could not") || notice.toLowerCase().includes("unable") || notice.toLowerCase().includes("error") ? "admin-notice admin-error" : "admin-notice"} role="status" aria-live="polite">{notice}</div>}<button className="secondary-action" onClick={()=>void loadBackups()}>Refresh status</button></div>
         <div className={backupConfigured?"backup-configured":"backup-unconfigured"}>{backupConfigured?"Google Sheets credentials are configured.":"Google Sheets integration is not configured yet. Add the service-account credentials and spreadsheet ID in Cloudflare before running backups."}</div>
         {!backupConfigured && <p className="form-hint">Setup instructions are in docs/google-sheets-backup-setup.md in the GitHub repository. Create the four required tabs and share the spreadsheet with the service-account email.</p>}
         <div className="report-actions"><button className="secondary-action" disabled={backupBusy||backupRuns.length===0} onClick={requestClearBackupHistory}>Clear backup history</button><button className="primary-action" disabled={backupBusy||!backupConfigured} onClick={()=>void runBackup("WEEKLY")}>{backupBusy?"Running…":"Run / retry weekly backup"}</button><button className="secondary-action" disabled={backupBusy||!backupConfigured} onClick={()=>void runBackup("MONTHLY")}>Run / retry monthly backup</button></div>
         <h3 className="report-section-title"><Database size={17}/> Recent backup history</h3>
         <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Type</th><th>Period</th><th>Status</th><th>Tasks added</th><th>Activity added</th><th>Started</th><th>Details</th></tr></thead><tbody>{backupRuns.map(run=><tr key={run.id}><td>{run.period_type}</td><td>{run.period_key}</td><td><span className={run.status==="SUCCESS"?"employee-active":run.status==="FAILED"?"employee-inactive":"status-pill"}>{run.status}</span></td><td>{run.task_count}</td><td>{run.activity_count}</td><td>{run.started_at}</td><td>{run.error_message||"—"}</td></tr>)}{!backupRuns.length&&<tr><td colSpan={7} className="table-empty">No backup runs recorded yet.</td></tr>}</tbody></table></div>
       </section> : activeView === "performance" ? <section className="content-card admin-page print-report">
         <div className="print-brand"><img src={BRAND_LOGO} alt="Al Maase logo"/></div>
         <div className="content-heading"><div><h3>Performance overview</h3><p>Metrics are calculated from task records visible to your account.</p></div>
         {notice && <div className={notice.toLowerCase().includes("failed") || notice.toLowerCase().includes("could not") || notice.toLowerCase().includes("unable") || notice.toLowerCase().includes("error") ? "admin-notice admin-error" : "admin-notice"} role="status" aria-live="polite">{notice}</div>}<div className="report-actions"><button className="secondary-action" onClick={() => void loadAnalytics()}>Refresh data</button><button className="secondary-action" onClick={() => window.print()}><FileText size={15}/> Print / Save PDF</button></div></div>
         {analytics ? <>
           <div className="metric-grid analytics-metrics">
             <article className="metric-card analytics-metric-card"><span className="metric-icon"><ListTodo size={19}/></span><div className="analytics-metric-copy"><span>Total tasks</span><strong>{analytics.summary.total}</strong><small>In reporting scope</small></div></article>
             <article className="metric-card analytics-metric-card"><span className="metric-icon green"><CheckCircle2 size={19}/></span><div className="analytics-metric-copy"><span>Completed</span><strong>{analytics.summary.completed}</strong><small>Manager-approved tasks</small></div></article>
             <article className="metric-card analytics-metric-card"><span className="metric-icon amber"><AlertTriangle size={19}/></span><div className="analytics-metric-copy"><span>Overdue</span><strong>{analytics.summary.overdue}</strong><small>Open past deadline</small></div></article>
             <article className="metric-card analytics-metric-card"><span className="metric-icon violet"><CalendarCheck size={19}/></span><div className="analytics-metric-copy"><span>On-time rate</span><strong>{analytics.summary.onTimeRate}%</strong><small>Completed tasks with deadlines</small></div></article>
             <article className="metric-card analytics-metric-card"><span className="metric-icon blue"><Activity size={19}/></span><div className="analytics-metric-copy"><span>In progress</span><strong>{analytics.summary.inProgress}</strong><small>Currently active</small></div></article>
             <article className="metric-card analytics-metric-card"><span className="metric-icon violet"><Timer size={19}/></span><div className="analytics-metric-copy"><span>Avg. completion</span><strong>{analytics.summary.averageCompletionDays} <small>days</small></strong><small>Days to approval</small></div></article>
           </div>
           {analytics.departments?.length>0 && <><h3 className="report-section-title">Department performance</h3><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Department</th><th>Tasks</th><th>Completed</th><th>In progress</th><th>Overdue</th><th>On-time</th></tr></thead><tbody>{analytics.departments.map((d:any)=><tr key={d.id}><td>{d.name}</td><td>{d.total}</td><td>{d.completed}</td><td>{d.inProgress}</td><td>{d.overdue}</td><td>{d.onTimeRate}%</td></tr>)}</tbody></table></div></>}
           {analytics.employees?.length>0 && <><h3 className="report-section-title">Employee performance</h3><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Employee</th><th>Tasks</th><th>Completed</th><th>In progress</th><th>Overdue</th><th>On-time</th></tr></thead><tbody>{analytics.employees.map((p:any)=><tr key={p.id}><td>{p.name}</td><td>{p.total}</td><td>{p.completed}</td><td>{p.inProgress}</td><td>{p.overdue}</td><td>{p.onTimeRate}%</td></tr>)}</tbody></table></div></>}
         </> : <div className="empty-state">Loading performance data…</div>}
       </section> : activeView === "reports" ? <section className="content-card admin-page print-report">
         <div className="print-brand"><img src={BRAND_LOGO} alt="Al Maase logo"/></div>
         <div className="content-heading"><div><h3>Task reports</h3><p>Generate task exports for records you are authorised to access.</p></div>
         {notice && <div className={notice.toLowerCase().includes("failed") || notice.toLowerCase().includes("could not") || notice.toLowerCase().includes("unable") || notice.toLowerCase().includes("error") ? "admin-notice admin-error" : "admin-notice"} role="status" aria-live="polite">{notice}</div>}<span className="live-pill">LIVE DATABASE</span></div>
         <div className="form-grid report-filters">
           <label>Created from<input type="date" value={reportFrom} onChange={e=>setReportFrom(e.target.value)}/></label>
           <label>Created to<input type="date" value={reportTo} onChange={e=>setReportTo(e.target.value)}/></label>
           {["OWNER","MD"].includes(employee.role) && <label>Department<select value={reportDepartment} onChange={e=>setReportDepartment(e.target.value)}><option value="">All departments</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>}
           {employee.role!=="EXECUTIVE" && <label>Employee<select value={reportEmployee} onChange={e=>setReportEmployee(e.target.value)}><option value="">All employees</option>{managedEmployees.map(p=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select></label>}
           <label className="report-checkbox"><input type="checkbox" checked={reportOverdue} onChange={e=>setReportOverdue(e.target.checked)}/> Overdue tasks only</label>
           <label>Status<select value={reportStatus} onChange={e=>setReportStatus(e.target.value)}><option value="">All statuses</option>{["ASSIGNED","IN_PROGRESS","ON_HOLD","UNDER_REVIEW","REWORK_REQUIRED","COMPLETED","CANCELLED"].map(v=><option key={v} value={v}>{v.replaceAll("_"," ")}</option>)}</select></label>
         </div>
         <div className="report-actions"><button className="primary-action" onClick={()=>void generateReport()} disabled={reportLoading}>{reportLoading?"Generating…":"Generate report"}</button><button className="secondary-action" onClick={downloadTaskCsv} disabled={!reportRows.length}><Download size={15}/> Download task CSV (Excel)</button><button className="secondary-action" onClick={downloadActivityCsv} disabled={!reportActivityRows.length}><Download size={15}/> Download activity CSV</button><button className="secondary-action" onClick={()=>window.print()} disabled={!reportRows.length}><FileText size={15}/> Print / Save PDF</button></div>
         <div className="report-results"><div className="content-heading"><div><h3>Report results</h3><p>{reportRows.length} tasks · {reportActivityRows.length} activity records</p></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Task</th><th>Department</th><th>Assignees</th><th>Status</th><th>Priority</th><th>Deadline</th><th>Completed</th><th>Progress remarks</th></tr></thead><tbody>{reportRows.map(row=><tr key={row.id}><td>{row.title}</td><td>{row.department_name}</td><td>{row.assignees}</td><td>{row.status.replaceAll("_"," ")}</td><td>{row.priority}</td><td>{row.due_date||"—"}</td><td>{row.completed_at||"—"}</td><td>{reportActivityRows.filter(a=>a.task_id===row.id&&["PROGRESS_REMARK","STATUS_CHANGED","TASK_CANCELLED"].includes(a.event_type)).map(a=>({a,remark:a.event_type==="PROGRESS_REMARK"?(a.new_value||a.reason):(a.reason||"")})).filter(x=>x.remark).map(x=>(x.a.actor_name?x.a.actor_name+": ":"")+String(x.remark)).join(" | ")||"—"}</td></tr>)}{!reportRows.length&&<tr><td colSpan={8} className="table-empty">No report generated yet, or no matching records.</td></tr>}</tbody></table></div></div>
       </section> : activeView === "employees" ? <section className="content-card admin-page">
        <div className="content-heading"><div><h3>Employee register</h3><p>Create and review company user accounts and access roles.</p></div>{employee.role === "OWNER" && <button className="primary-action" onClick={() => setEmployeeFormOpen(v => !v)}>{employeeFormOpen ? "Close form" : "＋ Add employee"}</button>}</div>
        {notice && <div className={notice.toLowerCase().includes("could not") || notice.toLowerCase().includes("failed") || notice.toLowerCase().includes("unable") ? "admin-notice admin-error" : "admin-notice"} role="status" aria-live="polite">{notice}</div>}
        {employeeFormOpen && <form className="employee-form" onSubmit={addEmployee}>
          <div className="form-grid">
            <label>Full name<input required value={newEmployeeName} onChange={e => setNewEmployeeName(e.target.value)} placeholder="Employee full name"/></label>
            <label>Company email<input required type="email" value={newEmployeeEmail} onChange={e => setNewEmployeeEmail(e.target.value)} placeholder="name@almaase.com"/></label>
            <label>Temporary password<input required type="password" minLength={12} value={newEmployeePassword} onChange={e => setNewEmployeePassword(e.target.value)} placeholder="Minimum 12 characters"/></label>
            <label>Role<select value={newEmployeeRole} onChange={e => setNewEmployeeRole(e.target.value)}><option value="MD">MD</option><option value="MANAGER">Department Manager</option><option value="EXECUTIVE">Executive</option></select></label>
            <label>Department<select value={newEmployeeDepartment} onChange={e => setNewEmployeeDepartment(e.target.value)} required={newEmployeeRole !== "MD"}><option value="">Select department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          </div>
          <p className="form-hint">Passwords are securely hashed. Share the temporary password with the employee through a private channel.</p>
          <button className="primary-action" type="submit" disabled={savingEmployee}>{savingEmployee ? "Creating account…" : "Create employee account"}</button>
        </form>}
        {resetCredential && <div className="temporary-password-card" role="status"><strong>Temporary password for {resetCredential.fullName}</strong><p>{resetCredential.email}</p><div className="temporary-password-value"><code>{resetCredential.password}</code><button type="button" onClick={() => { void navigator.clipboard.writeText(resetCredential.password); setNotice("Temporary password copied. Share it through a secure private channel."); }}>Copy password</button></div><small>This password is shown only once. Share it privately; the employee should change it after signing in.</small><button type="button" className="dismiss-password" onClick={() => setResetCredential(null)}>Hide password</button></div>}
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Employee</th><th>Email</th><th>Department</th><th>Role</th><th>Status</th>{employee.role === "OWNER" && <th>Security</th>}{["OWNER","MD"].includes(employee.role) && <th>Actions</th>}</tr></thead><tbody>
          {managedEmployees.map(person => <tr key={person.id}><td>{person.full_name}</td><td>{person.email}</td><td>{person.department_name || "Company-wide"}</td><td>{person.role}</td><td><span className={person.is_active ? "employee-active" : "employee-inactive"}>{person.is_active ? "Active" : "Inactive"}</span></td>{employee.role === "OWNER" && <td><button className="reset-password-button" disabled={!person.is_active || person.id === employee.id || resettingEmployeeId === person.id} onClick={() => void resetEmployeePassword(person)}>{resettingEmployeeId === person.id ? "Resetting…" : person.id === employee.id ? "Current account" : "Reset password"}</button></td>}{["OWNER","MD"].includes(employee.role) && <td><button className="remove-employee-button" disabled={!person.is_active || person.id === employee.id || person.role === "OWNER" || removingEmployeeId === person.id} onClick={() => void requestEmployeeDeactivation(person)}>{removingEmployeeId === person.id ? "Removing…" : !person.is_active ? "Removed" : person.id === employee.id ? "Current account" : person.role === "OWNER" ? "Protected account" : "Remove"}</button></td>}</tr>)}
          {!managedEmployees.length && <tr><td colSpan={(employee.role === "OWNER" ? 6 : 5) + (["OWNER","MD"].includes(employee.role) ? 1 : 0)} className="table-empty">No employee accounts found.</td></tr>}
        </tbody></table></div>
        <p className="form-hint">Owner accounts are not created here. Use this page for MD, department manager and executive accounts.</p>
      </section> : activeView === "departments" ? <section className="content-card admin-page">
        <div className="content-heading"><div><h3>Departments</h3><p>Company departments configured in the database.</p></div><span className="live-pill">LIVE DATABASE</span></div>
        <div className="department-grid">{departments.map((department, index) => <article className="department-card" key={department.id}><span className="department-number">0{index + 1}</span><h4>{department.name}</h4><p>{managedEmployees.filter(person => person.department_id === department.id).length} team members</p></article>)}</div>
        <p className="form-hint">Department names are currently fixed to the approved company structure to keep reporting consistent.</p>
      </section> : <section className="content-card admin-page">
        <div className="content-heading"><div><h3>Task Register</h3><p>Create, assign and monitor company work.</p></div>{["OWNER","MD","MANAGER"].includes(employee.role) && <button className="primary-action" onClick={() => setTaskFormOpen(v => !v)}><Plus size={15}/>{taskFormOpen ? "Close form" : "Create task"}</button>}</div>
        {notice && <div className={notice.toLowerCase().includes("could not") || notice.toLowerCase().includes("failed") || notice.toLowerCase().includes("unable") || notice.toLowerCase().includes("error") ? "admin-notice admin-error" : "admin-notice"} role="status" aria-live="polite">{notice}</div>}
        {taskFormOpen && <form className="employee-form" onSubmit={createTask}>
          <div className="form-grid">
            <label>Task title<input required value={taskTitle} onChange={e => setTaskTitle(e.target.value)} placeholder="Task title"/></label>
            <label>Department<select required value={taskDepartment || (employee.role === "MANAGER" ? employee.departmentId || "" : "")} onChange={e => {setTaskDepartment(e.target.value);setTaskAssignees([]);}}><option value="">Select department</option>{departments.filter(d => employee.role !== "MANAGER" || d.id === employee.departmentId).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
            <label>Category<select value={taskCategory} onChange={e => setTaskCategory(e.target.value)}><option value="CLIENT_SERVICES">Client Services</option><option value="SALES_MARKETING">Sales & Marketing</option><option value="INTERNAL_OPERATIONS">Internal Operations</option><option value="BUSINESS_GROWTH">Business Growth</option></select></label>
            <label>Priority<select value={taskPriority} onChange={e => setTaskPriority(e.target.value)}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>URGENT</option></select></label>
            <label>Deadline<input type="date" value={taskDueDate} onChange={e => setTaskDueDate(e.target.value)}/></label>
          </div>
          <label className="wide-label">Description<textarea rows={3} value={taskDescription} onChange={e => setTaskDescription(e.target.value)}/></label>
          <div className="assignee-picker"><strong>Assign to team members</strong>{managedEmployees.filter(p => p.is_active && p.department_id === (taskDepartment || (employee.role === "MANAGER" ? employee.departmentId : "")) && p.role !== "OWNER").map(person => <label className="assignee-option" key={person.id}><input type="checkbox" checked={taskAssignees.includes(person.id)} onChange={e => setTaskAssignees(current => e.target.checked ? [...current,person.id] : current.filter(id => id !== person.id))}/>{person.full_name} <small>{person.role}</small></label>)}</div>
          <button className="primary-action" type="submit" disabled={savingTask || !taskAssignees.length}>{savingTask ? "Creating…" : "Create and assign"}</button>
        </form>}
        <div className="task-toolbar task-register-filters">
          <label>Filter status<select value={taskFilter} onChange={e => setTaskFilter(e.target.value)}><option value="ALL">All tasks</option><option value="OPEN">Open tasks</option><option value="OVERDUE">Overdue</option>{["ASSIGNED","IN_PROGRESS","ON_HOLD","UNDER_REVIEW","REWORK_REQUIRED","COMPLETED","CANCELLED"].map(v => <option key={v} value={v}>{v.replaceAll("_"," ")}</option>)}</select></label>
          <label>Department<select value={taskDepartmentFilter} onChange={e => { setTaskDepartmentFilter(e.target.value); setTaskEmployeeFilter("ALL"); }}><option value="ALL">All departments</option>{visibleTaskDepartments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <label>Employee<select value={taskEmployeeFilter} onChange={e => setTaskEmployeeFilter(e.target.value)}><option value="ALL">All employees</option>{visibleTaskEmployees.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></label>
        </div>
        {filteredTasks.length ? <div className="task-list">{filteredTasks.map(task => <article className="task-card clickable-task" key={task.id} onClick={() => openTaskDetails(task)}>
          <div className="task-row"><div className="task-title"><strong>{task.title}</strong><span>{task.category.replaceAll("_"," ")} · {task.department_name || ""}</span></div><span className={"status-pill " + task.status.toLowerCase()}>{task.status.replaceAll("_"," ")}</span><span className="task-date">{task.due_date || "No deadline"}</span></div>
          <p className="task-assignees">Assigned: {task.assignee_names || task.assignee_id}</p>
          <div className="task-actions" onClick={e=>e.stopPropagation()}>
            {task.status !== "COMPLETED" && task.status !== "CANCELLED" && task.status !== "UNDER_REVIEW" && <label className="task-status-control">Update status<select aria-label={"Update status for "+task.title} value={task.status} onChange={e=>{const nextStatus=e.target.value;if(nextStatus===task.status)return;openTextDialog("Update task status","Selected status: "+nextStatus.replaceAll("_"," ")+". Add a progress remark explaining this update.",async(remark,cancelReason)=>{await updateTask(task.id,"STATUS",{status:nextStatus,comment:remark,reason:cancelReason||""});},{kind:"status",status:nextStatus});}}><option value="ASSIGNED">Assigned</option><option value="IN_PROGRESS">In progress</option><option value="ON_HOLD">On hold</option><option value="CANCELLED">Cancelled</option></select></label>}
            {["IN_PROGRESS","REWORK_REQUIRED","ON_HOLD"].includes(task.status) && <button onClick={() => openTextDialog("Submit task for review","Add a progress remark describing the work completed before submitting it for review.",async remark=>{await updateTask(task.id,"SUBMIT_REVIEW",{comment:remark});},{kind:"status",status:"UNDER_REVIEW"})}>Submit for review</button>}
            {task.status === "UNDER_REVIEW" && (["OWNER","MD"].includes(employee.role) || (employee.role === "MANAGER" && task.created_by === employee.id)) && <><button onClick={() => openTextDialog("Approve task","Add a final progress remark before approving this task as completed.",async remark=>{await updateTask(task.id,"APPROVE",{comment:remark});},{kind:"status",status:"COMPLETED"})}>Approve</button><button onClick={() => openTextDialog("Request rework","Describe the corrections required. This remark will be saved in the activity history.",async reason=>{await updateTask(task.id,"REWORK",{reason});})}>Request rework</button></>}
            {task.status !== "COMPLETED" && task.status !== "CANCELLED" && <button onClick={() => addTaskRemark(task.id)}>Add progress remark</button>}
            {["OWNER","MD","MANAGER"].includes(employee.role) && task.status !== "COMPLETED" && task.status !== "CANCELLED" && <button onClick={() => openTextDialog("Change task deadline","Select the new deadline and provide a reason for the change.",async(dueDate,reason)=>{if(!reason)throw new Error("A reason is required.");await updateTask(task.id,"CHANGE_DEADLINE",{dueDate,reason});},{kind:"deadline",value:task.due_date || ""})}>Change deadline</button>}
            <button onClick={() => void showTaskActivity(task)}>View activity</button>
          </div>
        </article>)}</div> : <div className="empty-state"><div className="empty-icon"><ClipboardList size={23}/></div><strong>No tasks found</strong><p>Create a task or change the status filter.</p></div>}
      </section>}
    
      {appDialog && createPortal(<div role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!dialogBusy)setAppDialog(null);}} style={{position:"fixed",inset:0,zIndex:2147483000,display:"flex",alignItems:"center",justifyContent:"center",padding:18,background:"rgba(10,31,24,.62)",backdropFilter:"blur(5px)"}}>
        <section role="dialog" aria-modal="true" aria-labelledby="app-dialog-title" className="app-dialog-portal-panel" style={{width:"80vw",maxWidth:1200,maxHeight:"min(84vh,780px)",overflow:"auto",background:"#fff",border:"1px solid #dce9e0",borderRadius:18,boxShadow:"0 24px 70px rgba(8,35,24,.3)",padding:24,color:"#183f31"}}>
          <header style={{display:"flex",justifyContent:"space-between",gap:18,alignItems:"flex-start",marginBottom:20}}>
            <div><span style={{fontSize:10,letterSpacing:2,fontWeight:800,color:"#7b9988"}}>AL MAASE / OPERATIONS HUB</span><h2 id="app-dialog-title" style={{fontSize:22,margin:"7px 0 5px",color:"#173f31"}}>{appDialog.title}</h2><p style={{fontSize:13,lineHeight:1.6,color:"#6b8175",margin:0}}>{appDialog.description}</p></div>
            <button onClick={()=>setAppDialog(null)} aria-label="Close dialog" style={{border:0,background:"#f0f6f1",color:"#315d47",borderRadius:10,width:36,height:36,fontSize:23,cursor:"pointer",flexShrink:0}}>×</button>
          </header>
          {appDialog.kind==="task" && <div className="task-detail-dialog">
            <div className="task-detail-grid">
              <div><small>Task ID</small><strong>{appDialog.task.id}</strong></div><div><small>Status</small><strong>{appDialog.task.status.replaceAll("_"," ")}</strong></div>
              <div><small>Priority</small><strong>{appDialog.task.priority}</strong></div><div><small>Department</small><strong>{appDialog.task.department_name||"—"}</strong></div>
              <div><small>Assignees</small><strong>{appDialog.task.assignee_names||appDialog.task.assignee_id||"—"}</strong></div><div><small>Deadline</small><strong>{appDialog.task.due_date||"Not set"}</strong></div>
            </div>
            <p>{appDialog.task.description||"No description provided."}</p>
            <div className="task-actions">
              {appDialog.task.status!=="COMPLETED"&&appDialog.task.status!=="CANCELLED"&&appDialog.task.status!=="UNDER_REVIEW"&&<label className="task-status-control">Update status<select value={appDialog.task.status} onChange={e=>{const status=e.target.value;openTextDialog("Update task status","Add a progress remark for this status change.",async(comment,reason)=>{await updateTask(appDialog.task.id,"STATUS",{status,comment,reason:reason||""});setAppDialog(null);},{kind:"status",status});}}>{["ASSIGNED","IN_PROGRESS","ON_HOLD","CANCELLED"].map(v=><option key={v} value={v}>{v.replaceAll("_"," ")}</option>)}</select></label>}
              {["IN_PROGRESS","REWORK_REQUIRED","ON_HOLD"].includes(appDialog.task.status)&&<button onClick={()=>openTextDialog("Submit task for review","Add a progress remark before submitting.",async comment=>{await updateTask(appDialog.task.id,"SUBMIT_REVIEW",{comment});setAppDialog(null);},{kind:"status",status:"UNDER_REVIEW"})}>Submit for review</button>}
              {appDialog.task.status==="UNDER_REVIEW"&&["OWNER","MD","MANAGER"].includes(employee.role)&&<><button onClick={()=>openTextDialog("Approve task","Add a final progress remark.",async comment=>{await updateTask(appDialog.task.id,"APPROVE",{comment});setAppDialog(null);},{kind:"status",status:"COMPLETED"})}>Approve</button><button onClick={()=>openTextDialog("Request rework","Describe the corrections required.",async reason=>{await updateTask(appDialog.task.id,"REWORK",{reason});setAppDialog(null);})}>Request rework</button></>}
              {appDialog.task.status!=="COMPLETED"&&appDialog.task.status!=="CANCELLED"&&<button onClick={()=>openTextDialog("Add progress remark","Enter progress made.",async comment=>{await updateTask(appDialog.task.id,"COMMENT",{comment});setAppDialog(null);})}>Add progress remark</button>}
              {["OWNER","MD","MANAGER"].includes(employee.role)&&appDialog.task.status!=="COMPLETED"&&appDialog.task.status!=="CANCELLED"&&<button onClick={()=>openTextDialog("Change deadline","Select a new deadline and provide a reason.",async(dueDate,reason)=>{await updateTask(appDialog.task.id,"CHANGE_DEADLINE",{dueDate,reason:reason||""});setAppDialog(null);},{kind:"deadline",value:appDialog.task.due_date||""})}>Change deadline</button>}
              <button onClick={()=>void showTaskActivity(appDialog.task)}>View activity</button>
              {(employee.role==="OWNER"||(employee.role==="MANAGER"&&appDialog.task.created_by===employee.id))&&<button className="danger-action" onClick={()=>setAppDialog({kind:"confirm",title:"Remove task from register?",description:"This will archive the task from the active register. Its task details and activity history will be retained.",onSubmit:async()=>{const response=await fetch("/api/tasks/"+appDialog.task.id+"/action",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({action:"ARCHIVE"})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Task could not be archived.");setAppDialog(null);setNotice("Task removed from the active register.");await loadTasks();}})}>Remove from register</button>}
            </div>
          </div>}
          {appDialog.kind==="activity" && <div style={{overflowX:"auto",border:"1px solid #e1ebe4",borderRadius:12}}><table style={{width:"100%",minWidth:580,borderCollapse:"collapse",fontSize:12,textAlign:"left"}}><thead><tr>{["Activity","Updated by","Details","Progress remark","Date"].map(h=><th key={h} style={{background:"#f1f7f2",color:"#557262",fontSize:10,letterSpacing:.5,textTransform:"uppercase",padding:12,borderBottom:"1px solid #e8eee9"}}>{h}</th>)}</tr></thead><tbody>{appDialog.rows.length?(()=>{const rows=appDialog.rows as any[];const transitions=rows.filter(r=>["STATUS_CHANGED","TASK_CANCELLED","SUBMITTED_FOR_REVIEW","TASK_APPROVED","REWORK_REQUESTED"].includes(r.event_type));const visible=rows.filter(r=>{if(r.event_type!=="PROGRESS_REMARK")return true;const remark=String(r.new_value||r.reason||"").trim();return !transitions.some(t=>t.actor_name===r.actor_name&&String(t.reason||"").trim()===remark&&Math.abs(new Date(t.created_at).getTime()-new Date(r.created_at).getTime())<5000);});return visible.map((row:any,index:number)=>{const isStatus=["STATUS_CHANGED","TASK_CANCELLED","SUBMITTED_FOR_REVIEW","TASK_APPROVED","REWORK_REQUESTED"].includes(row.event_type);const details=isStatus?(row.new_value||row.current_status||"—"):(row.event_type==="PROGRESS_REMARK"?(row.old_value||row.current_status||"—"):(row.current_status||"—"));let remark="—";if(row.event_type==="PROGRESS_REMARK")remark=row.new_value||row.reason||"—";else if(isStatus&&row.reason){const raw=String(row.reason);remark=raw.includes("Progress remark: ")?raw.split("Progress remark: ").slice(1).join("Progress remark: "):raw;}return <tr key={row.id||index}>{[String(row.event_type||"").replaceAll("_"," "),row.actor_name||"—",String(details).replaceAll("_"," "),remark,row.created_at?new Date(row.created_at).toLocaleString():"—"].map((value:any,i)=><td key={i} style={{padding:12,borderBottom:"1px solid #e8eee9",verticalAlign:"top",color:"#355b49",lineHeight:1.45}}>{value}</td>)}</tr>;});})():<tr><td colSpan={5} style={{padding:22,textAlign:"center",color:"#71877a"}}>No activity has been recorded yet.</td></tr>}</tbody></table></div>}
          {appDialog.kind==="loading" && <div style={{padding:22,textAlign:"center",color:"#71877a"}}>Loading activity…</div>}
          {appDialog.kind==="message" && <p style={{fontSize:13,lineHeight:1.6,color:"#6b8175"}}>{appDialog.description}</p>}
          {appDialog.error && <div role="alert" style={{marginTop:14,padding:12,border:"1px solid #f2c7c1",borderRadius:10,background:"#fff2f0",color:"#b9382c",fontSize:13,lineHeight:1.5}}>{appDialog.error}</div>}
          {(appDialog.kind==="text"||appDialog.kind==="status") && <div style={{display:"grid",gap:10,margin:"12px 0"}}><label style={{display:"flex",flexDirection:"column",gap:8,color:"#385c4c",fontSize:12,fontWeight:700}}><span>{appDialog.kind==="status"?"Progress remark (required)":"Details"}</span><textarea autoFocus rows={4} value={dialogValue} onChange={e=>setDialogValue(e.target.value)} placeholder={appDialog.kind==="status"?"Explain the progress or reason for this status change…":"Type here…"} style={{width:"100%",boxSizing:"border-box",border:"1px solid #d5e3d9",borderRadius:10,padding:12,background:"#fcfefc",color:"#183f31",font:"inherit",resize:"vertical",minHeight:90}}/></label>{appDialog.kind==="status"&&appDialog.status==="CANCELLED"&&<label style={{display:"flex",flexDirection:"column",gap:8,color:"#385c4c",fontSize:12,fontWeight:700}}><span>Cancellation reason (required)</span><textarea rows={2} value={dialogReason} onChange={e=>setDialogReason(e.target.value)} placeholder="Why is this task being cancelled?" style={{width:"100%",boxSizing:"border-box",border:"1px solid #d5e3d9",borderRadius:10,padding:12,background:"#fcfefc",color:"#183f31",font:"inherit",resize:"vertical"}}/></label>}</div>}
          {appDialog.kind==="deadline" && <div style={{display:"grid",gap:10}}><label style={{display:"flex",flexDirection:"column",gap:8,color:"#385c4c",fontSize:12,fontWeight:700}}>New deadline<input type="date" value={dialogValue} onChange={e=>setDialogValue(e.target.value)} style={{padding:12,border:"1px solid #d5e3d9",borderRadius:10,color:"#183f31"}}/></label><label style={{display:"flex",flexDirection:"column",gap:8,color:"#385c4c",fontSize:12,fontWeight:700}}>Reason for change<textarea rows={3} value={dialogReason} onChange={e=>setDialogReason(e.target.value)} placeholder="Explain why the deadline is changing…" style={{padding:12,border:"1px solid #d5e3d9",borderRadius:10,color:"#183f31"}}/></label></div>}

          {["text","status","deadline","confirm"].includes(appDialog.kind) && <footer style={{display:"flex",justifyContent:"flex-end",gap:10,marginTop:22}}><button onClick={()=>setAppDialog(null)} disabled={dialogBusy} style={{border:"1px solid #d5e3d9",borderRadius:9,background:"#fff",color:"#315d47",padding:"11px 16px",fontWeight:700}}>Cancel</button><button onClick={()=>void submitAppDialog()} disabled={dialogBusy||(appDialog.kind!=="confirm"&&(!dialogValue.trim()||((appDialog.kind==="deadline"||appDialog.kind==="status"&&appDialog.status==="CANCELLED")&&!dialogReason.trim())))} style={{border:0,borderRadius:9,background:"#0f5a49",color:"#fff",padding:"11px 16px",fontWeight:700}}>{dialogBusy?"Please wait…":appDialog.kind==="confirm"?"Confirm":"Save"}</button></footer>}
          {["activity","message"].includes(appDialog.kind) && <footer style={{display:"flex",justifyContent:"flex-end",marginTop:22}}><button onClick={()=>setAppDialog(null)} style={{border:0,borderRadius:9,background:"#0f5a49",color:"#fff",padding:"11px 18px",fontWeight:700}}>Close</button></footer>}
        </section>
      </div>,document.body)}
</main>
  </div>;
}
