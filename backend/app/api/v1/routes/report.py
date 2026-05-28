from fastapi import APIRouter

router = APIRouter()


@router.post("/generate", response_model=None)
async def generate_report():
    return {"status": "ok", "message": "Report generation coming soon"}
