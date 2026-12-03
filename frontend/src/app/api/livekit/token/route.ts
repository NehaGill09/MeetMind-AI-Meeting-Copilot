import { AccessToken } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const roomName = typeof body.roomName === "string" ? body.roomName.trim() : "";
    const identity = typeof body.identity === "string" ? body.identity.trim() : "";
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(roomName)) {
      return NextResponse.json({ error: "Room name must be 3–64 characters (letters, numbers, _ or -)." }, { status: 400 });
    }
    if (!/^[a-zA-Z0-9_-]{2,48}$/.test(identity)) {
      return NextResponse.json({ error: "Display name must be 2–48 characters (letters, numbers, _ or -)." }, { status: 400 });
    }
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const url = process.env.LIVEKIT_URL;
    if (!apiKey || !apiSecret || !url) {
      return NextResponse.json({ error: "LiveKit is not configured yet. Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET to frontend/.env.local." }, { status: 503 });
    }
    const token = new AccessToken(apiKey, apiSecret, { identity, ttl: "2h" });
    token.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true });
    return NextResponse.json({ token: await token.toJwt(), url });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}
