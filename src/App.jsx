import { useState, useEffect, useRef } from "react";
import React from 'react';


const STORAGE_KEY_TASKS = "planner_tasks";
const STORAGE_KEY_RESOURCES = "planner_resources";


function loadData(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch { return fallback; }
}
function saveData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}

const PRIORITIES = { high: "#FF4D6D", medium: "#FFAA00", low: "#00C9A7" };
const PRIORITY_BG = { high: "#FF4D6D18", medium: "#FFAA0018", low: "#00C9A718" };
const TASK_TYPES = ["Task", "Test", "Interview", "Meeting", "Deadline", "Event", "Study", "Other"];
const TYPE_ICONS = { Task:"✦", Test:"📝", Interview:"💼", Meeting:"🤝", Deadline:"⚑", Event:"★", Study:"📖", Other:"◎" };
const TYPE_COLORS = { Task:"#4A90D9", Test:"#FF6B9D", Interview:"#A78BFA", Meeting:"#34D399", Deadline:"#FF4D6D", Event:"#FFAA00", Study:"#00C9A7", Other:"#7A8CA8" };
const CATEGORIES = ["Work","Personal","Study","Health","Creative","Other"];
const RES_CATS = ["AI Tool","Website","Design","Dev","Learning","Productivity","Other"];

function todayStr() { return new Date().toISOString().slice(0,10); }
function tomorrowStr() { const d=new Date(); d.setDate(d.getDate()+1); return d.toISOString().slice(0,10); }
function daysFromNow(dateStr) {
  const d = new Date(dateStr+"T00:00:00"), t = new Date(); t.setHours(0,0,0,0);
  return Math.round((d-t)/86400000);
}
function fmtDate(d) {
  if (!d) return "";
  return new Date(d+"T00:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"});
}
function fmtTime(t) {
  if (!t) return "";
  const [h,m]=t.split(":").map(Number);
  return `${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`;
}
function isOverdue(task) {
  if (task.done) return false;
  const today=todayStr();
  if (task.date<today) return true;
  if (task.date===today&&task.time) {
    const now=new Date(), [h,m]=task.time.split(":").map(Number);
    return now.getHours()>h||(now.getHours()===h&&now.getMinutes()>m);
  }
  return false;
}
function minutesUntil(task) {
  if (!task.date||!task.time) return null;
  return Math.round((new Date(`${task.date}T${task.time}`)-new Date())/60000);
}

const today = todayStr();
const tomorrow = tomorrowStr();

const SAMPLE_TASKS = [
  { id:1, title:"Review content calendar", date:today, time:"10:00", priority:"high", type:"Task", category:"Work", done:false, notes:"Check last week's performance" },
  { id:2, title:"Team standup", date:today, time:"09:00", priority:"high", type:"Meeting", category:"Work", done:true, notes:"" },
  { id:3, title:"JavaScript Interview", date:tomorrow, time:"11:00", priority:"high", type:"Interview", category:"Work", done:false, notes:"Revise DSA, system design basics" },
  { id:4, title:"React Unit Test", date:tomorrow, time:"14:00", priority:"high", type:"Test", category:"Study", done:false, notes:"Components, hooks, lifecycle" },
  { id:5, title:"Design new banner", date:today, time:"15:00", priority:"medium", type:"Task", category:"Creative", done:false, notes:"" },
  { id:6, title:"SQL Database Exam", date:(()=>{const d=new Date();d.setDate(d.getDate()+2);return d.toISOString().slice(0,10)})(), time:"10:00", priority:"high", type:"Test", category:"Study", done:false, notes:"Joins, indexes, transactions" },
];
const SAMPLE_RES = [
  { id:1, name:"Claude AI", url:"https://claude.ai", category:"AI Tool", usage:"Writing, coding, brainstorming, analysis", tags:["ai","writing"], fav:true },
  { id:2, name:"Figma", url:"https://figma.com", category:"Design", usage:"UI/UX design, wireframing, prototyping", tags:["design","ui"], fav:true },
  { id:3, name:"Notion", url:"https://notion.so", category:"Productivity", usage:"Notes, docs, project management", tags:["notes","pm"], fav:false },
  { id:4, name:"Midjourney", url:"https://midjourney.com", category:"AI Tool", usage:"AI image generation for visuals", tags:["ai","image"], fav:false },
];

export default function PlannerApp() {
  const [tab, setTab] = useState("dashboard");
  const [tasks, setTasks] = useState([]);
  const [resources, setResources] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [reminders, setReminders] = useState([]);
  const [clock, setClock] = useState(new Date());
  const reminderTimer = useRef(null);

  useEffect(() => {
    const t = loadData(STORAGE_KEY_TASKS, SAMPLE_TASKS);
    const r = loadData(STORAGE_KEY_RESOURCES, SAMPLE_RES);
    setTasks(t);
    setResources(r);
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) saveData(STORAGE_KEY_TASKS, tasks); }, [tasks, loaded]);
  useEffect(() => { if (loaded) saveData(STORAGE_KEY_RESOURCES, resources); }, [resources, loaded]);
  useEffect(() => { const t=setInterval(()=>setClock(new Date()),1000); return ()=>clearInterval(t); }, []);
  useEffect(() => {
    reminderTimer.current = setInterval(() => {
      tasks.forEach(task => {
        if (task.done||!task.date||!task.time) return;
        const mins = minutesUntil(task);
        if (mins!==null&&mins>=0&&mins<=15) {
          const key=`reminded_${task.id}`;
          if (!sessionStorage.getItem(key)) {
            sessionStorage.setItem(key,"1");
            const rid=Date.now();
            setReminders(r=>[...r,{id:rid,task}]);
            setTimeout(()=>setReminders(r=>r.filter(x=>x.id!==rid)),8000);
          }
        }
      });
    },30000);
    return ()=>clearInterval(reminderTimer.current);
  },[tasks]);

  if (!loaded) return (
    <div style={{minHeight:"100vh",background:"#060810",display:"flex",alignItems:"center",justifyContent:"center",color:"#4A90D9",fontFamily:"monospace",fontSize:14,letterSpacing:4}}>
      LOADING...
    </div>
  );

  const todayTasks = tasks.filter(t=>t.date===today);
  const tomorrowTasks = tasks.filter(t=>t.date===tomorrow);
  const upcomingAlerts = tasks.filter(t=>!t.done&&daysFromNow(t.date)>=0&&daysFromNow(t.date)<=7&&(t.type==="Test"||t.type==="Interview"||t.type==="Deadline"||t.type==="Exam"));

  return (
    <div style={{minHeight:"100vh",background:"#060810",color:"#E8ECF4",fontFamily:"'Palatino Linotype',Palatino,serif"}}>
      <style>{`
        *{box-sizing:border-box;}
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-track{background:#0A0D18;}
        ::-webkit-scrollbar-thumb{background:#1E2A44;border-radius:2px;}
        input,textarea,select{outline:none!important;}
        @keyframes slideIn{from{transform:translateX(120%);opacity:0;}to{transform:translateX(0);opacity:1;}}
        @keyframes fadeUp{from{transform:translateY(14px);opacity:0;}to{transform:translateY(0);opacity:1;}}
        @keyframes pulse{0%,100%{opacity:1;}50%{opacity:0.4;}}
        @keyframes glow{0%,100%{box-shadow:0 0 8px rgba(255,77,109,0.3);}50%{box-shadow:0 0 20px rgba(255,77,109,0.7);}}
        @keyframes shimmer{0%{background-position:-200% 0;}100%{background-position:200% 0;}}
        @keyframes tickIn{from{transform:scale(0.8);opacity:0;}to{transform:scale(1);opacity:1;}}
      `}</style>

      {/* Floating Reminders */}
      <div style={{position:"fixed",top:20,right:20,zIndex:1000,display:"flex",flexDirection:"column",gap:10}}>
        {reminders.map(rem=>(
          <div key={rem.id} onClick={()=>setReminders(r=>r.filter(x=>x.id!==rem.id))} style={{
            background:"#0D1525",border:"1px solid #FF4D6D",borderRadius:12,padding:"14px 18px",
            maxWidth:290,animation:"slideIn 0.35s ease",cursor:"pointer",
            boxShadow:"0 8px 32px rgba(255,77,109,0.35)",
          }}>
            <div style={{fontSize:10,color:"#FF4D6D",letterSpacing:2,fontFamily:"monospace",marginBottom:4}}>⏰ REMINDER · {TYPE_ICONS[rem.task.type]} {rem.task.type.toUpperCase()}</div>
            <div style={{fontSize:14,color:"#E8ECF4",fontWeight:500}}>{rem.task.title}</div>
            <div style={{fontSize:11,color:"#7A8CA8",marginTop:3}}>Starting at {fmtTime(rem.task.time)}</div>
          </div>
        ))}
      </div>

      {/* Header */}
      <div style={{background:"#0A0D18",borderBottom:"1px solid #141C30",padding:"18px 28px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50}}>
        <div style={{display:"flex",alignItems:"center",gap:20}}>
          <div>
            <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:4,fontFamily:"monospace",textTransform:"uppercase",marginBottom:2}}>
              {new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}
            </div>
            <div style={{fontSize:22,letterSpacing:-0.5,color:"#E8ECF4"}}>WorkSpace Planner</div>
          </div>
          {/* Live Clock */}
          <div style={{background:"#111827",border:"1px solid #1E2A44",borderRadius:10,padding:"8px 16px",fontFamily:"monospace",fontSize:20,color:"#4A90D9",letterSpacing:3}}>
            {clock.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true})}
          </div>
        </div>
        <div style={{display:"flex",gap:8}}>
          {[
            {id:"dashboard",icon:"⊙",label:"Dashboard"},
            {id:"schedule",icon:"◷",label:"Schedule"},
            {id:"resources",icon:"⊞",label:"Resources"},
          ].map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{
              background:tab===t.id?"#162040":"transparent",
              border:`1px solid ${tab===t.id?"#4A90D9":"#141C30"}`,
              color:tab===t.id?"#4A90D9":"#3D5278",
              borderRadius:9,padding:"9px 18px",cursor:"pointer",
              fontSize:13,fontFamily:"monospace",letterSpacing:1,transition:"all 0.2s",
            }}>{t.icon} {t.label}</button>
          ))}
        </div>
      </div>

      <div style={{padding:"28px 28px",maxWidth:1140,margin:"0 auto"}}>
        {tab==="dashboard" && <DashboardTab tasks={tasks} setTasks={setTasks} todayTasks={todayTasks} tomorrowTasks={tomorrowTasks} upcomingAlerts={upcomingAlerts} />}
        {tab==="schedule" && <ScheduleTab tasks={tasks} setTasks={setTasks} />}
        {tab==="resources" && <ResourcesTab resources={resources} setResources={setResources} />}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════
// DASHBOARD TAB — the "at a glance" view
// ══════════════════════════════════════════════════════
function DashboardTab({ tasks, setTasks, todayTasks, tomorrowTasks, upcomingAlerts }) {
  const todayDone = todayTasks.filter(t=>t.done).length;
  const pct = todayTasks.length ? Math.round(todayDone/todayTasks.length*100) : 0;
  const overdueCount = tasks.filter(t=>isOverdue(t)).length;

  // Next upcoming event
  const nextUp = tasks.filter(t=>!t.done&&daysFromNow(t.date)>=0).sort((a,b)=>{
    const da=a.date+(a.time||"23:59"), db=b.date+(b.time||"23:59");
    return da.localeCompare(db);
  })[0];

  const toggle = (id) => setTasks(ts=>ts.map(t=>t.id===id?{...t,done:!t.done}:t));

  return (
    <div style={{animation:"fadeUp 0.3s ease"}}>

      {/* ── HERO: Today's Brief ── */}
      <div style={{
        background:"linear-gradient(135deg,#0D1828 0%,#111827 60%,#0D1525 100%)",
        border:"1px solid #1E2A44",borderRadius:18,padding:"28px 32px",marginBottom:24,
        position:"relative",overflow:"hidden",
      }}>
        {/* BG decoration */}
        <div style={{position:"absolute",top:-40,right:-40,width:200,height:200,borderRadius:"50%",background:"radial-gradient(circle,#4A90D920 0%,transparent 70%)",pointerEvents:"none"}} />
        <div style={{position:"absolute",bottom:-30,left:-30,width:150,height:150,borderRadius:"50%",background:"radial-gradient(circle,#00C9A710 0%,transparent 70%)",pointerEvents:"none"}} />

        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:20}}>
          <div>
            <div style={{fontSize:11,color:"#2A3D5C",letterSpacing:4,fontFamily:"monospace",marginBottom:6}}>TODAY'S BRIEF</div>
            <div style={{fontSize:28,color:"#E8ECF4",marginBottom:4}}>
              {todayTasks.length===0 ? "No tasks today 🎉" : `${todayDone} of ${todayTasks.length} tasks done`}
            </div>
            <div style={{fontSize:14,color:"#4A5C7A",marginBottom:16}}>
              {pct===100 ? "All done! Great work today." : pct===0 ? "Let's get started — you've got this." : `${100-pct}% remaining · keep going!`}
            </div>
            {/* Progress bar */}
            {todayTasks.length>0&&(
              <div style={{width:320,maxWidth:"100%"}}>
                <div style={{height:6,background:"#1A2540",borderRadius:6,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${pct}%`,background:"linear-gradient(90deg,#4A90D9,#00C9A7)",borderRadius:6,transition:"width 0.6s ease"}} />
                </div>
                <div style={{display:"flex",justifyContent:"space-between",marginTop:5,fontSize:10,color:"#2A3D5C",fontFamily:"monospace"}}>
                  <span>0%</span><span style={{color:"#4A90D9"}}>{pct}%</span><span>100%</span>
                </div>
              </div>
            )}
          </div>
          {/* Next Up pill */}
          {nextUp&&(
            <div style={{background:"#0A0D18",border:`1px solid ${TYPE_COLORS[nextUp.type]||"#1E2A44"}`,borderRadius:14,padding:"16px 22px",minWidth:220,animation:"tickIn 0.4s ease"}}>
              <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:3,fontFamily:"monospace",marginBottom:6}}>NEXT UP</div>
              <div style={{fontSize:20,marginBottom:4}}>{TYPE_ICONS[nextUp.type]}</div>
              <div style={{fontSize:15,color:"#E8ECF4",marginBottom:4}}>{nextUp.title}</div>
              <div style={{fontSize:12,color:TYPE_COLORS[nextUp.type]||"#4A90D9",fontFamily:"monospace"}}>
                {daysFromNow(nextUp.date)===0?"Today":daysFromNow(nextUp.date)===1?"Tomorrow":`In ${daysFromNow(nextUp.date)} days`}
                {nextUp.time&&" · "+fmtTime(nextUp.time)}
              </div>
            </div>
          )}
        </div>

        {/* Overdue banner */}
        {overdueCount>0&&(
          <div style={{marginTop:20,background:"#1A0A0E",border:"1px solid #3A1525",borderRadius:10,padding:"10px 16px",display:"flex",alignItems:"center",gap:10,animation:"glow 2s infinite"}}>
            <span style={{fontSize:16,animation:"pulse 1s infinite"}}>⚠</span>
            <span style={{fontSize:13,color:"#FF4D6D",fontFamily:"monospace",letterSpacing:1}}>
              {overdueCount} OVERDUE TASK{overdueCount>1?"S":""} — needs your attention
            </span>
          </div>
        )}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:24}}>

        {/* ── TODAY'S TASKS ── */}
        <div style={{background:"#0A0D18",border:"1px solid #141C30",borderRadius:16,padding:"22px"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
            <div>
              <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:3,fontFamily:"monospace",marginBottom:2}}>TODAY</div>
              <div style={{fontSize:16,color:"#E8ECF4"}}>{new Date().toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"})}</div>
            </div>
            <div style={{fontFamily:"monospace",fontSize:22,color:pct===100?"#00C9A7":"#4A90D9"}}>{pct}%</div>
          </div>
          {todayTasks.length===0?(
            <div style={{textAlign:"center",padding:"30px 0",color:"#2A3D5C",fontFamily:"monospace",fontSize:12}}>No tasks for today</div>
          ):(
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {todayTasks.sort((a,b)=>(a.time||"99:99").localeCompare(b.time||"99:99")).map((task,i)=>(
                <MiniTaskRow key={task.id} task={task} onToggle={toggle} delay={i*50} />
              ))}
            </div>
          )}
        </div>

        {/* ── TOMORROW PREVIEW ── */}
        <div style={{background:"#0A0D18",border:"1px solid #141C30",borderRadius:16,padding:"22px"}}>
          <div style={{marginBottom:16}}>
            <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:3,fontFamily:"monospace",marginBottom:2}}>TOMORROW</div>
            <div style={{fontSize:16,color:"#E8ECF4"}}>{new Date(tomorrow+"T00:00:00").toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"})}</div>
          </div>
          {tomorrowTasks.length===0?(
            <div style={{textAlign:"center",padding:"30px 0",color:"#2A3D5C",fontFamily:"monospace",fontSize:12}}>Nothing scheduled yet</div>
          ):(
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {tomorrowTasks.sort((a,b)=>(a.time||"99:99").localeCompare(b.time||"99:99")).map((task,i)=>(
                <MiniTaskRow key={task.id} task={task} onToggle={toggle} delay={i*50} highlight />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── UPCOMING ALERTS (Tests / Interviews / Deadlines) ── */}
      {upcomingAlerts.length>0&&(
        <div style={{marginBottom:24}}>
          <div style={{fontSize:10,color:"#FF6B9D",letterSpacing:4,fontFamily:"monospace",marginBottom:14}}>⚑ UPCOMING ALERTS — TESTS · INTERVIEWS · DEADLINES</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:14}}>
            {upcomingAlerts.sort((a,b)=>a.date.localeCompare(b.date)).map((task,i)=>(
              <AlertCard key={task.id} task={task} delay={i*60} />
            ))}
          </div>
        </div>
      )}

      {/* ── WEEK AHEAD ── */}
      <WeekStrip tasks={tasks} onToggle={toggle} />
    </div>
  );
}

function MiniTaskRow({ task, onToggle, delay=0, highlight=false }) {
  const overdue = isOverdue(task);
  const typeColor = TYPE_COLORS[task.type]||"#4A90D9";
  return (
    <div style={{
      display:"flex",alignItems:"center",gap:10,padding:"10px 12px",
      background: highlight?"#0D1422":"#0D1018",
      border:`1px solid ${overdue?"#3A1525":highlight?"#1E2A44":"#111827"}`,
      borderLeft:`3px solid ${task.done?"#1E2A44":PRIORITIES[task.priority]}`,
      borderRadius:8,opacity:task.done?0.45:1,
      animation:`fadeUp 0.25s ease ${delay}ms both`,
    }}>
      <button onClick={()=>onToggle(task.id)} style={{
        width:18,height:18,borderRadius:"50%",flexShrink:0,
        border:`2px solid ${task.done?"#00C9A7":PRIORITIES[task.priority]}`,
        background:task.done?"#00C9A7":"transparent",
        cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",
        color:"#fff",fontSize:9,transition:"all 0.2s",
      }}>{task.done?"✓":""}</button>
      <span style={{fontSize:13,marginRight:2}}>{TYPE_ICONS[task.type]}</span>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:13,color:task.done?"#2A3D5C":"#D8DCE8",textDecoration:task.done?"line-through":"none",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{task.title}</div>
        {task.time&&<div style={{fontSize:10,color:overdue?"#FF4D6D":"#3D5278",fontFamily:"monospace"}}>{fmtTime(task.time)}</div>}
      </div>
      <span style={{fontSize:10,color:typeColor,fontFamily:"monospace",background:typeColor+"18",borderRadius:4,padding:"1px 6px",flexShrink:0}}>{task.type}</span>
    </div>
  );
}

function AlertCard({ task, delay=0 }) {
  const days = daysFromNow(task.date);
  const typeColor = TYPE_COLORS[task.type]||"#FF6B9D";
  const urgency = days===0?"TODAY":days===1?"TOMORROW":`IN ${days} DAYS`;
  const urgencyColor = days===0?"#FF4D6D":days===1?"#FFAA00":"#A78BFA";
  return (
    <div style={{
      background:"#0A0D18",
      border:`1px solid ${typeColor}44`,
      borderTop:`3px solid ${typeColor}`,
      borderRadius:14,padding:"18px 20px",
      animation:`fadeUp 0.3s ease ${delay}ms both`,
      boxShadow: days<=1?`0 4px 20px ${typeColor}20`:"none",
    }}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
        <div style={{fontSize:26}}>{TYPE_ICONS[task.type]}</div>
        <div style={{
          fontSize:10,fontFamily:"monospace",letterSpacing:2,
          color:urgencyColor,background:urgencyColor+"18",
          borderRadius:20,padding:"3px 10px",
          animation:days<=1?"pulse 1.5s infinite":"none",
        }}>{urgency}</div>
      </div>
      <div style={{fontSize:15,color:"#E8ECF4",marginBottom:4}}>{task.title}</div>
      <div style={{fontSize:11,color:typeColor,fontFamily:"monospace",letterSpacing:1,marginBottom:6}}>{task.type.toUpperCase()}</div>
      <div style={{fontSize:12,color:"#3D5278",fontFamily:"monospace"}}>
        {fmtDate(task.date)}{task.time&&" · "+fmtTime(task.time)}
      </div>
      {task.notes&&(
        <div style={{marginTop:10,fontSize:11,color:"#4A5C7A",background:"#111827",borderRadius:6,padding:"8px 10px",lineHeight:1.5}}>
          📌 {task.notes}
        </div>
      )}
    </div>
  );
}

function WeekStrip({ tasks, onToggle }) {
  const days = Array.from({length:7},(_,i)=>{
    const d=new Date(); d.setDate(d.getDate()+i);
    return d.toISOString().slice(0,10);
  });
  return (
    <div style={{background:"#0A0D18",border:"1px solid #141C30",borderRadius:16,padding:"22px"}}>
      <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:4,fontFamily:"monospace",marginBottom:16}}>WEEK AHEAD</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:8}}>
        {days.map((dateStr,i)=>{
          const dayTasks = tasks.filter(t=>t.date===dateStr&&!t.done);
          const hasCritical = dayTasks.some(t=>t.type==="Test"||t.type==="Interview"||t.type==="Deadline");
          const isToday = i===0;
          return (
            <div key={dateStr} style={{
              background: isToday?"#162040":"#0D1018",
              border:`1px solid ${isToday?"#4A90D9":hasCritical?"#FF6B9D44":"#141C30"}`,
              borderRadius:10,padding:"10px 8px",textAlign:"center",
              minHeight:90,
            }}>
              <div style={{fontSize:9,color:isToday?"#4A90D9":"#2A3D5C",fontFamily:"monospace",letterSpacing:1,marginBottom:2}}>{new Date(dateStr+"T00:00:00").toLocaleDateString("en-US",{weekday:"short"}).toUpperCase()}</div>
              <div style={{fontSize:18,color:isToday?"#E8ECF4":"#4A5C7A",fontFamily:"monospace",marginBottom:6}}>{new Date(dateStr+"T00:00:00").getDate()}</div>
              <div style={{display:"flex",flexDirection:"column",gap:3}}>
                {dayTasks.slice(0,3).map(t=>(
                  <div key={t.id} style={{fontSize:10,color:TYPE_COLORS[t.type]||"#4A90D9",background:(TYPE_COLORS[t.type]||"#4A90D9")+"18",borderRadius:3,padding:"2px 4px",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{TYPE_ICONS[t.type]} {t.type}</div>
                ))}
                {dayTasks.length>3&&<div style={{fontSize:9,color:"#2A3D5C",fontFamily:"monospace"}}>+{dayTasks.length-3}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════
// SCHEDULE TAB
// ══════════════════════════════════════════════════════
function ScheduleTab({ tasks, setTasks }) {
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [filterCat, setFilterCat] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [form, setForm] = useState({ title:"", date:todayStr(), time:"", priority:"medium", type:"Task", category:"Work", notes:"" });

  const openAdd = () => { setEditTask(null); setForm({ title:"", date:todayStr(), time:"", priority:"medium", type:"Task", category:"Work", notes:"" }); setShowForm(true); };
  const openEdit = (t) => { setEditTask(t); setForm({ title:t.title, date:t.date, time:t.time, priority:t.priority, type:t.type||"Task", category:t.category, notes:t.notes }); setShowForm(true); };
  const save = () => {
    if (!form.title.trim()) return;
    if (editTask) setTasks(ts=>ts.map(t=>t.id===editTask.id?{...t,...form}:t));
    else setTasks(ts=>[...ts,{id:Date.now(),...form,done:false}]);
    setShowForm(false);
  };
  const toggle = (id) => setTasks(ts=>ts.map(t=>t.id===id?{...t,done:!t.done}:t));
  const del = (id) => { setTasks(ts=>ts.filter(t=>t.id!==id)); setShowForm(false); };

  const filtered = tasks
    .filter(t=>filterCat==="All"||t.category===filterCat)
    .filter(t=>filterType==="All"||(t.type||"Task")===filterType);

  const groups = {
    "Today": filtered.filter(t=>t.date===today),
    "Tomorrow": filtered.filter(t=>t.date===tomorrow),
    "Upcoming": filtered.filter(t=>t.date>tomorrow),
    "Past": filtered.filter(t=>t.date<today),
  };

  return (
    <div>
      <div style={{display:"flex",gap:10,marginBottom:22,alignItems:"center",flexWrap:"wrap"}}>
        <select value={filterType} onChange={e=>setFilterType(e.target.value)} style={selStyle}>
          <option>All</option>
          {TASK_TYPES.map(t=><option key={t}>{t}</option>)}
        </select>
        <select value={filterCat} onChange={e=>setFilterCat(e.target.value)} style={selStyle}>
          <option>All</option>
          {CATEGORIES.map(c=><option key={c}>{c}</option>)}
        </select>
        <div style={{flex:1}} />
        <button onClick={openAdd} style={{background:"#162040",border:"1px solid #4A90D9",color:"#4A90D9",borderRadius:8,padding:"9px 20px",cursor:"pointer",fontSize:13,fontFamily:"monospace",letterSpacing:1}}>+ New Task</button>
      </div>

      {Object.entries(groups).map(([group,groupTasks])=>groupTasks.length===0?null:(
        <div key={group} style={{marginBottom:26,animation:"fadeUp 0.3s ease"}}>
          <div style={{fontSize:10,letterSpacing:3,color:group==="Tomorrow"?"#FFAA00":group==="Today"?"#4A90D9":"#2A3D5C",fontFamily:"monospace",textTransform:"uppercase",marginBottom:12,paddingBottom:8,borderBottom:"1px solid #141C30"}}>{group} · {groupTasks.length}</div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {groupTasks.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(task=>(
              <TaskCard key={task.id} task={task} onToggle={toggle} onEdit={openEdit} />
            ))}
          </div>
        </div>
      ))}
      {filtered.length===0&&<div style={{textAlign:"center",padding:"60px 0",color:"#2A3D5C",fontFamily:"monospace",fontSize:13}}>No tasks · Click + New Task</div>}

      {showForm&&(
        <Modal onClose={()=>setShowForm(false)}>
          <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:3,fontFamily:"monospace",marginBottom:4}}>{editTask?"EDIT TASK":"NEW TASK"}</div>
          <div style={{fontSize:20,color:"#E8ECF4",marginBottom:22}}>{editTask?editTask.title:"Add to schedule"}</div>
          <FInput label="Title" value={form.title} onChange={v=>setForm(f=>({...f,title:v}))} placeholder="What needs to be done?" />
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,margin:"12px 0"}}>
            <FInput label="Date" type="date" value={form.date} onChange={v=>setForm(f=>({...f,date:v}))} />
            <FInput label="Time" type="time" value={form.time} onChange={v=>setForm(f=>({...f,time:v}))} />
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:12}}>
            <FSelect label="Type" value={form.type} onChange={v=>setForm(f=>({...f,type:v}))} options={TASK_TYPES} color={TYPE_COLORS[form.type]} />
            <FSelect label="Priority" value={form.priority} onChange={v=>setForm(f=>({...f,priority:v}))} options={["high","medium","low"]} color={PRIORITIES[form.priority]} />
            <FSelect label="Category" value={form.category} onChange={v=>setForm(f=>({...f,category:v}))} options={CATEGORIES} />
          </div>
          <FTextarea label="Notes / Prep Tips" value={form.notes} onChange={v=>setForm(f=>({...f,notes:v}))} placeholder="Topics to revise, things to prepare..." />
          <div style={{display:"flex",gap:10,marginTop:20}}>
            <button onClick={save} style={{flex:1,background:"#162040",border:"1px solid #4A90D9",color:"#4A90D9",borderRadius:8,padding:"12px",fontFamily:"monospace",fontSize:12,letterSpacing:2,cursor:"pointer"}}>SAVE</button>
            {editTask&&<button onClick={()=>del(editTask.id)} style={{background:"none",border:"1px solid #3A1525",color:"#FF4D6D",borderRadius:8,padding:"12px 16px",fontFamily:"monospace",cursor:"pointer",fontSize:12}}>DELETE</button>}
            <button onClick={()=>setShowForm(false)} style={{background:"none",border:"1px solid #141C30",color:"#3D5278",borderRadius:8,padding:"12px 16px",fontFamily:"monospace",cursor:"pointer",fontSize:12}}>CANCEL</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function TaskCard({ task, onToggle, onEdit }) {
  const overdue = isOverdue(task);
  const mins = minutesUntil(task);
  const soon = !task.done&&mins!==null&&mins>=0&&mins<=60;
  const typeColor = TYPE_COLORS[task.type||"Task"]||"#4A90D9";
  return (
    <div style={{
      background:task.done?"#080B14":"#0D1018",
      border:`1px solid ${overdue?"#3A1525":soon?"#3A2A10":"#141C30"}`,
      borderLeft:`3px solid ${task.done?"#141C30":PRIORITIES[task.priority]}`,
      borderRadius:10,padding:"14px 18px",
      display:"flex",alignItems:"center",gap:14,
      opacity:task.done?0.45:1,animation:"fadeUp 0.2s ease",
    }}>
      <button onClick={()=>onToggle(task.id)} style={{width:22,height:22,borderRadius:"50%",border:`2px solid ${task.done?"#00C9A7":PRIORITIES[task.priority]}`,background:task.done?"#00C9A7":"transparent",cursor:"pointer",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:10,transition:"all 0.2s"}}>{task.done?"✓":""}</button>
      <div style={{fontSize:16,flexShrink:0}}>{TYPE_ICONS[task.type||"Task"]}</div>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:15,color:task.done?"#2A3D5C":"#E8ECF4",textDecoration:task.done?"line-through":"none",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{task.title}</div>
        <div style={{display:"flex",gap:8,marginTop:4,alignItems:"center",flexWrap:"wrap"}}>
          {task.time&&<span style={{fontSize:11,color:overdue?"#FF4D6D":soon?"#FFAA00":"#3D5278",fontFamily:"monospace"}}>{fmtTime(task.time)}</span>}
          <span style={{fontSize:11,color:"#2A3D5C",fontFamily:"monospace"}}>{fmtDate(task.date)}</span>
          <span style={{fontSize:10,color:typeColor,background:typeColor+"18",borderRadius:4,padding:"1px 7px",fontFamily:"monospace"}}>{task.type||"Task"}</span>
          <span style={{fontSize:10,color:"#2A3D5C",background:"#141C30",borderRadius:4,padding:"1px 7px",fontFamily:"monospace"}}>{task.category}</span>
          {overdue&&<span style={{fontSize:10,color:"#FF4D6D",fontFamily:"monospace",animation:"pulse 1.5s infinite"}}>OVERDUE</span>}
          {soon&&!overdue&&<span style={{fontSize:10,color:"#FFAA00",fontFamily:"monospace",animation:"pulse 1.5s infinite"}}>DUE SOON</span>}
        </div>
        {task.notes&&<div style={{fontSize:11,color:"#3D5278",marginTop:5,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>📌 {task.notes}</div>}
      </div>
      <button onClick={()=>onEdit(task)} style={{background:"none",border:"none",color:"#2A3D5C",cursor:"pointer",fontSize:15,padding:"4px 8px",borderRadius:6,transition:"color 0.15s"}} onMouseEnter={e=>e.currentTarget.style.color="#4A90D9"} onMouseLeave={e=>e.currentTarget.style.color="#2A3D5C"}>✎</button>
    </div>
  );
}

// ══════════════════════════════════════════════════════
// RESOURCES TAB
// ══════════════════════════════════════════════════════
function ResourcesTab({ resources, setResources }) {
  const [showForm, setShowForm] = useState(false);
  const [editRes, setEditRes] = useState(null);
  const [filterCat, setFilterCat] = useState("All");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name:"", url:"", category:"AI Tool", usage:"", tags:"", fav:false });

  const openAdd = () => { setEditRes(null); setForm({ name:"", url:"", category:"AI Tool", usage:"", tags:"", fav:false }); setShowForm(true); };
  const openEdit = (r) => { setEditRes(r); setForm({ name:r.name, url:r.url, category:r.category, usage:r.usage, tags:r.tags.join(", "), fav:r.fav }); setShowForm(true); };
  const save = () => {
    if (!form.name.trim()) return;
    const entry={...form,tags:form.tags.split(",").map(t=>t.trim()).filter(Boolean)};
    if (editRes) setResources(rs=>rs.map(r=>r.id===editRes.id?{...r,...entry}:r));
    else setResources(rs=>[...rs,{id:Date.now(),...entry}]);
    setShowForm(false);
  };
  const del = (id) => { setResources(rs=>rs.filter(r=>r.id!==id)); setShowForm(false); };
  const toggleFav = (id) => setResources(rs=>rs.map(r=>r.id===id?{...r,fav:!r.fav}:r));

  const filtered = resources
    .filter(r=>filterCat==="All"||r.category===filterCat)
    .filter(r=>!search||r.name.toLowerCase().includes(search.toLowerCase())||r.usage.toLowerCase().includes(search.toLowerCase())||r.tags.some(t=>t.toLowerCase().includes(search.toLowerCase())));

  const favs = filtered.filter(r=>r.fav);
  const CAT_COLORS = {"AI Tool":"#4A90D9","Website":"#00C9A7","Design":"#FF6B9D","Dev":"#FFAA00","Learning":"#A78BFA","Productivity":"#34D399","Other":"#7A8CA8"};

  const byCategory = RES_CATS.reduce((acc,cat)=>{
    const items=filtered.filter(r=>r.category===cat);
    if(items.length) acc[cat]=items;
    return acc;
  },{});

  return (
    <div>
      <div style={{display:"flex",gap:10,marginBottom:24,alignItems:"center"}}>
        <div style={{position:"relative",flex:1}}>
          <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",color:"#2A3D5C",fontSize:15}}>⌕</span>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search resources, tags, usage..." style={{width:"100%",background:"#0D1018",border:"1px solid #141C30",borderRadius:8,color:"#E8ECF4",padding:"9px 14px 9px 34px",fontSize:13,fontFamily:"Palatino Linotype, serif"}} />
        </div>
        <select value={filterCat} onChange={e=>setFilterCat(e.target.value)} style={selStyle}>
          <option>All</option>
          {RES_CATS.map(c=><option key={c}>{c}</option>)}
        </select>
        <button onClick={openAdd} style={{background:"#162040",border:"1px solid #4A90D9",color:"#4A90D9",borderRadius:8,padding:"9px 20px",cursor:"pointer",fontSize:13,fontFamily:"monospace",letterSpacing:1,whiteSpace:"nowrap"}}>+ Add Resource</button>
      </div>
      {favs.length>0&&(
        <div style={{marginBottom:26}}>
          <div style={{fontSize:10,letterSpacing:3,color:"#FFAA00",fontFamily:"monospace",textTransform:"uppercase",marginBottom:12,paddingBottom:8,borderBottom:"1px solid #141C30"}}>★ FAVOURITES · {favs.length}</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(250px,1fr))",gap:12}}>
            {favs.map(r=><ResourceCard key={r.id} res={r} onEdit={openEdit} onFav={toggleFav} color={CAT_COLORS[r.category]||"#7A8CA8"} />)}
          </div>
        </div>
      )}
      {Object.entries(byCategory).map(([cat,items])=>(
        <div key={cat} style={{marginBottom:26}}>
          <div style={{fontSize:10,letterSpacing:3,color:"#2A3D5C",fontFamily:"monospace",textTransform:"uppercase",marginBottom:12,paddingBottom:8,borderBottom:"1px solid #141C30"}}>{cat} · {items.length}</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(250px,1fr))",gap:12}}>
            {items.map(r=><ResourceCard key={r.id} res={r} onEdit={openEdit} onFav={toggleFav} color={CAT_COLORS[cat]||"#7A8CA8"} />)}
          </div>
        </div>
      ))}
      {filtered.length===0&&<div style={{textAlign:"center",padding:"60px 0",color:"#2A3D5C",fontFamily:"monospace",fontSize:13}}>No resources · Click + Add Resource</div>}
      {showForm&&(
        <Modal onClose={()=>setShowForm(false)}>
          <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:3,fontFamily:"monospace",marginBottom:4}}>{editRes?"EDIT RESOURCE":"NEW RESOURCE"}</div>
          <div style={{fontSize:20,color:"#E8ECF4",marginBottom:22}}>{editRes?editRes.name:"Add to vault"}</div>
          <FInput label="Name" value={form.name} onChange={v=>setForm(f=>({...f,name:v}))} placeholder="Tool or website name" />
          <div style={{margin:"12px 0"}}><FInput label="URL" value={form.url} onChange={v=>setForm(f=>({...f,url:v}))} placeholder="https://..." /></div>
          <div style={{marginBottom:12}}><FSelect label="Category" value={form.category} onChange={v=>setForm(f=>({...f,category:v}))} options={RES_CATS} /></div>
          <FTextarea label="Usage / Description" value={form.usage} onChange={v=>setForm(f=>({...f,usage:v}))} placeholder="What do you use this for? How?" />
          <div style={{margin:"12px 0"}}><FInput label="Tags (comma separated)" value={form.tags} onChange={v=>setForm(f=>({...f,tags:v}))} placeholder="ai, writing, design..." /></div>
          <label style={{display:"flex",alignItems:"center",gap:10,cursor:"pointer",marginBottom:4}}>
            <input type="checkbox" checked={form.fav} onChange={e=>setForm(f=>({...f,fav:e.target.checked}))} style={{accentColor:"#FFAA00",width:16,height:16}} />
            <span style={{fontSize:13,color:"#7A8CA8",fontFamily:"monospace"}}>Mark as favourite</span>
          </label>
          <div style={{display:"flex",gap:10,marginTop:20}}>
            <button onClick={save} style={{flex:1,background:"#162040",border:"1px solid #4A90D9",color:"#4A90D9",borderRadius:8,padding:"12px",fontFamily:"monospace",fontSize:12,letterSpacing:2,cursor:"pointer"}}>SAVE</button>
            {editRes&&<button onClick={()=>del(editRes.id)} style={{background:"none",border:"1px solid #3A1525",color:"#FF4D6D",borderRadius:8,padding:"12px 16px",fontFamily:"monospace",cursor:"pointer",fontSize:12}}>DELETE</button>}
            <button onClick={()=>setShowForm(false)} style={{background:"none",border:"1px solid #141C30",color:"#3D5278",borderRadius:8,padding:"12px 16px",fontFamily:"monospace",cursor:"pointer",fontSize:12}}>CANCEL</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ResourceCard({ res, onEdit, onFav, color }) {
  return (
    <div style={{background:"#0D1018",border:"1px solid #141C30",borderRadius:12,padding:"16px",transition:"all 0.2s",animation:"fadeUp 0.25s ease",position:"relative"}}
      onMouseEnter={e=>{e.currentTarget.style.borderColor="#1E2A44";e.currentTarget.style.transform="translateY(-2px)";}}
      onMouseLeave={e=>{e.currentTarget.style.borderColor="#141C30";e.currentTarget.style.transform="translateY(0)";}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
        <div>
          <div style={{fontSize:15,color:"#E8ECF4",marginBottom:3}}>{res.name}</div>
          <div style={{fontSize:10,color,fontFamily:"monospace",letterSpacing:1,background:color+"18",borderRadius:4,padding:"2px 8px",display:"inline-block"}}>{res.category}</div>
        </div>
        <button onClick={()=>onFav(res.id)} style={{background:"none",border:"none",cursor:"pointer",fontSize:16,color:res.fav?"#FFAA00":"#1E2A44",padding:0,lineHeight:1,transition:"color 0.2s"}}>★</button>
      </div>
      <div style={{fontSize:12,color:"#3D5278",marginBottom:10,lineHeight:1.6,minHeight:36}}>{res.usage||<span style={{color:"#1E2A44",fontStyle:"italic"}}>No description</span>}</div>
      {res.tags.length>0&&(
        <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:12}}>
          {res.tags.map(t=><span key={t} style={{fontSize:10,color:"#2A3D5C",background:"#141C30",borderRadius:3,padding:"2px 7px",fontFamily:"monospace"}}>{t}</span>)}
        </div>
      )}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        {res.url?<a href={res.url} target="_blank" rel="noreferrer" style={{fontSize:11,color:"#4A90D9",fontFamily:"monospace",textDecoration:"none",letterSpacing:1}} onMouseEnter={e=>e.currentTarget.style.textDecoration="underline"} onMouseLeave={e=>e.currentTarget.style.textDecoration="none"}>OPEN ↗</a>:<span/>}
        <button onClick={()=>onEdit(res)} style={{background:"none",border:"none",color:"#2A3D5C",cursor:"pointer",fontSize:13,transition:"color 0.15s"}} onMouseEnter={e=>e.currentTarget.style.color="#4A90D9"} onMouseLeave={e=>e.currentTarget.style.color="#2A3D5C"}>✎ Edit</button>
      </div>
    </div>
  );
}

// ── Shared ────────────────────────────────────────────
const selStyle = {background:"#0D1018",border:"1px solid #141C30",color:"#7A8CA8",borderRadius:8,padding:"9px 12px",fontSize:12,fontFamily:"monospace",outline:"none"};
function Modal({ children, onClose }) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.8)",backdropFilter:"blur(6px)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#0D1018",border:"1px solid #1E2A44",borderRadius:16,padding:"32px",width:460,boxShadow:"0 32px 80px rgba(0,0,0,0.7)",maxHeight:"90vh",overflowY:"auto",animation:"fadeUp 0.25s ease"}}>
        {children}
      </div>
    </div>
  );
}
function FInput({ label, value, onChange, type="text", placeholder="" }) {
  return (
    <div>
      <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:2,fontFamily:"monospace",textTransform:"uppercase",marginBottom:5}}>{label}</div>
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} style={{width:"100%",background:"#080B14",border:"1px solid #141C30",borderRadius:8,color:"#E8ECF4",padding:"10px 14px",fontSize:13,fontFamily:"Palatino Linotype, serif"}} />
    </div>
  );
}
function FSelect({ label, value, onChange, options, color }) {
  return (
    <div>
      <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:2,fontFamily:"monospace",textTransform:"uppercase",marginBottom:5}}>{label}</div>
      <select value={value} onChange={e=>onChange(e.target.value)} style={{width:"100%",background:"#080B14",border:"1px solid #141C30",borderRadius:8,color:color||"#E8ECF4",padding:"10px 14px",fontSize:13,fontFamily:"monospace"}}>
        {options.map(o=><option key={o}>{o}</option>)}
      </select>
    </div>
  );
}
function FTextarea({ label, value, onChange, placeholder="" }) {
  return (
    <div>
      <div style={{fontSize:10,color:"#2A3D5C",letterSpacing:2,fontFamily:"monospace",textTransform:"uppercase",marginBottom:5}}>{label}</div>
      <textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows={3} style={{width:"100%",background:"#080B14",border:"1px solid #141C30",borderRadius:8,color:"#7A8CA8",padding:"10px 14px",fontSize:13,resize:"vertical",fontFamily:"Palatino Linotype, serif"}} />
    </div>
  );
}