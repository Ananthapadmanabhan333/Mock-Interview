"""
LoopPrep AI - Complete Pydantic Schemas
"""
from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
import uuid
from datetime import datetime


# ─── Auth ─────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    username: str
    full_name: str
    password: str

    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v

    @field_validator("username")
    @classmethod
    def validate_username(cls, v):
        if len(v) < 3:
            raise ValueError("Username too short")
        return v.lower()


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    bio: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    target_companies: Optional[List[str]] = None
    target_roles: Optional[List[str]] = None


class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    username: str
    full_name: str
    role: str
    is_active: bool
    is_verified: bool
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    created_at: datetime
    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    user: UserResponse


class TokenRefresh(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


# ─── Company / Role / Pipeline ────────────────────────────────────────────────

class StageResponse(BaseModel):
    id: uuid.UUID
    name: str
    round_type: str
    order: int
    duration_minutes: int
    description: Optional[str] = None
    tips: Optional[str] = None
    evaluation_criteria: List = []
    is_eliminatory: bool
    model_config = {"from_attributes": True}


class PipelineResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str] = None
    stages: List[StageResponse] = []
    model_config = {"from_attributes": True}


class RoleResponse(BaseModel):
    id: uuid.UUID
    title: str
    slug: str
    level: Optional[str] = None
    description: Optional[str] = None
    required_skills: List = []
    preferred_skills: List = []
    avg_package_lpa: Optional[float] = None
    pipelines: List[PipelineResponse] = []
    model_config = {"from_attributes": True}


class CompanyResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    logo_url: Optional[str] = None
    description: Optional[str] = None
    industry: Optional[str] = None
    tier: str
    headquarters: Optional[str] = None
    website: Optional[str] = None
    difficulty_rating: float
    roles: List[RoleResponse] = []
    model_config = {"from_attributes": True}


class CompanyListItem(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    logo_url: Optional[str] = None
    industry: Optional[str] = None
    tier: str
    difficulty_rating: float
    role_count: int = 0
    model_config = {"from_attributes": True}


# ─── Sessions ─────────────────────────────────────────────────────────────────

class SessionCreate(BaseModel):
    company_id: uuid.UUID
    role_id: uuid.UUID
    round_type: str
    stage_id: Optional[uuid.UUID] = None
    difficulty: str = "medium"


class SessionResponse(BaseModel):
    id: uuid.UUID
    company_id: uuid.UUID
    role_id: uuid.UUID
    round_type: str
    difficulty: str
    status: str
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    created_at: datetime
    model_config = {"from_attributes": True}


class SessionDetailResponse(SessionResponse):
    conversation_history: List = []
    ai_context: dict = {}


# ─── Feedback ─────────────────────────────────────────────────────────────────

class ImprovementItem(BaseModel):
    area: str
    action: str
    resources: List[str] = []


class FeedbackResponse(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    overall_score: Optional[float] = None
    technical_score: Optional[float] = None
    communication_score: Optional[float] = None
    confidence_score: Optional[float] = None
    problem_solving_score: Optional[float] = None
    behavioral_score: Optional[float] = None
    strengths: List = []
    weaknesses: List = []
    improvement_roadmap: List = []
    detailed_feedback: Optional[str] = None
    ai_verdict: Optional[str] = None
    recommended_resources: List = []
    created_at: datetime
    model_config = {"from_attributes": True}


# ─── Questions ────────────────────────────────────────────────────────────────

class QuestionCreate(BaseModel):
    text: str
    round_type: str
    difficulty: str = "medium"
    company_id: Optional[uuid.UUID] = None
    tags: List[str] = []
    sample_answer: Optional[str] = None


class QuestionResponse(BaseModel):
    id: uuid.UUID
    text: str
    round_type: str
    difficulty: str
    tags: List = []
    sample_answer: Optional[str] = None
    times_used: int = 0
    avg_score: Optional[float] = None
    model_config = {"from_attributes": True}


# ─── Analytics / Progress ─────────────────────────────────────────────────────

class ProgressResponse(BaseModel):
    total_sessions: int = 0
    completed_sessions: int = 0
    avg_overall_score: float = 0.0
    avg_technical_score: float = 0.0
    avg_communication_score: float = 0.0
    interview_streak: int = 0
    weak_topics: List = []
    strong_topics: List = []
    company_readiness: dict = {}
    badges: List = []
    total_xp: int = 0
    level: int = 1
    model_config = {"from_attributes": True}


# ─── Code Evaluation ──────────────────────────────────────────────────────────

class CodeSubmission(BaseModel):
    session_id: uuid.UUID
    language: str
    code: str
    problem_statement: str


class CodeEvaluationResponse(BaseModel):
    correctness_score: float
    efficiency_score: float
    code_quality_score: float
    overall_score: float
    time_complexity: str
    space_complexity: str
    bugs_found: List[str]
    improvements: List[str]
    ai_feedback: str
