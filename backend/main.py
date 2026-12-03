"""
VISMAN — Visa Management CRM
FastAPI Backend Entry Point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware

from core.config import get_settings
from routers.auth import router as auth_router
from routers.applicants import router as applicants_router
from routers.onboarding import router as onboarding_router
from routers.other import (
    notes_router,
    docs_router,
    tasks_router,
    requests_router,
    finance_router,
    countries_router,
    analytics_router,
    notifs_router,
    ai_router,
    team_router,
)

settings = get_settings()

app = FastAPI(
    title="VISMAN API",
    description="Visa Management CRM — Backend API",
    version="1.0.0",
    docs_url="/docs" if settings.app_env == "development" else None,
    redoc_url="/redoc" if settings.app_env == "development" else None,
)

# ── CORS ──────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── ROUTERS ───────────────────────────────────────────────────
API_PREFIX = "/api/v1"

app.include_router(auth_router,        prefix=API_PREFIX)
app.include_router(onboarding_router,  prefix=API_PREFIX)
app.include_router(applicants_router,  prefix=API_PREFIX)
app.include_router(notes_router,       prefix=API_PREFIX)
app.include_router(docs_router,        prefix=API_PREFIX)
app.include_router(tasks_router,       prefix=API_PREFIX)
app.include_router(requests_router,    prefix=API_PREFIX)
app.include_router(finance_router,     prefix=API_PREFIX)
app.include_router(countries_router,   prefix=API_PREFIX)
app.include_router(analytics_router,   prefix=API_PREFIX)
app.include_router(notifs_router,      prefix=API_PREFIX)
app.include_router(ai_router,          prefix=API_PREFIX)
app.include_router(team_router,        prefix=API_PREFIX)

# ── HEALTH CHECK ──────────────────────────────────────────────
@app.get("/health")
async def health():
    return {"status": "ok", "service": "visman-api", "version": "1.0.0"}

@app.get("/")
async def root():
    return {"message": "VISMAN API is running. Visit /docs for documentation."}
