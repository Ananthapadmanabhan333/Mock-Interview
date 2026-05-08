"""
LoopPrep AI - API v1 Router
Aggregates all endpoint routers
"""
from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth,
    companies,
    sessions,
    analytics,
    users,
    questions,
    feedback,
    roles,
    admin,
    websocket_interview,
)

router = APIRouter()

# Auth (public)
router.include_router(auth.router, prefix="/auth", tags=["Auth"])

# Companies (public listing, auth for protected)
router.include_router(companies.router, prefix="/companies", tags=["Companies"])

# Sessions (auth required)
router.include_router(sessions.router, prefix="/sessions", tags=["Sessions"])

# Analytics & Feedback (auth required)
router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
router.include_router(feedback.router, prefix="/feedback", tags=["Feedback"])

# Users (auth required)
router.include_router(users.router, prefix="/users", tags=["Users"])

# Roles (auth required)
router.include_router(roles.router, prefix="/roles", tags=["Roles"])

# Questions (auth required)
router.include_router(questions.router, prefix="/questions", tags=["Questions"])

# Admin (admin role required)
router.include_router(admin.router, prefix="/admin", tags=["Admin"])

# WebSocket (auth via query param)
router.include_router(websocket_interview.router, prefix="/ws", tags=["WebSocket"])
