import base64
import logging
import time

import httpx

from app.core.config import (
    ELEVENLABS_API_KEY,
    ELEVENLABS_STT_MODEL,
    ELEVENLABS_TTS_MODEL,
    ELEVENLABS_VOICE_ID,
)

logger = logging.getLogger("paytm.voice")


class VoiceConfigurationError(RuntimeError):
    pass


async def transcribe_audio_elevenlabs(
    filename: str,
    audio_bytes: bytes,
    language_code: str | None = None,
) -> dict:
    if not ELEVENLABS_API_KEY:
        raise VoiceConfigurationError(
            "ELEVENLABS_API_KEY is not configured in backend/.env."
        )

    lang_map = {"en": "eng", "hi": "hin", "mr": "mar"}
    mapped_lang = lang_map.get(language_code or "")

    data: dict[str, str] = {
        "model_id": ELEVENLABS_STT_MODEL,
        "tag_audio_events": "false",
    }
    if mapped_lang:
        data["language_code"] = mapped_lang

    logger.info(
        "Calling ElevenLabs STT API (model=%s, lang=%s, bytes=%d)",
        ELEVENLABS_STT_MODEL,
        mapped_lang or "auto",
        len(audio_bytes),
    )
    started = time.perf_counter()
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            "https://api.elevenlabs.io/v1/speech-to-text",
            headers={"xi-api-key": ELEVENLABS_API_KEY},
            data=data,
            files={"file": (filename or "recording.m4a", audio_bytes, "audio/m4a")},
        )

    elapsed_ms = int((time.perf_counter() - started) * 1000)
    if response.status_code >= 400:
        logger.warning(
            "ElevenLabs STT failed HTTP %s in %dms: %s",
            response.status_code, elapsed_ms, response.text[:200],
        )
        raise RuntimeError(
            f"ElevenLabs STT failed ({response.status_code}): {response.text[:200]}"
        )

    payload = response.json()
    text_out = payload.get("text", "").strip()
    logger.info("ElevenLabs STT succeeded in %dms (%d chars)", elapsed_ms, len(text_out))
    return {
        "text": text_out,
        "language_code": payload.get("language_code") or language_code or "auto",
    }


async def synthesize_speech_elevenlabs(text: str, language: str = "en") -> dict:
    if not ELEVENLABS_API_KEY:
        raise VoiceConfigurationError(
            "ELEVENLABS_API_KEY is not configured in backend/.env."
        )

    url = f"https://api.elevenlabs.io/v1/text-to-speech/{ELEVENLABS_VOICE_ID}"
    logger.info(
        "Calling ElevenLabs TTS API (model=%s, voice=%s, lang=%s, chars=%d)",
        ELEVENLABS_TTS_MODEL, ELEVENLABS_VOICE_ID, language, len(text),
    )
    started = time.perf_counter()
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            url,
            headers={
                "xi-api-key": ELEVENLABS_API_KEY,
                "Accept": "audio/mpeg",
                "Content-Type": "application/json",
            },
            json={
                "text": text,
                "model_id": ELEVENLABS_TTS_MODEL,
                "voice_settings": {"stability": 0.5, "similarity_boost": 0.75},
            },
        )

    elapsed_ms = int((time.perf_counter() - started) * 1000)
    if response.status_code >= 400:
        logger.warning(
            "ElevenLabs TTS failed HTTP %s in %dms: %s",
            response.status_code, elapsed_ms, response.text[:200],
        )
        raise RuntimeError(
            f"ElevenLabs TTS failed ({response.status_code}): {response.text[:200]}"
        )

    logger.info("ElevenLabs TTS succeeded in %dms (%d audio bytes)", elapsed_ms, len(response.content))
    return {
        "audio_base64": base64.b64encode(response.content).decode("ascii"),
        "content_type": "audio/mpeg",
        "language": language,
    }
