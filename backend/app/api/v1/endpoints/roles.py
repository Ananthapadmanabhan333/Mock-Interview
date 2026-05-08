"""
LoopPrep AI - Roles Endpoint (Full Implementation)
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import uuid

from app.db.session import get_db
from app.models.models import Role, InterviewPipeline, InterviewStage, Company, User
from app.api.v1.endpoints.auth import get_current_user
from app.schemas.schemas import RoleResponse

router = APIRouter()


@router.get("/", response_model=List[RoleResponse])
async def list_roles(
    company_id: Optional[uuid.UUID] = None,
    level: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List roles with optional filtering"""
    query = (
        select(Role)
        .where(Role.is_active == True)
        .options(
            selectinload(Role.interview_pipelines)
            .selectinload(InterviewPipeline.stages)
        )
    )
    if company_id:
        query = query.where(Role.company_id == company_id)
    if level:
        query = query.where(Role.level == level)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{role_id}", response_model=RoleResponse)
async def get_role(
    role_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific role with its interview pipeline"""
    result = await db.execute(
        select(Role)
        .where(Role.id == role_id)
        .options(
            selectinload(Role.interview_pipelines)
            .selectinload(InterviewPipeline.stages)
        )
    )
    role = result.scalar_one_or_none()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    return role
