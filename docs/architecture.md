# MeetMind architecture

## Request and media flow
1. A participant opens the Next.js app and requests a meeting room token.
2. The Next.js route validates the room and identity, then signs a short-lived LiveKit JWT using server-only credentials.
3. The browser connects to the LiveKit room using LiveKit's WebRTC client components.
4. A separately running LiveKit Agents worker joins the room and starts an OpenAI Realtime voice session.
5. Supabase is the planned persistence layer for meeting metadata, transcript segments, and action items.

## Trust boundaries
- LiveKit API secret and OpenAI API key belong only in the agent/server environment.
- Browser receives a scoped, short-lived room token, never the API secret.
- Supabase row-level security ties meeting records to authenticated user IDs.
- Recording/transcription should be disclosed and consented to by participants.

## Current implementation status
The dashboard, token route, Python agent entrypoint, and SQL schema are committed. The demo meeting content is local sample data. The web UI does not yet persist transcripts to Supabase or automatically extract action items from the live audio stream.
