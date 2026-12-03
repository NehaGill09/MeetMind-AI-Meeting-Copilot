"use client";

import { useCallback, useEffect, useState } from "react";
import { LiveKitRoom, RoomAudioRenderer, ControlBar, useRoomContext } from "@livekit/components-react";
import { ConnectionState } from "livekit-client";
import { Headphones, Mic, PhoneOff, X, Wifi, LoaderCircle, FileText, ListChecks } from "lucide-react";

type TranscriptLine = { id: string; speaker: string; text: string };
type MeetingNotes = { summary: string; decisions: string[]; actionItems: { title: string; owner: string | null; dueDate: string | null }[] };

function RoomStatus() {
  const room = useRoomContext();
  const state = room.state;
  return <div className="room-status"><span className={state===ConnectionState.Connected?"live-dot":"status-dot"}/>{state===ConnectionState.Connected?"Connected to meeting":state}</div>;
}

function TranscriptCapture({ onSegment }: { onSegment: (line: TranscriptLine) => void }) {
  const room = useRoomContext();
  useEffect(() => {
    room.registerTextStreamHandler("lk.transcription", async (reader, participantIdentity) => {
      try {
        const text = await reader.readAll();
        const attributes = reader.info.attributes ?? {};
        const isTranscript = Boolean(attributes["lk.transcribed_track_id"]);
        const isFinal = attributes["lk.transcription_final"] === "true";
        if (!isTranscript || !isFinal || !text.trim()) return;
        const segmentId = attributes["lk.segment_id"] || `${participantIdentity}-${Date.now()}`;
        onSegment({ id: segmentId, speaker: participantIdentity, text: text.trim() });
      } catch (error) {
        console.error("Could not read MeetMind transcript stream:", error);
      }
    });
    return () => room.unregisterTextStreamHandler("lk.transcription");
  }, [room, onSegment]);
  return null;
}

function TranscriptWorkspace({ roomName }: { roomName: string }) {
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [notes, setNotes] = useState<MeetingNotes | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [savedMeeting, setSavedMeeting] = useState(false);

  const addSegment = useCallback((line: TranscriptLine) => {
    setTranscript((current) => current.some((item) => item.id === line.id) ? current : [...current, line].slice(-300));
  }, []);

  async function generateNotes() {
    if (!transcript.length) return;
    setAnalyzing(true);
    setAnalysisError("");
    try {
      const response = await fetch("/api/meetings/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
        body: JSON.stringify({ roomName, transcript }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not generate meeting notes.");
      setNotes(data.notes);
      setSavedMeeting(Boolean(data.persisted));
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : "Analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <section className="transcript-workspace">
      <TranscriptCapture onSegment={addSegment} />
      <div className="transcript-heading">
        <div><span className="eyebrow">LIVE TRANSCRIPT</span><h3>Conversation</h3></div>
        <span className="transcript-count">{transcript.length} segments</span>
      </div>
      <div className="transcript-feed" aria-live="polite">
        {transcript.length === 0 ? <p className="transcript-empty">Waiting for completed speech segments. Make sure the MeetMind agent worker is running.</p> :
          transcript.map((line) => <article className="transcript-line" key={line.id}><span>{line.speaker}</span><p>{line.text}</p></article>)}
      </div>
      <button className="primary-btn full" disabled={!transcript.length || analyzing} onClick={generateNotes}>
        {analyzing ? <LoaderCircle className="spin" size={17}/> : <FileText size={17}/>}
        {analyzing ? "Generating notes..." : "Generate meeting notes"}
      </button>
      {analysisError && <p className="error-msg">{analysisError}</p>}
      {notes && <div className="meeting-notes">
        <h3><FileText size={17}/> Meeting summary</h3>
        <p className="save-status">{savedMeeting ? "Saved to your MeetMind history." : "Generated for this session. Configure Supabase persistence to save it to your account."}</p>
        <p>{notes.summary}</p>
        {notes.decisions.length > 0 && <><h4>Decisions</h4><ul>{notes.decisions.map((item, index) => <li key={index}>{item}</li>)}</ul></>}
        <h4><ListChecks size={16}/> Action items</h4>
        {notes.actionItems.length ? <ul>{notes.actionItems.map((item, index) => <li key={index}><strong>{item.title}</strong>{item.owner ? ` — ${item.owner}` : ""}{item.dueDate ? ` (due ${item.dueDate})` : ""}</li>)}</ul> : <p>No explicit action items were identified.</p>}
      </div>}
      <p className="transcript-disclaimer">Transcription and AI notes are sent to your configured providers. Get participant consent before transcribing.</p>
    </section>
  );
}

export function LiveRoom({ onClose, accessToken }: { onClose: () => void; accessToken: string }) {
  const [roomName,setRoomName] = useState("neha-product-sync");
  const [identity,setIdentity] = useState("Neha");
  const [token,setToken] = useState("");
  const [serverUrl,setServerUrl] = useState("");
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  async function connect() {
    setLoading(true); setError("");
    try {
      const response=await fetch("/api/livekit/token",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({roomName,identity})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Could not create meeting token.");
      setToken(data.token); setServerUrl(data.url);
    } catch(e) { setError(e instanceof Error?e.message:"Connection failed."); }
    finally { setLoading(false); }
  }
  if(token&&serverUrl) return <div className="room-overlay"><div className="room-window room-window-live"><div className="room-header"><div><span className="eyebrow">LIVE MEETING</span><h2>{roomName}</h2></div><button className="icon-btn" onClick={onClose}><X size={18}/></button></div><LiveKitRoom token={token} serverUrl={serverUrl} connect={true} audio={true} video={false} onDisconnected={()=>{setToken("");setServerUrl("");}}><RoomStatus/><div className="room-center"><div className="room-orb"><Headphones size={34}/></div><h3>You're in the room</h3><p>MeetMind is ready for your conversation.</p><span className="room-note">Transcript segments appear below when the agent is running.</span></div><TranscriptWorkspace roomName={roomName}/><ControlBar controls={{camera:false,screenShare:false,chat:false}}/><RoomAudioRenderer/></LiveKitRoom></div></div>;
  return <div className="room-overlay"><div className="room-window"><div className="room-header"><div><span className="eyebrow">MEETMIND ROOM</span><h2>Start a meeting</h2><p>Connect your microphone to a LiveKit room.</p></div><button className="icon-btn" onClick={onClose}><X size={18}/></button></div><div className="room-form"><label>Meeting room<input value={roomName} onChange={e=>setRoomName(e.target.value)} placeholder="team-sync"/></label><label>Your display name<input value={identity} onChange={e=>setIdentity(e.target.value)} placeholder="Your name"/></label>{error&&<div className="error-msg">{error}</div>}<div className="room-info"><Wifi size={16}/> LiveKit credentials are configured on the server.</div><button className="primary-btn full" disabled={loading||!roomName.trim()||!identity.trim()} onClick={connect}>{loading?<LoaderCircle className="spin" size={17}/>:<Mic size={17}/>} {loading?"Preparing room...":"Join meeting"}</button><button className="cancel-btn" onClick={onClose}>Cancel</button></div></div></div>;
}
