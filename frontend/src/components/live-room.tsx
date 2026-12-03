"use client";

import { useState } from "react";
import { LiveKitRoom, RoomAudioRenderer, ControlBar, useRoomContext } from "@livekit/components-react";
import { ConnectionState } from "livekit-client";
import { Headphones, Mic, PhoneOff, X, Wifi, LoaderCircle } from "lucide-react";

function RoomStatus() {
  const room = useRoomContext();
  const state = room.state;
  return <div className="room-status"><span className={state===ConnectionState.Connected?"live-dot":"status-dot"}/>{state===ConnectionState.Connected?"Connected to meeting":state}</div>;
}

export function LiveRoom({ onClose }: { onClose: () => void }) {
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
  if(token&&serverUrl) return <div className="room-overlay"><div className="room-window"><div className="room-header"><div><span className="eyebrow">LIVE MEETING</span><h2>{roomName}</h2></div><button className="icon-btn" onClick={onClose}><X size={18}/></button></div><LiveKitRoom token={token} serverUrl={serverUrl} connect={true} audio={true} video={false} onDisconnected={()=>{setToken("");setServerUrl("");}}><RoomStatus/><div className="room-center"><div className="room-orb"><Headphones size={34}/></div><h3>You're in the room</h3><p>MeetMind is ready for your conversation.</p><span className="room-note">The AI agent must be running separately to join and assist.</span></div><ControlBar controls={{camera:false,screenShare:false,chat:false}}/><RoomAudioRenderer/></LiveKitRoom></div></div>;
  return <div className="room-overlay"><div className="room-window"><div className="room-header"><div><span className="eyebrow">MEETMIND ROOM</span><h2>Start a meeting</h2><p>Connect your microphone to a LiveKit room.</p></div><button className="icon-btn" onClick={onClose}><X size={18}/></button></div><div className="room-form"><label>Meeting room<input value={roomName} onChange={e=>setRoomName(e.target.value)} placeholder="team-sync"/></label><label>Your display name<input value={identity} onChange={e=>setIdentity(e.target.value)} placeholder="Your name"/></label>{error&&<div className="error-msg">{error}</div>}<div className="room-info"><Wifi size={16}/> LiveKit credentials are configured on the server.</div><button className="primary-btn full" disabled={loading||!roomName.trim()||!identity.trim()} onClick={connect}>{loading?<LoaderCircle className="spin" size={17}/>:<Mic size={17}/>} {loading?"Preparing room...":"Join meeting"}</button><button className="cancel-btn" onClick={onClose}>Cancel</button></div></div></div>;
}
