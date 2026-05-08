"""
LoopPrep AI - Admin Endpoint (Full Implementation)
Platform-wide management with RBAC
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update
import uuid

from app.db.session import get_db
from app.models.models import (
    User, Company, Role, InterviewPipeline, InterviewStage,
    InterviewSession, FeedbackReport, UserProgress,
    UserRole, CompanyTier, RoundType, DifficultyLevel, InterviewStatus
)
from app.api.v1.endpoints.auth import require_admin
from pydantic import BaseModel
from datetime import datetime, timedelta

router = APIRouter()


class CompanyCreate(BaseModel):
    name: str
    slug: str
    tier: str
    industry: Optional[str] = None
    headquarters: Optional[str] = None
    website: Optional[str] = None
    description: Optional[str] = None
    difficulty_rating: float = 3.0


class StageCreate(BaseModel):
    name: str
    round_type: str
    order: int
    duration_minutes: int = 60
    description: Optional[str] = None
    tips: Optional[str] = None
    is_eliminatory: bool = True


class PipelineCreate(BaseModel):
    name: str
    stages: List[StageCreate]


class RoleCreate(BaseModel):
    title: str
    slug: str
    level: Optional[str] = None
    description: Optional[str] = None
    required_skills: List[str] = []
    avg_package_lpa: Optional[float] = None
    pipeline: Optional[PipelineCreate] = None


# ─── Platform Stats ───────────────────────────────────────────────────────────

@router.get("/stats")
async def admin_stats(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Platform-wide statistics"""
    total_users = (await db.execute(select(func.count(User.id)))).scalar()
    total_sessions = (await db.execute(select(func.count(InterviewSession.id)))).scalar()
    completed = (await db.execute(
        select(func.count(InterviewSession.id)).where(InterviewSession.status == InterviewStatus.COMPLETED)
    )).scalar()
    total_companies = (await db.execute(select(func.count(Company.id)))).scalar()

    # Users in last 7 days
    week_ago = datetime.utcnow() - timedelta(days=7)
    new_users = (await db.execute(
        select(func.count(User.id)).where(User.created_at >= week_ago)
    )).scalar()

    # Average score
    avg_score = (await db.execute(select(func.avg(FeedbackReport.overall_score)))).scalar()

    return {
        "total_users": total_users,
        "new_users_this_week": new_users,
        "total_sessions": total_sessions,
        "completed_sessions": completed,
        "completion_rate": round(completed / total_sessions * 100, 1) if total_sessions else 0,
        "total_companies": total_companies,
        "avg_platform_score": round(avg_score or 0, 1),
    }


# ─── User Management ─────────────────────────────────────────────────────────

@router.get("/users")
async def list_users(
    skip: int = 0,
    limit: int = 50,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """List all users"""
    result = await db.execute(
        select(User).order_by(User.created_at.desc()).offset(skip).limit(limit)
    )
    users = result.scalars().all()
    return [
        {
            "id": str(u.id),
            "email": u.email,
            "username": u.username,
            "full_name": u.full_name,
            "role": u.role.value,
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat(),
        }
        for u in users
    ]


@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: uuid.UUID,
    role: str,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Update a user's role"""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    try:
        user.role = UserRole(role)
    except ValueError:
        raise HTTPException(status_code=422, detail=f"Invalid role: {role}")
    await db.commit()
    return {"message": f"User {user.email} role updated to {role}"}


@router.put("/users/{user_id}/toggle-active")
async def toggle_user_active(
    user_id: uuid.UUID,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Activate or deactivate a user"""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = not user.is_active
    await db.commit()
    return {"message": f"User {'activated' if user.is_active else 'deactivated'}"}


# ─── Company Management ───────────────────────────────────────────────────────

@router.post("/companies")
async def create_company(
    data: CompanyCreate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Create a new company"""
    # Check duplicate slug
    existing = (await db.execute(select(Company).where(Company.slug == data.slug))).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail="Company slug already exists")
    try:
        tier = CompanyTier(data.tier)
    except ValueError:
        raise HTTPException(status_code=422, detail=f"Invalid tier: {data.tier}")
    company = Company(
        name=data.name, slug=data.slug, tier=tier,
        industry=data.industry, headquarters=data.headquarters,
        website=data.website, description=data.description,
        difficulty_rating=data.difficulty_rating,
    )
    db.add(company)
    await db.commit()
    await db.refresh(company)
    return {"id": str(company.id), "name": company.name, "slug": company.slug}


@router.post("/companies/{company_id}/roles")
async def add_role(
    company_id: uuid.UUID,
    data: RoleCreate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Add a role (with optional pipeline) to a company"""
    company = await db.get(Company, company_id)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    role = Role(
        company_id=company_id,
        title=data.title, slug=data.slug,
        level=data.level, description=data.description,
        required_skills=data.required_skills,
        avg_package_lpa=data.avg_package_lpa,
    )
    db.add(role)
    await db.flush()

    if data.pipeline:
        pipeline = InterviewPipeline(
            role_id=role.id, name=data.pipeline.name, is_default=True,
        )
        db.add(pipeline)
        await db.flush()
        for stage_data in data.pipeline.stages:
            stage = InterviewStage(
                pipeline_id=pipeline.id,
                name=stage_data.name,
                round_type=RoundType(stage_data.round_type),
                order=stage_data.order,
                duration_minutes=stage_data.duration_minutes,
                description=stage_data.description,
                tips=stage_data.tips,
                is_eliminatory=stage_data.is_eliminatory,
            )
            db.add(stage)

    await db.commit()
    return {"message": "Role created", "role_id": str(role.id)}


@router.delete("/companies/{company_id}")
async def delete_company(
    company_id: uuid.UUID,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Delete a company (soft delete)"""
    company = await db.get(Company, company_id)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    company.is_active = False
    await db.commit()
    return {"message": f"Company {company.name} deactivated"}


# ─── Session Monitoring ───────────────────────────────────────────────────────

@router.get("/sessions")
async def admin_sessions(
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Monitor all interview sessions"""
    query = select(InterviewSession)
    if status:
        try:
            query = query.where(InterviewSession.status == InterviewStatus(status))
        except ValueError:
            pass
    query = query.order_by(InterviewSession.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    sessions = result.scalars().all()
    return [
        {
            "id": str(s.id),
            "user_id": str(s.user_id),
            "company_id": str(s.company_id),
            "round_type": s.round_type.value,
            "status": s.status.value,
            "difficulty": s.difficulty.value,
            "created_at": s.created_at.isoformat(),
            "duration_seconds": s.duration_seconds,
        }
        for s in sessions
    ]


@router.post("/reseed")
async def reseed_database(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Re-seed company data (for development)"""
    from app.db.seeder import seed_companies
    # Force reseed by clearing companies
    from sqlalchemy import delete
    await db.execute(delete(Company))
    await db.commit()
    await seed_companies(db)
    return {"message": "Database reseeded successfully"}
