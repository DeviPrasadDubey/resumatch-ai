from fastapi import APIRouter

router = APIRouter()


@router.get("/")
async def get_jobs():
    return {"jobs": []}


@router.post("/")
async def create_job():
    return {"status": "ok"}
