# MeetMind — AI Meeting Copilot

MeetMind is a real-time meeting assistant starter built with Next.js, LiveKit Agents, OpenAI, and Supabase. It provides a meeting workspace, live-room connection flow, transcript/action-item workspace, and an optional Python voice agent.

> **Status:** Initial implementation committed. Runtime builds and live provider connections have not yet been executed in this environment.

## Features
- Next.js App Router dashboard with responsive meeting workspace.
- LiveKit room connection UI with microphone controls and room status.
- Server-side LiveKit access-token endpoint (credentials remain on the server).
- Python LiveKit Agent using OpenAI's realtime model plugin.
- Meeting notes, transcript and action-item workspace with local demo data.
- Supabase SQL schema for meetings, transcript segments, and action items.
- Environment template and Dockerfile for the web app.

## Architecture
- `frontend/`: Next.js + TypeScript UI and token endpoint.
- `agent/`: Python LiveKit Agents worker.
- `supabase/schema.sql`: optional persistent storage schema.

## Requirements
- Node.js 20+
- Python 3.10+
- LiveKit Cloud project (or self-hosted LiveKit server)
- OpenAI API key
- Optional Supabase project

## Run the web app
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open http://localhost:3000. Set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` in `.env.local` to enable room token generation.

## Run the voice agent
```bash
cd agent
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python agent.py download-files
python agent.py dev
```
Configure `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, and `OPENAI_API_KEY` in `agent/.env`.

## Supabase
Run `supabase/schema.sql` in the Supabase SQL editor, then set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the frontend environment. The current UI uses local demo state; database persistence is the next integration step.

## Security notes
- Never commit `.env.local`, `.env`, API keys, or LiveKit secrets.
- The token endpoint validates room and participant identifiers and signs tokens server-side.
- Obtain consent from everyone before recording or transcribing a meeting. This starter does not silently record.
- Do not use the demo transcript as a real meeting record.

## Current limitations
The UI includes a demo workspace and a LiveKit connection path. A working voice session requires valid provider credentials and a running agent worker. Transcript persistence, speaker diarization, PDF export, and semantic search are planned follow-ups, not claimed as complete in this starter.
