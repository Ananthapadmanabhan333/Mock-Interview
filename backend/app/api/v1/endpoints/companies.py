"""
LoopPrep AI - Companies Endpoint (Full Implementation)
Company listing, detail, roles, and pipeline endpoints
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
import uuid

from app.db.session import get_db
from app.models.models import Company, Role, InterviewPipeline, InterviewStage, User
from app.api.v1.endpoints.auth import get_current_user
from app.schemas.schemas import (
    CompanyResponse, CompanyListItem, RoleResponse, PipelineResponse
)

router = APIRouter()


@router.get("/", response_model=List[CompanyListItem])
async def list_companies(
    tier: Optional[str] = None,
    industry: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
):
    """List all companies with optional filtering. Public endpoint."""
    query = select(Company).where(Company.is_active == True)
    if tier:
        from app.models.models import CompanyTier
        try:
            query = query.where(Company.tier == CompanyTier(tier))
        except ValueError:
            pass
    if industry:
        query = query.where(Company.industry.ilike(f"%{industry}%"))
    if search:
        query = query.where(Company.name.ilike(f"%{search}%"))
    query = query.order_by(Company.difficulty_rating.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    companies = result.scalars().all()

    response = []
    for company in companies:
        role_count_result = await db.execute(
            select(func.count(Role.id)).where(Role.company_id == company.id, Role.is_active == True)
        )
        role_count = role_count_result.scalar() or 0
        response.append(CompanyListItem(
            id=company.id, name=company.name, slug=company.slug,
            logo_url=company.logo_url, industry=company.industry,
            tier=company.tier.value,
            difficulty_rating=company.difficulty_rating,
            role_count=role_count,
        ))
    return response


@router.get("/{slug}", response_model=CompanyResponse)
async def get_company(slug: str, db: AsyncSession = Depends(get_db)):
    """Get company detail with all roles and pipelines. Public endpoint."""
    result = await db.execute(
        select(Company)
        .where(Company.slug == slug, Company.is_active == True)
        .options(
            selectinload(Company.roles).selectinload(Role.interview_pipelines)
            .selectinload(InterviewPipeline.stages)
        )
    )
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail=f"Company '{slug}' not found")
    return company


@router.get("/{slug}/roles", response_model=List[RoleResponse])
async def get_company_roles(slug: str, db: AsyncSession = Depends(get_db)):
    """Get all roles for a company with their pipelines."""
    company_result = await db.execute(
        select(Company).where(Company.slug == slug, Company.is_active == True)
    )
    company = company_result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    result = await db.execute(
        select(Role)
        .where(Role.company_id == company.id, Role.is_active == True)
        .options(
            selectinload(Role.interview_pipelines)
            .selectinload(InterviewPipeline.stages)
        )
    )
    return result.scalars().all()


@router.get("/{company_slug}/roles/{role_slug}/pipeline", response_model=List[PipelineResponse])
async def get_interview_pipeline(
    company_slug: str,
    role_slug: str,
    db: AsyncSession = Depends(get_db),
):
    """Get interview pipeline for a specific company-role combination."""
    company_result = await db.execute(
        select(Company).where(Company.slug == company_slug, Company.is_active == True)
    )
    company = company_result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    role_result = await db.execute(
        select(Role).where(Role.company_id == company.id, Role.slug == role_slug)
    )
    role = role_result.scalar_one_or_none()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    result = await db.execute(
        select(InterviewPipeline)
        .where(InterviewPipeline.role_id == role.id)
        .options(selectinload(InterviewPipeline.stages))
        .order_by(InterviewPipeline.is_default.desc())
    )
    pipelines = result.scalars().all()
    return pipelines


@router.get("/{slug}/culture")
async def get_company_culture(slug: str, db: AsyncSession = Depends(get_db)):
    """Get company culture and interview tips."""
    result = await db.execute(
        select(Company).where(Company.slug == slug, Company.is_active == True)
    )
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return {
        "name": company.name,
        "culture_notes": company.culture_notes,
        "interview_tips": company.interview_tips,
        "website": company.website,
        "difficulty_rating": company.difficulty_rating,
    }
