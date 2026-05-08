"""
LoopPrep AI - Feedback Endpoint (Full Implementation)
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid

from app.db.session import get_db
from app.models.models import FeedbackReport, InterviewSession, Company, Role, User
from app.api.v1.endpoints.auth import get_current_user
from app.schemas.schemas import FeedbackResponse

router = APIRouter()


@router.get("/", response_model=List[FeedbackResponse])
async def list_feedbacks(
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all feedback reports for the current user"""
    result = await db.execute(
        select(FeedbackReport)
        .where(FeedbackReport.user_id == current_user.id)
        .order_by(FeedbackReport.created_at.desc())
        .offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.get("/{feedback_id}", response_model=FeedbackResponse)
async def get_feedback(
    feedback_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific feedback report with enriched session data"""
    result = await db.execute(
        select(FeedbackReport).where(
            FeedbackReport.id == feedback_id,
            FeedbackReport.user_id == current_user.id,
        )
    )
    feedback = result.scalar_one_or_none()
    if not feedback:
        raise HTTPException(status_code=404, detail="Feedback not found")
    return feedback


@router.get("/session/{session_id}", response_model=FeedbackResponse)
async def get_feedback_by_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get feedback for a specific session"""
    result = await db.execute(
        select(FeedbackReport).where(
            FeedbackReport.session_id == session_id,
            FeedbackReport.user_id == current_user.id,
        )
    )
    feedback = result.scalar_one_or_none()
    if not feedback:
        raise HTTPException(status_code=404, detail="No feedback for this session yet. Complete the interview first.")
    return feedback


@router.get("/session/{session_id}/detailed")
async def get_detailed_feedback(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get enriched feedback with session and company metadata"""
    feedback_result = await db.execute(
        select(FeedbackReport).where(
            FeedbackReport.session_id == session_id,
            FeedbackReport.user_id == current_user.id,
        )
    )
    feedback = feedback_result.scalar_one_or_none()
    if not feedback:
        raise HTTPException(status_code=404, detail="Feedback not found")

    session_result = await db.execute(
        select(InterviewSession).where(InterviewSession.id == session_id)
    )
    session = session_result.scalar_one_or_none()

    company = await db.get(Company, session.company_id) if session else None
    role = await db.get(Role, session.role_id) if session else None

    return {
        "feedback": {
            "id": str(feedback.id),
            "overall_score": feedback.overall_score,
            "technical_score": feedback.technical_score,
            "communication_score": feedback.communication_score,
            "confidence_score": feedback.confidence_score,
            "problem_solving_score": feedback.problem_solving_score,
            "behavioral_score": feedback.behavioral_score,
            "ai_verdict": feedback.ai_verdict,
            "strengths": feedback.strengths,
            "weaknesses": feedback.weaknesses,
            "improvement_roadmap": feedback.improvement_roadmap,
            "detailed_feedback": feedback.detailed_feedback,
            "recommended_resources": feedback.recommended_resources,
            "created_at": feedback.created_at.isoformat(),
        },
        "session": {
            "id": str(session.id),
            "round_type": session.round_type.value,
            "difficulty": session.difficulty.value,
            "duration_seconds": session.duration_seconds,
            "started_at": session.started_at.isoformat() if session.started_at else None,
            "completed_at": session.completed_at.isoformat() if session.completed_at else None,
        } if session else None,
        "company": {"name": company.name, "slug": company.slug} if company else None,
        "role": {"title": role.title, "level": role.level} if role else None,
    }
