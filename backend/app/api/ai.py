from fastapi import APIRouter
from app.schemas import ChatRequest, ChatResponse
from app.services.assistant import reply_to_message

router = APIRouter(prefix="/api/ai", tags=["AI"])

@router.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest):
    return reply_to_message(payload.message)
