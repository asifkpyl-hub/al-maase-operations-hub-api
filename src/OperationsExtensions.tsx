import { useEffect, useMemo, useState } from "react";
import { Bell, CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

type Props = { employee: { id:string; fullName:string; role:string; departmentId:string|null }; onUnreadCountChange?: (count:number)=>void };
type Row = Record<string, any>;
async function api(path:string,method="GET",body?:any){
  const response=await fetch(path,{method,credentials:"same-origin",cache:method==="GET"?"no-store":"default",headers:body?{"content-type":"application/json"}:{"cache-control":"no-cache"},body:body?JSON.stringify(body):undefined});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||"The request could not be completed.");
  return data;
}
const card:React.CSSProperties={border:"1px solid #e1ebe4",borderRadius:12,padding:16,background:"#fff",marginTop:14};
const field:React.CSSProperties={border:"1px solid #d9e6dd",borderRadius:8,padding:"9px 11px",background:"#fff",color:"#204b38",font:"inherit",minWidth:0};

export default function OperationsExtensions({employee,onUnreadCountChange}:Props){
  const [tab,setTab]=useState<"notifications"|"calendar">("notifications");
  const [notifications,setNotifications]=useState<Row[]>([]);
  const [tasks,setTasks]=useState<Row[]>([]);
  const [month,setMonth]=useState(new Date().toISOString().slice(0,7));
  const [status,setStatus]=useState("ALL");
  const [priority,setPriority]=useState("ALL");
  const [department,setDepartment]=useState("ALL");
  const [assignee,setAssignee]=useState("ALL");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);

  async function load(silent=false){
    if(!silent)setBusy(true);
    if(!silent)setNotice("");
    try{
      if(tab==="notifications"){
        const result=await api("/api/extensions/notifications");
        setNotifications(result.data||[]);
        onUnreadCountChange?.((result.data||[]).filter((item:Row)=>!item.read_at).length);
      }else{
        const result=await api("/api/extensions/calendar?month="+encodeURIComponent(month));
        setTasks(result.data||[]);
      }
    }catch(error){if(!silent)setNotice(error instanceof Error?error.message:"Unable to load data.");}
    finally{if(!silent)setBusy(false);}
  }
  useEffect(()=>{void load();},[tab,month]);
  useEffect(()=>{
    let refreshing=false;
    const refresh=async()=>{if(refreshing||document.visibilityState==="hidden")return;refreshing=true;try{await load(true);}finally{refreshing=false;}};
    const onVisible=()=>{if(document.visibilityState==="visible")void refresh();};
    window.addEventListener("al-maase-refresh",refresh);
    window.addEventListener("al-maase-task-changed",refresh);
    window.addEventListener("focus",refresh);
    document.addEventListener("visibilitychange",onVisible);
    const timer=window.setInterval(()=>void refresh(),5000);
    return()=>{window.removeEventListener("al-maase-refresh",refresh);window.removeEventListener("al-maase-task-changed",refresh);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",onVisible);window.clearInterval(timer);};
  },[tab,month]);
  async function markRead(id:string){
    try{
      await api("/api/extensions/notifications/read","POST",{id});
      const result=await api("/api/extensions/notifications/count");
      onUnreadCountChange?.(Math.max(0,Number(result.unreadCount)||0));
      await load();
    }
    catch(error){setNotice(error instanceof Error?error.message:"Unable to update notification.");}
  }
  const filtered=useMemo(()=>tasks.filter(task=>
    (status==="ALL"||task.status===status)&&
    (priority==="ALL"||task.priority===priority)&&
    (department==="ALL"||task.department_name===department)&&
    (assignee==="ALL"||String(task.assignee_names||"").split(",").map((name:string)=>name.trim()).includes(assignee))
  ),[tasks,status,priority,department,assignee]);
  const departments=useMemo(()=>Array.from(new Set(tasks.map(t=>String(t.department_name||"")).filter(Boolean))).sort(),[tasks]);
  const assignees=useMemo(()=>Array.from(new Set(tasks.flatMap(t=>String(t.assignee_names||"").split(",").map((name:string)=>name.trim()).filter(Boolean)))).sort(),[tasks]);
  const cells=useMemo(()=>{
    const [year,monthNumber]=month.split("-").map(Number);
    const first=new Date(year,monthNumber-1,1);
    const days=new Date(year,monthNumber,0).getDate();
    const offset=(first.getDay()+6)%7;
    return [...Array(offset).fill(null),...Array.from({length:days},(_,i)=>i+1)];
  },[month]);
  const tasksByDate=useMemo(()=>{
    const map:Record<string,Row[]>={};
    for(const task of filtered){if(task.due_date)(map[task.due_date] ||= []).push(task);}
    return map;
  },[filtered]);
  const unread=notifications.filter(n=>!n.read_at).length;
  function moveMonth(delta:number){
    const [year,monthNumber]=month.split("-").map(Number);
    const date=new Date(year,monthNumber-1+delta,1);
    setMonth(date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0"));
  }
  return <section className="content-card admin-page">
    <div className="content-heading">
      <div><h3>Notifications &amp; Calendar</h3><p>Stay informed about task assignments, deadlines, approvals and scheduled work.</p></div>
      <button className="secondary-action" onClick={()=>void load()} disabled={busy}><RefreshCw size={15}/> Refresh</button>
    </div>
    <div className="extension-tabs">
      <button className={tab==="notifications"?"extension-tab active":"extension-tab"} onClick={()=>setTab("notifications")}><Bell size={16}/> Notifications {unread>0&&<span className="status-pill assigned">{unread}</span>}</button>
      <button className={tab==="calendar"?"extension-tab active":"extension-tab"} onClick={()=>setTab("calendar")}><CalendarDays size={16}/> Calendar</button>
    </div>
    {notice&&<div className="admin-notice admin-error" role="status">{notice}</div>}
    {busy&&<p className="form-hint">Loading…</p>}
    {tab==="notifications"&&<div style={card}>
      {notifications.length?notifications.map(item=><article className="extension-row" key={item.id}>
        <div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString()}</small></div>
        <div className="extension-row-actions">{!item.read_at&&<span className="status-pill assigned">NEW</span>}{!item.read_at&&<button className="secondary-action" onClick={()=>void markRead(item.id)}>Mark read</button>}</div>
      </article>):<div className="empty-state"><Bell size={24}/><strong>No notifications</strong><p>Task assignments, upcoming deadlines and overdue alerts will appear here.</p></div>}
    </div>}
    {tab==="calendar"&&<div style={card}>
      <div className="calendar-toolbar">
        <button className="secondary-action" onClick={()=>moveMonth(-1)} aria-label="Previous month"><ChevronLeft size={16}/> Previous</button>
        <strong>{new Date(month+"-01T12:00:00").toLocaleDateString(undefined,{month:"long",year:"numeric"})}</strong>
        <button className="secondary-action" onClick={()=>moveMonth(1)} aria-label="Next month">Next <ChevronRight size={16}/></button>
      </div>
      <div className="calendar-filters" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:9,margin:"12px 0 16px"}}>
        <select style={field} value={status} onChange={e=>setStatus(e.target.value)}><option value="ALL">All statuses</option>{["NEW","ASSIGNED","IN_PROGRESS","ON_HOLD","UNDER_REVIEW","REWORK_REQUIRED","COMPLETED","CANCELLED"].map(v=><option key={v} value={v}>{v.replaceAll("_"," ")}</option>)}</select>
        <select style={field} value={priority} onChange={e=>setPriority(e.target.value)}><option value="ALL">All priorities</option>{["LOW","MEDIUM","HIGH","URGENT"].map(v=><option key={v}>{v}</option>)}</select>
        <select style={field} value={department} onChange={e=>setDepartment(e.target.value)}><option value="ALL">All departments</option>{departments.map(v=><option key={v}>{v}</option>)}</select>
        <select style={field} value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="ALL">All assignees</option>{assignees.map(name=><option key={name} value={name}>{name}</option>)}</select>
      </div>
      <div className="calendar-grid" style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:5}}>
        {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(day=><div key={day} style={{padding:"8px 3px",textAlign:"center",fontSize:11,fontWeight:800,color:"#61796b"}}>{day}</div>)}
        {cells.map((day,index)=><div key={index} style={{minHeight:105,border:"1px solid #e2ebe4",borderRadius:8,padding:6,background:day?"#fff":"#f8faf8",minWidth:0}}>
          {day&&<><div style={{fontSize:11,fontWeight:800,color:"#355b49",marginBottom:5}}>{day}</div>
            {(tasksByDate[month+"-"+String(day).padStart(2,"0")]||[]).slice(0,3).map(task=><div key={task.id} title={task.title+" · "+task.status+" · "+task.priority} style={{fontSize:10,lineHeight:1.3,padding:"4px 5px",borderRadius:5,marginBottom:4,background:task.status==="COMPLETED"?"#e8f4eb":task.status==="CANCELLED"?"#f1f1f1":task.priority==="URGENT"?"#fff0ed":"#edf4f0",color:"#254b39",overflowWrap:"anywhere"}}><strong>{task.title}</strong><div>{task.status.replaceAll("_"," ")} · {task.priority}</div></div>)}
            {(tasksByDate[month+"-"+String(day).padStart(2,"0")]||[]).length>3&&<small style={{color:"#718378"}}>+{(tasksByDate[month+"-"+String(day).padStart(2,"0")]||[]).length-3} more</small>}
          </>}
        </div>)}
      </div>
      {!filtered.length&&<p className="muted" style={{textAlign:"center",padding:16}}>No tasks match this month and filter selection.</p>}
      <p className="form-hint">Calendar visibility follows your existing role permissions. Only tasks with a due date appear.</p>
    </div>}
  </section>;
}
