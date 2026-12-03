import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type TranscriptLine = { id?: string; speaker: string; text: string };
type Notes = {
  summary: string;
  decisions: string[];
  actionItems: { title: string; owner: string | null; dueDate: string | null }[];
};

function cleanString(value: unknown, max = 4000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function persistIfAuthenticated(
  request: NextRequest,
  roomName: string,
  transcript: TranscriptLine[],
  notes: Notes
): Promise<string | null> {
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!match || !supabaseUrl || !anonKey || !serviceKey) return null;

  // Validate the caller's Supabase access token before using the server-only
  // service role key. Never trust a user_id supplied in the request body.
  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${match[1]}` },
    cache: "no-store",
  });
  if (!userResponse.ok) throw new Error("Your Supabase session is invalid or expired.");
  const user = await userResponse.json() as { id?: string };
  if (!user.id) throw new Error("Could not identify the authenticated Supabase user.");

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
  const meetingResponse = await fetch(`${supabaseUrl}/rest/v1/meetings`, {
    method: "POST",
    headers,
    body: JSON.stringify([{
      user_id: user.id,
      title: `Meeting: ${roomName}`,
      room_name: roomName,
      started_at: new Date().toISOString(),
      summary: notes.summary,
    }]),
    cache: "no-store",
  });
  if (!meetingResponse.ok) throw new Error("Could not save the meeting to Supabase.");
  const meetings = await meetingResponse.json() as { id: string }[];
  const meetingId = meetings[0]?.id;
  if (!meetingId) throw new Error("Supabase did not return the saved meeting ID.");

  const segmentRows = transcript.map((line) => ({
    meeting_id: meetingId,
    speaker: line.speaker,
    content: line.text,
  }));
  if (segmentRows.length) {
    const response = await fetch(`${supabaseUrl}/rest/v1/transcript_segments`, {
      method: "POST", headers, body: JSON.stringify(segmentRows), cache: "no-store",
    });
    if (!response.ok) throw new Error("Meeting saved, but transcript persistence failed.");
  }

  const actionRows = notes.actionItems.map((item) => ({
    meeting_id: meetingId,
    title: item.title,
    owner: item.owner,
    due_date: item.dueDate,
  }));
  if (actionRows.length) {
    const response = await fetch(`${supabaseUrl}/rest/v1/action_items`, {
      method: "POST", headers, body: JSON.stringify(actionRows), cache: "no-store",
    });
    if (!response.ok) throw new Error("Meeting saved, but action-item persistence failed.");
  }
  return meetingId;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const roomName = cleanString(body.roomName, 64);
    const transcript = Array.isArray(body.transcript) ? body.transcript as TranscriptLine[] : [];
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(roomName)) {
      return NextResponse.json({ error: "A valid meeting room name is required." }, { status: 400 });
    }
    if (!transcript.length || transcript.length > 300) {
      return NextResponse.json({ error: "Provide between 1 and 300 transcript segments." }, { status: 400 });
    }
    const safeTranscript = transcript.map((line) => ({
      speaker: cleanString(line?.speaker, 80) || "Participant",
      text: cleanString(line?.text, 3000),
    })).filter((line) => line.text);
    if (!safeTranscript.length) {
      return NextResponse.json({ error: "Transcript segments cannot be empty." }, { status: 400 });
    }
    const transcriptText = safeTranscript.map((line) => `${line.speaker}: ${line.text}`).join("\n").slice(0, 60000);
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Add OPENAI_API_KEY to the frontend environment to generate meeting notes." }, { status: 503 });

    const completion = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_SUMMARY_MODEL || "gpt-4o-mini",
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: "You create faithful meeting notes from transcripts. Never invent facts, owners, dates, or decisions. Return JSON only with keys summary (string), decisions (string array), actionItems (array of objects with title, owner, dueDate; use null when unknown). If the transcript does not support an item, omit it.",
          },
          { role: "user", content: `Create concise notes for this meeting transcript.\n\n${transcriptText}` },
        ],
      }),
      cache: "no-store",
    });
    const result = await completion.json();
    if (!completion.ok) {
      return NextResponse.json({ error: result.error?.message || "OpenAI could not analyze this transcript." }, { status: 502 });
    }
    const raw = result.choices?.[0]?.message?.content;
    if (typeof raw !== "string") throw new Error("OpenAI returned an empty notes response.");
    const parsed = JSON.parse(raw);
    const notes: Notes = {
      summary: cleanString(parsed.summary, 5000),
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions.map((item: unknown) => cleanString(item, 500)).filter(Boolean).slice(0, 30) : [],
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems.slice(0, 50).map((item: Record<string, unknown>) => ({
        title: cleanString(item.title, 500),
        owner: cleanString(item.owner, 120) || null,
        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(cleanString(item.dueDate, 10)) ? cleanString(item.dueDate, 10) : null,
      })).filter((item: Notes["actionItems"][number]) => item.title) : [],
    };
    if (!notes.summary) throw new Error("The model did not return a meeting summary.");

    const meetingId = await persistIfAuthenticated(request, roomName, safeTranscript, notes);
    return NextResponse.json({ notes, persisted: Boolean(meetingId), meetingId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Meeting analysis failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
