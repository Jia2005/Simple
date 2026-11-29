import json
import os
from pathlib import Path
from dotenv import load_dotenv


def _parse_key_list(raw: str) -> list[str]:
    val = raw.strip()
    if not val:
        return []
    if val.startswith("["):
        try:
            parsed = json.loads(val)
            if isinstance(parsed, list):
                return [str(x).strip() for x in parsed if str(x).strip()]
        except Exception:
            pass
    return [k.strip().strip('"').strip("'") for k in val.split(",") if k.strip().strip('"').strip("'")]

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")
load_dotenv()

APP_NAME = os.getenv("APP_NAME", "Paytm Demo API")
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")
DATABASE_PATH = Path(os.getenv("DATABASE_PATH", str(BASE_DIR / "data" / "demo.sqlite3")))
if not DATABASE_PATH.is_absolute():
    DATABASE_PATH = BASE_DIR / DATABASE_PATH

DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if not DATABASE_URL:
    DATABASE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "10"))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "*").split(",")
    if origin.strip()
]
TESSERACT_CMD = os.getenv("TESSERACT_CMD")

# LLM Orchestrator (Gemini + Groq round-robin)
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "round_robin").strip().lower()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_API_KEYS = _parse_key_list(os.getenv("GEMINI_API_KEYS", ""))
if GEMINI_API_KEY and GEMINI_API_KEY not in GEMINI_API_KEYS:
    GEMINI_API_KEYS.insert(0, GEMINI_API_KEY)
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_API_KEYS = _parse_key_list(os.getenv("GROQ_API_KEYS", ""))
if GROQ_API_KEY and GROQ_API_KEY not in GROQ_API_KEYS:
    GROQ_API_KEYS.insert(0, GROQ_API_KEY)
GROQ_MODEL = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b").strip()

# Vision OCR (OpenRouter)
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "").strip()
OPENROUTER_API_KEYS = _parse_key_list(os.getenv("OPENROUTER_API_KEYS", ""))
if OPENROUTER_API_KEY and OPENROUTER_API_KEY not in OPENROUTER_API_KEYS:
    OPENROUTER_API_KEYS.insert(0, OPENROUTER_API_KEY)
OPENROUTER_VISION_MODEL = os.getenv(
    "OPENROUTER_VISION_MODEL", "qwen/qwen2.5-vl-32b-instruct:free"
).strip()

# Voice (ElevenLabs)
ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY", "").strip()
ELEVENLABS_VOICE_ID = os.getenv("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM").strip()
ELEVENLABS_TTS_MODEL = os.getenv("ELEVENLABS_TTS_MODEL", "eleven_multilingual_v2").strip()
ELEVENLABS_STT_MODEL = os.getenv("ELEVENLABS_STT_MODEL", "scribe_v1").strip()
