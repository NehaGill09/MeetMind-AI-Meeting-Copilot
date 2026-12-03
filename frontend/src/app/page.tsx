"use client";

import { useMemo, useState } from "react";
import { Activity, ArrowUpRight, AudioLines, CalendarDays, Check, ChevronDown, CircleHelp, Clock3, Command, FileText, Headphones, Mic, MoreHorizontal, Plus, Search, Send, Settings2, ShieldCheck, Sparkles, Users, Video, WandSparkles, X } from "lucide-react";
import { LiveRoom } from "@/components/live-room";
import { AuthGate, useMeetMindAuth } from "@/components/auth-gate";
import { MeetingHistory } from "@/components/meeting-history";

type Task = { id: number; title: string; owner: string; due: string; done: boolean };
const initialTasks: Task[] = [
  { id: 1, title: "Share the updated product roadmap", owner: "Olivia Chen", due: "Today", done: false },
  { id: 2, title: "Review onboarding drop-off data", owner: "Marcus Lee", due: "Tomorrow", done: false },
  { id: 3, title: "Schedule customer interview round", owner: "You", due: "Friday", done: true }
];
const transcript = [
  { time: "09:42", speaker: "Olivia Chen", color: "violet", text: "The biggest opportunity this quarter is making the first-run experience feel effortless." },
  { time: "09:43", speaker: "You", color: "mint", text: "Agreed. We should prioritize the onboarding flow before expanding the feature set." },
  { time: "09:44", speaker: "Marcus Lee", color: "blue", text: "I can bring the funnel breakdown and three customer examples to our next review." },
  { time: "09:45", speaker: "Olivia Chen", color: "violet", text: "Perfect. Let's align on the experiment and get a first version in front of users next week." }
];

function Dashboard() {
  const { user, session, supabase } = useMeetMindAuth();
  const [tab, setTab] = useState<"overview" | "transcript" | "actions">("overview");
  const [tasks, setTasks] = useState(initialTasks);
  const [query, setQuery] = useState("");
  const [showRoom, setShowRoom] = useState(false);
  const [demo, setDemo] = useState(true);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const complete = useMemo(() => tasks.filter(t => t.done).length, [tasks]);

  function askCopilot(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setAnswer("Demo insight: the team aligned on improving onboarding first. Olivia will shape the experiment, and Marcus will bring funnel data plus customer examples to the next review.");
    setQuestion("");
  }

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><AudioLines size={21}/></div><span>meetmind</span><span className="beta">BETA</span></div>
      <div className="workspace"><div className="workspace-icon">N</div><div><strong>Neha's workspace</strong><small>Free workspace</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">WORKSPACE</div>
      <button className="nav-item active"><Activity size={17}/> Overview</button>
      <button className="nav-item" onClick={() => setTab("transcript")}><FileText size={17}/> Transcripts</button>
      <button className="nav-item" onClick={() => setTab("actions")}><Check size={17}/> Action items <span className="nav-count">{tasks.filter(t=>!t.done).length}</span></button>
      <button className="nav-item"><CalendarDays size={17}/> Calendar</button>
      <div className="nav-label space-top">YOUR SPACE</div>
      <button className="nav-item"><Users size={17}/> Team</button>
      <button className="nav-item"><Settings2 size={17}/> Settings</button>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={16}/></div><strong>Make every meeting count</strong><p>Turn conversations into clear next steps.</p><button onClick={()=>setShowRoom(true)}>Start a meeting <ArrowUpRight size={14}/></button></div><div className="profile"><div className="avatar me">{(user?.email ?? "MM").slice(0,2).toUpperCase()}</div><div><strong>{user?.email ?? "Signed in"}</strong><small>Personal account</small></div><button className="signout-btn" onClick={()=>void supabase?.auth.signOut()}>Sign out</button></div></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> Overview</div><div className="top-actions"><div className="search"><Search size={15}/><input placeholder="Search meetings..." value={query} onChange={e=>setQuery(e.target.value)}/><kbd>⌘ K</kbd></div><button className="icon-btn"><CircleHelp size={18}/></button><div className="avatar me small">NG</div></div></header>
      <div className="content">
        <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> YOUR MEETING WORKSPACE</div><h1>Good morning, Neha <span>✦</span></h1><p className="subhead">A little more clarity. A lot more momentum.</p></div><button className="primary-btn" onClick={()=>setShowRoom(true)}><Plus size={17}/> New meeting</button></div>
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-top"><span>Meetings this week</span><CalendarDays size={17}/></div><div className="stat-value">08 <span className="trend">↗ 2</span></div><small>Compared to last week</small><div className="mini-bars"><i/><i/><i/><i/><i/><i/><i/></div></div>
          <div className="stat-card"><div className="stat-top"><span>Time saved</span><Clock3 size={17}/></div><div className="stat-value">3.4 <em>hrs</em></div><small>With AI-generated notes</small><div className="stat-foot"><span className="mint-dot"/> That's almost half a workday</div></div>
          <div className="stat-card"><div className="stat-top"><span>Action items</span><Check size={17}/></div><div className="stat-value">{tasks.length.toString().padStart(2,"0")} <span className="trend">{complete} done</span></div><small>Across your recent meetings</small><div className="progress"><i style={{width:`${complete/tasks.length*100}%`}}/></div></div>
        </div>
        <MeetingHistory />
        <div className="section-heading"><div><h2>Demo meeting preview</h2><p>Your conversations, organized and ready to revisit.</p></div><button className="text-btn">View all <ArrowUpRight size={15}/></button></div>
        <article className="meeting-card">
          <div className="meeting-main"><div className="meeting-icon"><Video size={20}/></div><div className="meeting-title"><div className="meeting-tags"><span className="tag">PRODUCT</span><span className="tag soft">DEMO MEETING</span></div><h3>Product strategy sync</h3><p><CalendarDays size={13}/> Today, 9:30 AM <span>·</span><Users size={13}/> 4 participants <span>·</span><Clock3 size={13}/> 32 min</p></div><button className="dots"><MoreHorizontal size={19}/></button></div>
          <div className="meeting-summary"><div className="summary-label"><Sparkles size={14}/> AI SUMMARY</div><p>The team aligned on prioritizing the onboarding experience this quarter. Next up: validate the funnel drop-off points and prepare a focused experiment for next week.</p><div className="meeting-bottom"><div className="attendees"><div className="avatar violet">OC</div><div className="avatar blue">ML</div><div className="avatar amber">JR</div><span>+1</span></div><div className="meeting-links"><button onClick={()=>setTab("transcript")}><FileText size={14}/> Transcript</button><button onClick={()=>setTab("actions")}><Check size={14}/> 3 actions</button></div></div></div>
        </article>
        <div className="lower-grid">
          <section className="panel"><div className="panel-head"><div><h3>Action items</h3><p>Keep the momentum going.</p></div><button className="text-btn" onClick={()=>setTab("actions")}>See all <ArrowUpRight size={14}/></button></div><div className="task-list">{tasks.slice(0,3).map(t=><label className={`task ${t.done?"done":""}`} key={t.id}><input type="checkbox" checked={t.done} onChange={()=>setTasks(old=>old.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/><span className="task-check"><Check size={12}/></span><span className="task-copy"><strong>{t.title}</strong><small>{t.owner} <i>·</i> {t.due}</small></span></label>)}</div></section>
          <section className="panel copilot-panel"><div className="copilot-head"><div className="copilot-symbol"><WandSparkles size={17}/></div><div><h3>Ask your copilot</h3><p>Get answers from your meeting notes.</p></div><span className="demo-badge">DEMO</span></div><div className="prompt-chips"><button onClick={()=>setQuestion("What did we decide?")}>What did we decide?</button><button onClick={()=>setQuestion("What are my action items?")}>My action items</button></div>{answer&&<div className="answer">{answer}</div>}<form className="ask-form" onSubmit={askCopilot}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ask anything about your meetings..."/><button aria-label="Ask copilot"><Send size={16}/></button></form></section>
        </div>
        <div className="footnote"><ShieldCheck size={14}/> Your meetings stay yours. Privacy-first by design. <span>·</span> <button onClick={()=>setDemo(!demo)}>{demo?"Demo workspace":"Demo mode off"}</button></div>
        {tab!=="overview"&&<div className="detail-overlay"><div className="detail-panel"><div className="detail-top"><div><span className="eyebrow">PRODUCT STRATEGY SYNC</span><h2>{tab==="transcript"?"Meeting transcript":"Action items"}</h2></div><button className="icon-btn" onClick={()=>setTab("overview")}><X size={18}/></button></div>{tab==="transcript"?transcript.filter(t=>(t.text+" "+t.speaker).toLowerCase().includes(query.toLowerCase())).map((t,i)=><div className="transcript-line" key={i}><time>{t.time}</time><div><strong>{t.speaker}</strong><p>{t.text}</p></div></div>):tasks.map(t=><label className={`task detail-task ${t.done?"done":""}`} key={t.id}><input type="checkbox" checked={t.done} onChange={()=>setTasks(old=>old.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/><span className="task-check"><Check size={12}/></span><span className="task-copy"><strong>{t.title}</strong><small>{t.owner} · {t.due}</small></span></label>)}</div></div>}
        {showRoom&&<LiveRoom accessToken={session?.access_token ?? ""} onClose={()=>setShowRoom(false)}/>}
      </div>
    </section>
  </main>;
}


export default function Home() { return <AuthGate><Dashboard /></AuthGate>; }
