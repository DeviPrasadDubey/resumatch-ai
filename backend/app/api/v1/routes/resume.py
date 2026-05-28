from fastapi import APIRouter, UploadFile, File, HTTPException
import uuid
from app.services.resume_parser import resume_parser

router = APIRouter()
resume_store = {}


@router.post("/upload", response_model=None)
async def upload_resume(file: UploadFile = File(...)):
    allowed_types = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/plain",
    ]
    if file.content_type not in allowed_types:
        raise HTTPException(400, "Only PDF, DOCX, TXT allowed")

    file_bytes = await file.read()
    try:
        if file.content_type == "application/pdf":
            text = resume_parser.parse_pdf(file_bytes)
        elif file.content_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            text = resume_parser.parse_docx(file_bytes)
        else:
            text = resume_parser.parse_txt(file_bytes)
    except Exception as e:
        raise HTTPException(422, f"Could not extract text: {str(e)}")

    if not text or not str(text).strip():
        raise HTTPException(422, "No readable text found in file")
    session_id = str(uuid.uuid4())

    resume_store[session_id] = {
        "text": text,
        "filename": file.filename,
        "word_count": len(text.split()),
    }

    return {
        "success": True,
        "session_id": session_id,
        "text": text,
        "preview": text[:500],
        "filename": file.filename,
        "word_count": len(text.split()),
    }


@router.post("/parse", response_model=None)
async def parse_resume(file: UploadFile = File(...)):
    """Alias for /upload — same logic, kept for backwards compatibility."""
    return await upload_resume(file)


@router.get("/{session_id}", response_model=None)
async def get_resume(session_id: str):
    data = resume_store.get(session_id)
    if not data:
        raise HTTPException(404, "Resume not found")
    return {"success": True, **data}
