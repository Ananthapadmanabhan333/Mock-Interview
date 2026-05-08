"""
LoopPrep AI - Analytics, Feedback & Dashboard (Full Implementation)
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import uuid
from datetime import datetime, timedelta

from app.db.session import get_db
from app.models.models import (
    FeedbackReport, UserProgress, AnalyticsEvent,
    InterviewSession, InterviewStatus, Company, Role
)
from app.api.v1.endpoints.auth import get_current_user
from app.models.models import User
from app.schemas.schemas import FeedbackResponse, ProgressResponse

router = APIRouter()


@router.get("/feedback/{session_id}", response_model=FeedbackResponse)
async def get_session_feedback(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get feedback report for a completed session"""
    result = await db.execute(
        select(FeedbackReport).where(
            FeedbackReport.session_id == session_id,
            FeedbackReport.user_id == current_user.id,
        )
    )
    feedback = result.scalar_one_or_none()
    if not feedback:
        raise HTTPException(status_code=404, detail="Feedback not found. Ensure the session is completed.")
    return feedback


@router.get("/feedback", response_model=List[FeedbackResponse])
async def list_feedbacks(
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all feedback reports for current user"""
    result = await db.execute(
        select(FeedbackReport)
        .where(FeedbackReport.user_id == current_user.id)
        .order_by(FeedbackReport.created_at.desc())
        .offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.get("/progress", response_model=ProgressResponse)
async def get_user_progress(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get user's overall progress and gamification stats"""
    result = await db.execute(
        select(UserProgress).where(UserProgress.user_id == current_user.id)
    )
    progress = result.scalar_one_or_none()
    if not progress:
        return ProgressResponse()
    return progress


@router.get("/dashboard-stats")
async def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Comprehensive dashboard stats including session counts, score trends, and progress"""
    # Session stats by status
    status_result = await db.execute(
        select(InterviewSession.status, func.count(InterviewSession.id))
        .where(InterviewSession.user_id == current_user.id)
        .group_by(InterviewSession.status)
    )
    session_stats = {row[0].value: row[1] for row in status_result.all()}

    # Score trend (last 15 feedback reports)
    feedback_result = await db.execute(
        select(FeedbackReport)
        .where(FeedbackReport.user_id == current_user.id)
        .order_by(FeedbackReport.created_at.asc())
        .limit(15)
    )
    feedbacks = feedback_result.scalars().all()
    score_trend = [
        {
            "date": f.created_at.isoformat(),
            "overall": round(f.overall_score or 0, 1),
            "technical": round(f.technical_score or 0, 1),
            "communication": round(f.communication_score or 0, 1),
        }
        for f in feedbacks
    ]

    # Round type breakdown
    round_result = await db.execute(
        select(InterviewSession.round_type, func.count(InterviewSession.id))
        .where(
            InterviewSession.user_id == current_user.id,
            InterviewSession.status == InterviewStatus.COMPLETED,
        )
        .group_by(InterviewSession.round_type)
    )
    round_breakdown = {row[0].value: row[1] for row in round_result.all()}

    # Recent completed sessions with company info
    recent_result = await db.execute(
        select(InterviewSession)
        .where(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.desc())
        .limit(5)
    )
    recent_sessions = recent_result.scalars().all()
    recent_sessions_data = []
    for s in recent_sessions:
        company = await db.get(Company, s.company_id)
        role = await db.get(Role, s.role_id)
        recent_sessions_data.append({
            "id": str(s.id),
            "company_name": company.name if company else "Unknown",
            "role_title": role.title if role else "Unknown",
            "round_type": s.round_type.value,
            "status": s.status.value,
            "difficulty": s.difficulty.value,
            "created_at": s.created_at.isoformat(),
            "duration_seconds": s.duration_seconds,
        })

    # Progress
    progress_result = await db.execute(
        select(UserProgress).where(UserProgress.user_id == current_user.id)
    )
    progress = progress_result.scalar_one_or_none()

    return {
        "session_stats": session_stats,
        "score_trend": score_trend,
        "round_breakdown": round_breakdown,
        "recent_sessions": recent_sessions_data,
        "progress": {
            "total_sessions": progress.total_sessions if progress else 0,
            "completed_sessions": progress.completed_sessions if progress else 0,
            "avg_score": round(progress.avg_overall_score or 0, 1) if progress else 0,
            "avg_technical": round(progress.avg_technical_score or 0, 1) if progress else 0,
            "avg_communication": round(progress.avg_communication_score or 0, 1) if progress else 0,
            "streak": progress.interview_streak if progress else 0,
            "level": progress.level if progress else 1,
            "total_xp": progress.total_xp if progress else 0,
            "weak_topics": (progress.weak_topics or []) if progress else [],
            "strong_topics": (progress.strong_topics or []) if progress else [],
            "badges": (progress.badges or []) if progress else [],
            "company_readiness": (progress.company_readiness or {}) if progress else {},
        },
    }


@router.get("/weekly-report")
async def get_weekly_report(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Weekly performance summary"""
    week_ago = datetime.utcnow() - timedelta(days=7)
    result = await db.execute(
        select(FeedbackReport)
        .where(
            FeedbackReport.user_id == current_user.id,
            FeedbackReport.created_at >= week_ago,
        )
    )
    feedbacks = result.scalars().all()
    if not feedbacks:
        return {"message": "No sessions this week", "sessions": 0}

    avg_overall = sum(f.overall_score or 0 for f in feedbacks) / len(feedbacks)
    verdicts = [f.ai_verdict for f in feedbacks if f.ai_verdict]
    hire_count = verdicts.count("hire")

    return {
        "sessions_this_week": len(feedbacks),
        "avg_score": round(avg_overall, 1),
        "hire_verdicts": hire_count,
        "hire_rate": round(hire_count / len(feedbacks) * 100, 1) if feedbacks else 0,
        "sessions": [
            {"date": f.created_at.isoformat(), "score": f.overall_score, "verdict": f.ai_verdict}
            for f in feedbacks
        ],
    }


@router.post("/events")
async def track_event(
    event_type: str,
    event_data: dict = {},
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Track analytics events"""
    event = AnalyticsEvent(
        user_id=current_user.id,
        event_type=event_type,
        event_data=event_data,
    )
    db.add(event)
    await db.commit()
    return {"message": "Event tracked"}
