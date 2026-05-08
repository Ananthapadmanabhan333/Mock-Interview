"""
LoopPrep AI - Questions Endpoint (Full Implementation)
Question bank management with AI generation and search
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import uuid

from app.db.session import get_db
from app.models.models import Question, Company, RoundType, DifficultyLevel, User
from app.api.v1.endpoints.auth import get_current_user, require_admin
from app.schemas.schemas import QuestionCreate, QuestionResponse
from pydantic import BaseModel

router = APIRouter()


class GenerateQuestionsRequest(BaseModel):
    company_slug: Optional[str] = None
    round_type: str
    difficulty: str = "medium"
    count: int = 5
    context: Optional[str] = None


@router.get("/", response_model=List[QuestionResponse])
async def list_questions(
    round_type: Optional[str] = None,
    difficulty: Optional[str] = None,
    company_id: Optional[uuid.UUID] = None,
    tags: Optional[str] = Query(None, description="Comma-separated tags"),
    skip: int = 0,
    limit: int = Query(default=20, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List questions from the question bank"""
    query = select(Question)
    if round_type:
        try:
            query = query.where(Question.round_type == RoundType(round_type))
        except ValueError:
            raise HTTPException(status_code=422, detail=f"Invalid round_type: {round_type}")
    if difficulty:
        try:
            query = query.where(Question.difficulty == DifficultyLevel(difficulty))
        except ValueError:
            pass
    if company_id:
        query = query.where(Question.company_id == company_id)
    query = query.order_by(Question.times_used.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/generate")
async def generate_questions(
    request: GenerateQuestionsRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate AI-powered questions for a specific round type and company"""
    from openai import AsyncOpenAI
    from app.core.config import settings
    import json

    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    company_context = ""
    if request.company_slug:
        result = await db.execute(
            select(Company).where(Company.slug == request.company_slug)
        )
        company = result.scalar_one_or_none()
        if company:
            company_context = f"for {company.name} ({company.tier.value} tier)"

    prompt = (
        f"Generate {request.count} realistic interview questions "
        f"for a {request.round_type.replace('_', ' ')} round "
        f"{company_context} at {request.difficulty} difficulty level.\n\n"
        "Return JSON array: [{\"text\": \"question text\", \"type\": \"type\", "
        "\"expected_duration_mins\": 5, \"tags\": [\"tag1\", \"tag2\"]}]"
    )
    if request.context:
        prompt += f"\n\nAdditional context: {request.context}"

    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.8,
        max_tokens=2000,
        response_format={"type": "json_object"},
    )

    data = json.loads(response.choices[0].message.content)
    questions = data.get("questions", data) if isinstance(data, dict) else data
    if isinstance(questions, dict):
        questions = list(questions.values())[0] if questions else []

    return {"questions": questions, "count": len(questions)}


@router.post("/", response_model=QuestionResponse, status_code=201)
async def create_question(
    question_data: QuestionCreate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: Add a question to the bank"""
    question = Question(
        text=question_data.text,
        round_type=RoundType(question_data.round_type),
        difficulty=DifficultyLevel(question_data.difficulty),
        company_id=question_data.company_id,
        tags=question_data.tags,
        sample_answer=question_data.sample_answer,
    )
    db.add(question)
    await db.commit()
    await db.refresh(question)
    return question


@router.get("/{question_id}", response_model=QuestionResponse)
async def get_question(
    question_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific question"""
    question = await db.get(Question, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return question


@router.get("/random/practice")
async def get_practice_questions(
    round_type: str,
    count: int = Query(default=5, le=20),
    difficulty: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get random questions for practice"""
    query = select(Question).where(Question.round_type == RoundType(round_type))
    if difficulty:
        query = query.where(Question.difficulty == DifficultyLevel(difficulty))
    query = query.order_by(func.random()).limit(count)
    result = await db.execute(query)
    questions = result.scalars().all()
    if len(questions) < count:
        # If DB has fewer questions, generate with AI
        from openai import AsyncOpenAI
        from app.core.config import settings
        import json
        client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        prompt = (
            f"Generate {count - len(questions)} interview questions for a "
            f"{round_type.replace('_', ' ')} round at {difficulty or 'medium'} difficulty. "
            "Return JSON: {\"questions\": [{\"text\": \"...\", \"tags\": [...]}]}"
        )
        resp = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.9, max_tokens=1000, response_format={"type": "json_object"},
        )
        data = json.loads(resp.choices[0].message.content)
        ai_questions = data.get("questions", [])
        return {
            "questions": [{"text": q.text, "tags": q.tags} for q in questions] + ai_questions,
            "source": "db+ai",
        }
    return {
        "questions": [{"text": q.text, "tags": q.tags, "id": str(q.id)} for q in questions],
        "source": "db",
    }
