"""
LoopPrep AI - SQLAlchemy Database Models
Complete schema for all application entities
"""
from datetime import datetime
from typing import Optional, List
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text,
    ForeignKey, Enum, JSON, UniqueConstraint, Index
)
from sqlalchemy.orm import relationship, DeclarativeBase
from sqlalchemy.dialects.postgresql import UUID, ARRAY
import uuid
import enum


class Base(DeclarativeBase):
    pass


# ─── Enumerations ─────────────────────────────────────────────────────────────

class UserRole(str, enum.Enum):
    USER = "user"
    PREMIUM = "premium"
    ADMIN = "admin"


class InterviewStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    ABANDONED = "abandoned"


class DifficultyLevel(str, enum.Enum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"
    EXPERT = "expert"


class RoundType(str, enum.Enum):
    RESUME_SCREENING = "resume_screening"
    ONLINE_ASSESSMENT = "online_assessment"
    DSA_CODING = "dsa_coding"
    LOW_LEVEL_DESIGN = "low_level_design"
    HIGH_LEVEL_DESIGN = "high_level_design"
    BEHAVIORAL = "behavioral"
    PROJECT_DEEP_DIVE = "project_deep_dive"
    LEADERSHIP_PRINCIPLES = "leadership_principles"
    HR = "hr"
    CASE_STUDY = "case_study"
    GROUP_DISCUSSION = "group_discussion"
    BAR_RAISER = "bar_raiser"
    HIRING_COMMITTEE = "hiring_committee"


class CompanyTier(str, enum.Enum):
    FAANG = "faang"
    TIER1 = "tier1"
    TIER2 = "tier2"
    SERVICE = "service"
    CONSULTING = "consulting"
    FINANCE = "finance"
    STARTUP = "startup"


# ─── User Models ──────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    hashed_password = Column(String(255), nullable=True)  # nullable for OAuth
    role = Column(Enum(UserRole), default=UserRole.USER, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    avatar_url = Column(String(500), nullable=True)
    bio = Column(Text, nullable=True)
    linkedin_url = Column(String(500), nullable=True)
    github_url = Column(String(500), nullable=True)
    target_companies = Column(JSON, default=list)  # List of company IDs
    target_roles = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login_at = Column(DateTime, nullable=True)

    # OAuth
    google_id = Column(String(255), nullable=True, unique=True)
    github_id = Column(String(255), nullable=True, unique=True)

    # Relationships
    sessions = relationship("InterviewSession", back_populates="user", cascade="all, delete-orphan")
    feedbacks = relationship("FeedbackReport", back_populates="user", cascade="all, delete-orphan")
    progress = relationship("UserProgress", back_populates="user", uselist=False, cascade="all, delete-orphan")
    resumes = relationship("ResumeUpload", back_populates="user", cascade="all, delete-orphan")
    analytics = relationship("AnalyticsEvent", back_populates="user", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_users_email_active", "email", "is_active"),
    )


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String(255), unique=True, nullable=False, index=True)
    expires_at = Column(DateTime, nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


# ─── Company & Role Models ────────────────────────────────────────────────────

class Company(Base):
    __tablename__ = "companies"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), unique=True, nullable=False, index=True)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    logo_url = Column(String(500), nullable=True)
    description = Column(Text, nullable=True)
    industry = Column(String(100), nullable=True)
    tier = Column(Enum(CompanyTier), nullable=False)
    headquarters = Column(String(255), nullable=True)
    website = Column(String(500), nullable=True)
    culture_notes = Column(Text, nullable=True)
    interview_tips = Column(Text, nullable=True)
    difficulty_rating = Column(Float, default=3.0)
    is_active = Column(Boolean, default=True)
    metadata = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    roles = relationship("Role", back_populates="company", cascade="all, delete-orphan")
    sessions = relationship("InterviewSession", back_populates="company")


class Role(Base):
    __tablename__ = "roles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    company_id = Column(UUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    slug = Column(String(100), nullable=False)
    level = Column(String(100), nullable=True)  # e.g., "SDE-1", "L4", "Intern"
    description = Column(Text, nullable=True)
    required_skills = Column(JSON, default=list)
    preferred_skills = Column(JSON, default=list)
    avg_package_lpa = Column(Float, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    company = relationship("Company", back_populates="roles")
    interview_pipelines = relationship("InterviewPipeline", back_populates="role", cascade="all, delete-orphan")
    sessions = relationship("InterviewSession", back_populates="role")

    __table_args__ = (UniqueConstraint("company_id", "slug", name="uq_role_company_slug"),)


class InterviewPipeline(Base):
    __tablename__ = "interview_pipelines"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    role_id = Column(UUID(as_uuid=True), ForeignKey("roles.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    is_default = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    role = relationship("Role", back_populates="interview_pipelines")
    stages = relationship("InterviewStage", back_populates="pipeline", order_by="InterviewStage.order", cascade="all, delete-orphan")


class InterviewStage(Base):
    __tablename__ = "interview_stages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pipeline_id = Column(UUID(as_uuid=True), ForeignKey("interview_pipelines.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    round_type = Column(Enum(RoundType), nullable=False)
    order = Column(Integer, nullable=False)
    duration_minutes = Column(Integer, default=60)
    description = Column(Text, nullable=True)
    tips = Column(Text, nullable=True)
    evaluation_criteria = Column(JSON, default=list)
    is_eliminatory = Column(Boolean, default=True)

    pipeline = relationship("InterviewPipeline", back_populates="stages")


# ─── Interview Session Models ─────────────────────────────────────────────────

class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    company_id = Column(UUID(as_uuid=True), ForeignKey("companies.id"), nullable=False)
    role_id = Column(UUID(as_uuid=True), ForeignKey("roles.id"), nullable=False)
    stage_id = Column(UUID(as_uuid=True), ForeignKey("interview_stages.id"), nullable=True)
    status = Column(Enum(InterviewStatus), default=InterviewStatus.PENDING)
    round_type = Column(Enum(RoundType), nullable=False)
    difficulty = Column(Enum(DifficultyLevel), default=DifficultyLevel.MEDIUM)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, nullable=True)
    conversation_history = Column(JSON, default=list)  # Full chat history
    ai_context = Column(JSON, default=dict)  # AI session context
    metadata = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="sessions")
    company = relationship("Company", back_populates="sessions")
    role = relationship("Role", back_populates="sessions")
    questions = relationship("SessionQuestion", back_populates="session", cascade="all, delete-orphan")
    feedback = relationship("FeedbackReport", back_populates="session", uselist=False)


class SessionQuestion(Base):
    __tablename__ = "session_questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False)
    question_text = Column(Text, nullable=False)
    question_type = Column(String(100), nullable=True)
    user_response = Column(Text, nullable=True)
    ai_evaluation = Column(JSON, nullable=True)  # Score, feedback per question
    time_taken_seconds = Column(Integer, nullable=True)
    order = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    session = relationship("InterviewSession", back_populates="questions")


# ─── Question Bank ────────────────────────────────────────────────────────────

class Question(Base):
    __tablename__ = "questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    text = Column(Text, nullable=False)
    round_type = Column(Enum(RoundType), nullable=False)
    difficulty = Column(Enum(DifficultyLevel), default=DifficultyLevel.MEDIUM)
    company_id = Column(UUID(as_uuid=True), ForeignKey("companies.id"), nullable=True)  # null = generic
    tags = Column(JSON, default=list)
    sample_answer = Column(Text, nullable=True)
    evaluation_rubric = Column(JSON, nullable=True)
    source = Column(String(255), nullable=True)
    embedding_id = Column(String(255), nullable=True)  # Vector DB reference
    times_used = Column(Integer, default=0)
    avg_score = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# ─── Feedback & Analytics ─────────────────────────────────────────────────────

class FeedbackReport(Base):
    __tablename__ = "feedback_reports"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    overall_score = Column(Float, nullable=True)
    technical_score = Column(Float, nullable=True)
    communication_score = Column(Float, nullable=True)
    confidence_score = Column(Float, nullable=True)
    problem_solving_score = Column(Float, nullable=True)
    behavioral_score = Column(Float, nullable=True)
    strengths = Column(JSON, default=list)
    weaknesses = Column(JSON, default=list)
    improvement_roadmap = Column(JSON, default=list)
    detailed_feedback = Column(Text, nullable=True)
    ai_verdict = Column(String(50), nullable=True)  # "hire", "no_hire", "borderline"
    recommended_resources = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)

    session = relationship("InterviewSession", back_populates="feedback")
    user = relationship("User", back_populates="feedbacks")


class UserProgress(Base):
    __tablename__ = "user_progress"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    total_sessions = Column(Integer, default=0)
    completed_sessions = Column(Integer, default=0)
    avg_overall_score = Column(Float, default=0.0)
    avg_technical_score = Column(Float, default=0.0)
    avg_communication_score = Column(Float, default=0.0)
    interview_streak = Column(Integer, default=0)
    last_session_date = Column(DateTime, nullable=True)
    weak_topics = Column(JSON, default=list)
    strong_topics = Column(JSON, default=list)
    company_readiness = Column(JSON, default=dict)  # {company_id: readiness_pct}
    badges = Column(JSON, default=list)
    total_xp = Column(Integer, default=0)
    level = Column(Integer, default=1)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="progress")


class AnalyticsEvent(Base):
    __tablename__ = "analytics_events"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    event_type = Column(String(100), nullable=False)
    event_data = Column(JSON, default=dict)
    session_id = Column(UUID(as_uuid=True), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="analytics")

    __table_args__ = (Index("ix_analytics_user_type", "user_id", "event_type"),)


class ResumeUpload(Base):
    __tablename__ = "resume_uploads"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    filename = Column(String(255), nullable=False)
    file_url = Column(String(500), nullable=False)
    file_size_bytes = Column(Integer, nullable=True)
    parsed_text = Column(Text, nullable=True)
    skills_extracted = Column(JSON, default=list)
    projects_extracted = Column(JSON, default=list)
    experience_extracted = Column(JSON, default=list)
    ats_score = Column(Float, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="resumes")
