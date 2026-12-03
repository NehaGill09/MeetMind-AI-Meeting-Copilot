"use client";

import { createClient, type SupabaseClient, type User, type Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { AudioLines, LoaderCircle, LockKeyhole, Mail } from "lucide-react";

type AuthValue = { supabase: SupabaseClient | null; user: User | null; session: Session | null };
const AuthContext = createContext<AuthValue>({ supabase: null, user: null, session: null });

export function useMeetMindAuth() {
  return useContext(AuthContext);
}

export function AuthGate({ children }: { children: ReactNode }) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabase = useMemo(() => url && anonKey ? createClient(url, anonKey) : null, [url, anonKey]);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setMessage(error.message);
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    try {
      const result = mode === "signin"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (mode === "signup" && !result.data.session) {
        setMessage("Account created. Check your email to confirm your address, then sign in.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="auth-screen"><div className="auth-card"><LoaderCircle className="spin" size={22}/> Checking your session…</div></div>;
  if (!supabase) return <div className="auth-screen"><div className="auth-card"><div className="auth-brand"><AudioLines/> meetmind</div><h1>Connect your workspace</h1><p>Add your Supabase project URL and anon key to <code>frontend/.env.local</code>, then restart the app to enable secure sign-in and saved meeting history.</p></div></div>;
  if (!session) return <div className="auth-screen"><div className="auth-card"><div className="auth-brand"><AudioLines/> meetmind</div><span className="eyebrow">YOUR PRIVATE MEETING WORKSPACE</span><h1>{mode === "signin" ? "Welcome back" : "Create your account"}</h1><p>Sign in to access your saved meetings, transcripts, and action items.</p><form className="auth-form" onSubmit={submit}><label><Mail size={15}/> Email address<input type="email" autoComplete="email" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com"/></label><label><LockKeyhole size={15}/> Password<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={event=>setPassword(event.target.value)} placeholder="At least 6 characters"/></label>{message && <div className="auth-message">{message}</div>}<button className="primary-btn full" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16}/> : null}{mode === "signin" ? "Sign in" : "Create account"}</button></form><button className="auth-switch" onClick={()=>{setMode(mode === "signin" ? "signup" : "signin");setMessage("");}}>{mode === "signin" ? "New to MeetMind? Create an account" : "Already have an account? Sign in"}</button></div></div>;

  return <AuthContext.Provider value={{ supabase, user: session.user, session }}>{children}</AuthContext.Provider>;
}
