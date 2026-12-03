import logging
from dotenv import load_dotenv
from livekit import agents
from livekit.agents import Agent, AgentSession
from livekit.plugins import openai, silero

load_dotenv()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("meetmind-agent")


class MeetingCopilot(Agent):
    def __init__(self):
        super().__init__(
            instructions=(
                "You are MeetMind, a concise and thoughtful meeting copilot. "
                "Help participants clarify discussion, recap decisions, and identify action items. "
                "Do not invent meeting facts. If context is missing, say so. "
                "Ask before taking external actions. Be warm, neutral, and brief."
            )
        )


async def entrypoint(ctx: agents.JobContext):
    await ctx.connect()
    session = AgentSession(
        vad=silero.VAD.load(),
        llm=openai.realtime.RealtimeModel(voice="alloy"),
    )

    # AgentSession publishes completed user and agent transcriptions to the
    # lk.transcription text-stream topic by default. The web client consumes
    # that topic and keeps only final segments to avoid interim/final duplicates.
    @session.on("user_input_transcribed")
    def on_user_input_transcribed(event):
        if event.is_final and event.transcript.strip():
            logger.info("Transcript [%s]: %s", event.speaker_id or "participant", event.transcript)

    await session.start(room=ctx.room, agent=MeetingCopilot())
    await session.generate_reply(
        instructions=(
            "Greet the participants, introduce yourself as MeetMind, and explain "
            "that you can help summarize and track follow-ups."
        )
    )


if __name__ == "__main__":
    agents.cli.run_app(agents.WorkerOptions(entrypoint_fnc=entrypoint))
