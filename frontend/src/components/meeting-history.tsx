"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Clock3, FileText, ListChecks, LoaderCircle } from "lucide-react";
import { useMeetMindAuth } from "@/components/auth-gate";

type SavedMeeting = {
  id: string;
  title: string;
  room_name: string | null;
  summary: string | null;
  created_at: string;
  action_items: { id: string; title: string; owner: string | null; due_date: string | null; is_complete: boolean }[];
};

export function MeetingHistory() {
  const { supabase } = useMeetMindAuth();
  const [meetings, setMeetings] = useState<SavedMeeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError("");
    const { data, error: queryError } = await supabase
      .from("meetings")
      .select("id,title,room_name,summary,created_at,action_items(id,title,owner,due_date,is_complete)")
      .order("created_at", { ascending: false })
      .limit(12);
    if (queryError) setError(queryError.message);
    else setMeetings((data ?? []) as unknown as SavedMeeting[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void load(); }, [load]);

  return <section className="history-section">
    <div className="section-heading"><div><h2>Saved meeting history</h2><p>Your meetings and follow-ups, synced to your account.</p></div><button className="text-btn" onClick={()=>void load()}>Refresh</button></div>
    {loading ? <div className="history-empty"><LoaderCircle className="spin" size={17}/> Loading saved meetings…</div> :
      error ? <div className="history-empty history-error">{error}. Check your Supabase schema and row-level security policies.</div> :
      meetings.length === 0 ? <div className="history-empty"><FileText size={18}/><span>No saved meetings yet. Generate notes from a live meeting to see it here.</span></div> :
      <div className="history-list">{meetings.map(meeting=><article className="history-card" key={meeting.id}>
        <div className="history-card-top"><div className="history-icon"><FileText size={17}/></div><div className="history-title"><strong>{meeting.title}</strong><small><CalendarDays size={12}/> {new Date(meeting.created_at).toLocaleString()}</small></div><span className="history-action-count"><ListChecks size={13}/> {meeting.action_items?.length ?? 0}</span></div>
        {meeting.summary && <p>{meeting.summary}</p>}
        {meeting.action_items?.length > 0 && <div className="history-actions">{meeting.action_items.slice(0,4).map(item=><div key={item.id} className={item.is_complete?"history-action complete":"history-action"}><span>{item.is_complete?"✓":"○"}</span><span>{item.title}</span>{item.owner && <small>{item.owner}</small>}</div>)}</div>}
      </article>)}</div>}
  </section>;
}
