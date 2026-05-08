"""
LoopPrep AI - Sessions Endpoint (Full Implementation)
Session creation, listing, detail, and code submission
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import uuid
from datetime import datetime

from app.db.session import get_db
from app.models.models import (
    InterviewSession, Company, Role,
    InterviewStatus, RoundType, DifficultyLevel, UserProgress
)
from app.api.v1.endpoints.auth import get_current_user
from app.models.models import User
from app.schemas.schemas import (
    SessionCreate, SessionResponse, SessionDetailResponse, CodeSubmission, CodeEvaluationResponse
)
from app.services.ai.interview_engine import AIInterviewEngine

router = APIRouter()


@router.post("/", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    session_data: SessionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new interview session"""
    company = await db.get(Company, session_data.company_id)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    role = await db.get(Role, session_data.role_id)
    if not role or role.company_id != company.id:
        raise HTTPException(status_code=404, detail="Role not found for this company")

    try:
        round_type = RoundType(session_data.round_type)
        difficulty = DifficultyLevel(session_data.difficulty)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    session = InterviewSession(
        user_id=current_user.id,
        company_id=session_data.company_id,
        role_id=session_data.role_id,
        stage_id=session_data.stage_id,
        round_type=round_type,
        difficulty=difficulty,
        status=InterviewStatus.PENDING,
        conversation_history=[],
        ai_context={},
        metadata={},
    )
    db.add(session)

    # Update total sessions in progress
    result = await db.execute(select(UserProgress).where(UserProgress.user_id == current_user.id))
    progress = result.scalar_one_or_none()
    if not progress:
        progress = UserProgress(user_id=current_user.id)
        db.add(progress)
    progress.total_sessions = (progress.total_sessions or 0) + 1

    await db.commit()
    await db.refresh(session)
    return session


@router.get("/", response_model=List[SessionResponse])
async def list_sessions(
    status: Optional[str] = None,
    company_id: Optional[uuid.UUID] = None,
    round_type: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List user's interview sessions with optional filters"""
    query = select(InterviewSession).where(InterviewSession.user_id == current_user.id)
    if status:
        try:
            query = query.where(InterviewSession.status == InterviewStatus(status))
        except ValueError:
            pass
    if company_id:
        query = query.where(InterviewSession.company_id == company_id)
    if round_type:
        try:
            query = query.where(InterviewSession.round_type == RoundType(round_type))
        except ValueError:
            pass
    query = query.order_by(InterviewSession.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{session_id}", response_model=SessionDetailResponse)
async def get_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get session detail with conversation history"""
    result = await db.execute(
        select(InterviewSession).where(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.delete("/{session_id}")
async def abandon_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Abandon an active session"""
    result = await db.execute(
        select(InterviewSession).where(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session.status = InterviewStatus.ABANDONED
    await db.commit()
    return {"message": "Session abandoned"}


@router.post("/{session_id}/evaluate-code", response_model=CodeEvaluationResponse)
async def evaluate_code_http(
    session_id: uuid.UUID,
    submission: CodeSubmission,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Evaluate code submission via HTTP (alternative to WebSocket)"""
    result = await db.execute(
        select(InterviewSession).where(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Load company and role
    company = await db.get(Company, session.company_id)
    role = await db.get(Role, session.role_id)

    engine = AIInterviewEngine(
        company_name=company.name if company else "Company",
        role_title=role.title if role else "Role",
        round_type=session.round_type.value,
        difficulty=session.difficulty.value,
    )
    result_data = await engine.evaluate_code(
        submission.code, submission.language, submission.problem_statement
    )
    return CodeEvaluationResponse(**result_data)
