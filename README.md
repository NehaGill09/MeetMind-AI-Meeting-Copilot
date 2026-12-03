# MeetMind — AI Meeting Copilot

MeetMind is a real-time meeting assistant built with Next.js, LiveKit Agents, OpenAI, and Supabase. It combines a meeting workspace with a voice-agent room, live transcript capture, and AI-generated meeting notes.

> **Implementation status:** The transcript UI, OpenAI notes endpoint, and optional authenticated Supabase persistence are committed. Provider-backed runtime builds and live meeting tests have not yet been executed in this environment.

## Features
- Next.js App Router dashboard with responsive meeting workspace.
- LiveKit room connection UI with microphone controls and room status.
- Server-side LiveKit access-token endpoint (credentials remain on the server).
- Python LiveKit Agent using OpenAI Realtime and Silero VAD.
- LiveKit Agents 1.0 `lk.transcription` text-stream capture in the browser, with final-segment deduplication.
- OpenAI-powered structured meeting summary, decisions, and action-item extraction.
- Supabase email/password sign-in and sign-up screen.
- Authenticated meeting history with saved summaries and action items.
- Supabase persistence for signed-in users: meeting, transcript segments, and action items.
- Supabase schema with row-level security policies.
- Dockerfiles, Docker Compose, GitHub Actions workflow, and architecture notes.

## Architecture
- `frontend/`: Next.js + TypeScript UI, LiveKit token endpoint, and meeting-analysis API.
- `agent/`: Python LiveKit Agents worker.
- `supabase/schema.sql`: meetings, transcript segments, action items, and RLS policies.

## Requirements
- Node.js 20+
- Python 3.10+
- LiveKit Cloud project (or self-hosted LiveKit server)
- OpenAI API key
- Supabase project for authenticated persistence

## Run the web app
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open http://localhost:3000. Set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` to enable room token generation. Set `OPENAI_API_KEY` to enable AI-generated notes.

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

## Supabase persistence
1. Run `supabase/schema.sql` in the Supabase SQL editor.
2. In Supabase Authentication, enable Email provider and configure your site URL and redirect URLs for local and deployed environments.
3. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY` in the frontend environment.
4. Sign up or sign in with email and password. If email confirmation is enabled, confirm the address before signing in. The browser queries meeting history using the user session and Supabase RLS.
5. The analysis endpoint receives the session access token in its `Authorization: Bearer <access-token>` header. It validates that token with Supabase Auth before writing rows with the authenticated user's ID. Never expose the service-role key in browser code.
4. The current room UI does not yet include a sign-in flow or attach a Supabase access token. Without that integration, AI notes are returned to the active browser session but are not persisted. Add Supabase Auth to enable the save path end to end.

## Transcript and analysis flow
1. LiveKit Agents publishes completed user/agent transcript segments to the `lk.transcription` text stream.
2. The room UI receives final segments and displays them live.
3. Selecting **Generate meeting notes** sends the transcript to the server-side analysis route.
4. The route calls OpenAI for a JSON summary, decisions, and action items.
5. If a valid Supabase user access token is supplied, the route persists the meeting and related rows. Otherwise it returns the notes without persistence.

## Security and privacy
- Never commit `.env.local`, `.env`, API keys, or LiveKit secrets.
- The LiveKit token endpoint signs room access tokens server-side.
- The analysis route validates a Supabase user token before using the server-only service-role key.
- Obtain consent from everyone before transcribing a meeting. Transcript text is sent to your configured OpenAI provider.
- Do not use demo dashboard content as a real meeting record.

## Current limitations
- LiveKit, OpenAI, and Supabase credentials are required for provider-backed functionality.
- The room UI currently does not include Supabase sign-in, so its notes are not yet persisted from the UI; the authenticated API save path is ready for a future auth integration.
- Speaker diarization, PDF export, semantic search, and production deployment hardening are not implemented.
- No frontend build, automated test suite, or live meeting has been run as part of these commits.
