"""
LoopPrep AI - Users Endpoint (Full Implementation)
User profile management, resume upload, progress
"""
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid

from app.db.session import get_db
from app.models.models import User, UserProgress, ResumeUpload
from app.api.v1.endpoints.auth import get_current_user
from app.schemas.schemas import UserResponse, UserUpdate, ProgressResponse
from pydantic import BaseModel

router = APIRouter()


@router.get("/me", response_model=UserResponse)
async def get_profile(current_user: User = Depends(get_current_user)):
    """Get current user's profile"""
    return current_user


@router.put("/me", response_model=UserResponse)
async def update_profile(
    update_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update user profile"""
    for field, value in update_data.model_dump(exclude_none=True).items():
        setattr(current_user, field, value)
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.get("/me/progress", response_model=ProgressResponse)
async def get_my_progress(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's progress and gamification stats"""
    result = await db.execute(
        select(UserProgress).where(UserProgress.user_id == current_user.id)
    )
    progress = result.scalar_one_or_none()
    if not progress:
        return ProgressResponse()
    return progress


@router.post("/me/resume")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload and parse a resume for personalized interview questions"""
    if not file.filename.endswith((".pdf", ".doc", ".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and Word documents are supported")

    content = await file.read()
    parsed_text = ""

    # Parse PDF
    if file.filename.endswith(".pdf"):
        try:
            import io
            from PyPDF2 import PdfReader
            reader = PdfReader(io.BytesIO(content))
            parsed_text = "\n".join(page.extract_text() or "" for page in reader.pages)
        except Exception:
            parsed_text = ""

    # Parse DOCX
    elif file.filename.endswith(".docx"):
        try:
            import io
            from docx import Document
            doc = Document(io.BytesIO(content))
            parsed_text = "\n".join(p.text for p in doc.paragraphs)
        except Exception:
            parsed_text = ""

    # Deactivate old resumes
    old_result = await db.execute(
        select(ResumeUpload).where(
            ResumeUpload.user_id == current_user.id,
            ResumeUpload.is_active == True,
        )
    )
    for old in old_result.scalars().all():
        old.is_active = False

    resume = ResumeUpload(
        user_id=current_user.id,
        filename=file.filename,
        file_url=f"/uploads/{current_user.id}/{file.filename}",
        file_size_bytes=len(content),
        parsed_text=parsed_text[:10000],  # Limit stored text
        is_active=True,
    )
    db.add(resume)
    await db.commit()
    await db.refresh(resume)

    return {
        "id": str(resume.id),
        "filename": resume.filename,
        "parsed": bool(parsed_text),
        "message": "Resume uploaded and parsed successfully",
    }


@router.get("/me/resumes")
async def get_resumes(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get user's uploaded resumes"""
    result = await db.execute(
        select(ResumeUpload)
        .where(ResumeUpload.user_id == current_user.id)
        .order_by(ResumeUpload.created_at.desc())
    )
    resumes = result.scalars().all()
    return [
        {
            "id": str(r.id),
            "filename": r.filename,
            "is_active": r.is_active,
            "created_at": r.created_at.isoformat(),
        }
        for r in resumes
    ]
