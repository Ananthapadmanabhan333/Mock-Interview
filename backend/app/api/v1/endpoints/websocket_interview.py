"""
LoopPrep AI - WebSocket Interview Endpoint (Full Implementation)
Real-time AI interview with streaming, audio, code evaluation, and DB persistence
"""
import json, uuid, base64
from datetime import datetime
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.models.models import (
    InterviewSession, Company, Role, InterviewStatus,
    FeedbackReport, UserProgress
)
from app.services.ai.interview_engine import AIInterviewEngine
from app.core.security import verify_token

router = APIRouter()


class ConnectionManager:
    def __init__(self):
        self.active: dict[str, WebSocket] = {}

    async def connect(self, sid: str, ws: WebSocket):
        await ws.accept()
        self.active[sid] = ws

    def disconnect(self, sid: str):
        self.active.pop(sid, None)

    async def send(self, sid: str, data: dict):
        ws = self.active.get(sid)
        if ws:
            try:
                await ws.send_json(data)
            except Exception:
                pass


manager = ConnectionManager()


async def _save_feedback_to_db(
    session_db: AsyncSession,
    session: InterviewSession,
    feedback: dict,
) -> None:
    """Persist AI feedback to FeedbackReport and update UserProgress"""
    report = FeedbackReport(
        session_id=session.id,
        user_id=session.user_id,
        overall_score=feedback.get("overall_score"),
        technical_score=feedback.get("technical_score"),
        communication_score=feedback.get("communication_score"),
        confidence_score=feedback.get("confidence_score"),
        problem_solving_score=feedback.get("problem_solving_score"),
        behavioral_score=feedback.get("behavioral_score"),
        strengths=feedback.get("strengths", []),
        weaknesses=feedback.get("weaknesses", []),
        improvement_roadmap=feedback.get("improvement_roadmap", []),
        detailed_feedback=feedback.get("detailed_feedback"),
        ai_verdict=feedback.get("ai_verdict"),
        recommended_resources=feedback.get("recommended_resources", []),
    )
    session_db.add(report)

    # Update UserProgress
    result = await session_db.execute(
        select(UserProgress).where(UserProgress.user_id == session.user_id)
    )
    progress = result.scalar_one_or_none()
    if not progress:
        progress = UserProgress(user_id=session.user_id)
        session_db.add(progress)

    progress.completed_sessions = (progress.completed_sessions or 0) + 1
    overall = feedback.get("overall_score", 0)
    tech = feedback.get("technical_score", 0)
    comm = feedback.get("communication_score", 0)

    n = progress.completed_sessions
    progress.avg_overall_score = ((progress.avg_overall_score or 0) * (n - 1) + overall) / n
    progress.avg_technical_score = ((progress.avg_technical_score or 0) * (n - 1) + tech) / n
    progress.avg_communication_score = ((progress.avg_communication_score or 0) * (n - 1) + comm) / n

    # XP reward
    xp_gain = max(10, int((overall or 0) / 2))
    progress.total_xp = (progress.total_xp or 0) + xp_gain
    progress.level = max(1, (progress.total_xp or 0) // 1000 + 1)

    # Streak
    now = datetime.utcnow()
    last = progress.last_session_date
    if last and (now - last).days <= 1:
        progress.interview_streak = (progress.interview_streak or 0) + 1
    elif last and (now - last).days > 1:
        progress.interview_streak = 1
    else:
        progress.interview_streak = 1
    progress.last_session_date = now

    # Weak topics
    weaknesses = feedback.get("weaknesses", [])
    existing_weak = set(progress.weak_topics or [])
    existing_weak.update(weaknesses[:3])
    progress.weak_topics = list(existing_weak)[:20]

    # Strengths
    strengths = feedback.get("strengths", [])
    existing_strong = set(progress.strong_topics or [])
    existing_strong.update(strengths[:3])
    progress.strong_topics = list(existing_strong)[:20]

    # Badges
    badges = list(progress.badges or [])
    if progress.completed_sessions == 1 and "First Interview" not in badges:
        badges.append("First Interview")
    if progress.interview_streak >= 7 and "7-Day Streak" not in badges:
        badges.append("7-Day Streak")
    if progress.avg_overall_score >= 80 and "High Achiever" not in badges:
        badges.append("High Achiever")
    progress.badges = badges

    await session_db.commit()


@router.websocket("/interview/{session_id}")
async def interview_websocket(
    websocket: WebSocket,
    session_id: str,
    token: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    """
    WebSocket real-time AI interview.
    
    Client → Server messages:
      {"type": "message", "content": "candidate response text"}
      {"type": "audio", "content": "<base64 encoded audio bytes>", "mime": "audio/webm"}
      {"type": "code_submit", "code": "...", "language": "python", "problem": "..."}
      {"type": "end"}
    
    Server → Client messages:
      {"type": "ai_message", "content": "..."}
      {"type": "token", "content": "..."}
      {"type": "ai_message_complete", "content": "..."}
      {"type": "transcript", "content": "..."}
      {"type": "code_result", "content": {...}}
      {"type": "generating_feedback"}
      {"type": "feedback", "content": {...}}
      {"type": "error", "content": "..."}
    """
    # Authenticate
    user_id_str = verify_token(token)
    if not user_id_str:
        await websocket.close(code=4001, reason="Unauthorized")
        return

    # Load session
    try:
        sid = uuid.UUID(session_id)
    except ValueError:
        await websocket.close(code=4003, reason="Invalid session ID")
        return

    result = await db.execute(select(InterviewSession).where(InterviewSession.id == sid))
    session = result.scalar_one_or_none()
    if not session or str(session.user_id) != user_id_str:
        await websocket.close(code=4004, reason="Session not found")
        return

    # Load company and role names
    company_result = await db.execute(select(Company).where(Company.id == session.company_id))
    company = company_result.scalar_one_or_none()
    role_result = await db.execute(select(Role).where(Role.id == session.role_id))
    role = role_result.scalar_one_or_none()

    company_name = company.name if company else "the company"
    role_title = role.title if role else "the role"

    await manager.connect(session_id, websocket)

    engine = AIInterviewEngine(
        company_name=company_name,
        role_title=role_title,
        round_type=session.round_type.value,
        difficulty=session.difficulty.value,
        conversation_history=list(session.conversation_history or []),
    )

    try:
        # Update status
        if session.status.value == "pending":
            session.status = InterviewStatus.IN_PROGRESS
            session.started_at = datetime.utcnow()
            await db.commit()

        # Send opening if new session
        if not session.conversation_history:
            opening = await engine.get_opening_message()
            await websocket.send_json({"type": "ai_message", "content": opening})

        # Main message loop
        while True:
            raw = await websocket.receive_json()
            msg_type = raw.get("type")

            if msg_type == "end":
                await websocket.send_json({"type": "generating_feedback"})
                feedback = await engine.generate_feedback()

                # Persist
                session.status = InterviewStatus.COMPLETED
                session.completed_at = datetime.utcnow()
                if session.started_at:
                    session.duration_seconds = int(
                        (session.completed_at - session.started_at).total_seconds()
                    )
                session.conversation_history = engine.conversation_history
                await db.commit()
                await _save_feedback_to_db(db, session, feedback)

                await websocket.send_json({"type": "feedback", "content": feedback})
                break

            elif msg_type == "message":
                content = raw.get("content", "").strip()
                if not content:
                    continue
                full_response = ""
                async for token in engine.respond_streaming(content):
                    full_response += token
                    await websocket.send_json({"type": "token", "content": token})
                await websocket.send_json({"type": "ai_message_complete", "content": full_response})
                # Persist conversation state every turn
                session.conversation_history = engine.conversation_history
                await db.commit()

            elif msg_type == "audio":
                audio_b64 = raw.get("content", "")
                mime = raw.get("mime", "audio/webm")
                try:
                    audio_bytes = base64.b64decode(audio_b64)
                    ext = mime.split("/")[-1].split(";")[0]
                    transcript = await engine.transcribe_audio(audio_bytes, f"audio.{ext}")
                    await websocket.send_json({"type": "transcript", "content": transcript})
                except Exception as e:
                    await websocket.send_json({"type": "error", "content": f"Transcription failed: {e}"})

            elif msg_type == "code_submit":
                code = raw.get("code", "")
                language = raw.get("language", "python")
                problem = raw.get("problem", "")
                try:
                    result_data = await engine.evaluate_code(code, language, problem)
                    await websocket.send_json({"type": "code_result", "content": result_data})
                    # Add to conversation
                    summary = f"[Code submitted in {language}]\nCode:\n```\n{code}\n```"
                    eval_summary = f"[AI Code Evaluation] Score: {result_data.get('overall_score')}/100. {result_data.get('ai_feedback', '')}"
                    engine.conversation_history.append({"role": "user", "content": summary})
                    engine.conversation_history.append({"role": "assistant", "content": eval_summary})
                    session.conversation_history = engine.conversation_history
                    await db.commit()
                except Exception as e:
                    await websocket.send_json({"type": "error", "content": f"Code evaluation failed: {e}"})

            elif msg_type == "tts_request":
                text = raw.get("content", "")
                try:
                    audio_bytes = await engine.text_to_speech(text)
                    audio_b64 = base64.b64encode(audio_bytes).decode()
                    await websocket.send_json({"type": "tts_audio", "content": audio_b64})
                except Exception as e:
                    await websocket.send_json({"type": "error", "content": f"TTS failed: {e}"})

    except WebSocketDisconnect:
        session.conversation_history = engine.conversation_history
        await db.commit()
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "content": str(e)})
        except Exception:
            pass
    finally:
        manager.disconnect(session_id)
