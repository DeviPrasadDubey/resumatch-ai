from fastapi import APIRouter
from app.api.v1.routes import ai, job, match, report, resume

api_router = APIRouter()

api_router.include_router(resume.router, prefix="/resume", tags=["Resume"])
api_router.include_router(match.router,  prefix="/match",  tags=["Match"])
api_router.include_router(ai.router,     prefix="/ai",     tags=["AI"])
api_router.include_router(job.router,    prefix="/job",    tags=["Job"])
api_router.include_router(report.router, prefix="/report", tags=["Report"])
