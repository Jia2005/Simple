from abc import ABC, abstractmethod
import json
import logging
import re
import threading
import time
from typing import Any
import httpx

logger = logging.getLogger("paytm.llm")
from app.core.config import (
    GEMINI_API_KEYS,
    GEMINI_MODEL,
    GROQ_API_KEYS,
    GROQ_MODEL,
    LLM_PROVIDER,
    OPENROUTER_API_KEYS,
)


class LLMProvider(ABC):
    @abstractmethod
    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        schema: dict[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        """Return structured JSON from the LLM or None on fallback."""

    @abstractmethod
    def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        history: list[dict[str, str]] | None = None,
    ) -> str | None:
        """Return natural-language text from the LLM or None on fallback."""


class GeminiProvider(LLMProvider):
    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model
        self._client = None
        if api_key:
            try:
                from google import genai
                self._client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})
            except Exception:
                self._client = None

    @property
    def is_available(self) -> bool:
        return self._client is not None

    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        schema: dict[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        if not self._client:
            return None
        t0 = time.perf_counter()
        logger.info("Calling GeminiProvider.generate_json (model=%s)", self.model)
        try:
            from google.genai import types
            config = types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.2,
                response_mime_type="application/json",
            )
            response = self._client.models.generate_content(
                model=self.model,
                contents=user_prompt,
                config=config,
            )
            text = (response.text or "").strip()
            ms = int((time.perf_counter() - t0) * 1000)
            if not text:
                logger.warning("GeminiProvider.generate_json (%s) returned empty response in %dms", self.model, ms)
                return None
            logger.info("GeminiProvider.generate_json (%s) succeeded in %dms", self.model, ms)
            return json.loads(text)
        except Exception as exc:
            logger.warning("GeminiProvider.generate_json (%s) failed: %s", self.model, exc)
            return None

    def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        history: list[dict[str, str]] | None = None,
    ) -> str | None:
        if not self._client:
            return None
        t0 = time.perf_counter()
        logger.info("Calling GeminiProvider.generate_text (model=%s)", self.model)
        try:
            from google.genai import types
            config = types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.3,
            )
            prompt_text = user_prompt
            if history:
                hist_lines = [f"{m.get('role', 'user')}: {m.get('text', '')}" for m in history[-8:]]
                prompt_text = "Recent conversation:\n" + "\n".join(hist_lines) + f"\n\nCurrent turn:\n{user_prompt}"
            response = self._client.models.generate_content(
                model=self.model,
                contents=prompt_text,
                config=config,
            )
            text = (response.text or "").strip()
            ms = int((time.perf_counter() - t0) * 1000)
            if text:
                logger.info("GeminiProvider.generate_text (%s) succeeded in %dms (%d chars)", self.model, ms, len(text))
            return text or None
        except Exception as exc:
            logger.warning("GeminiProvider.generate_text (%s) failed: %s", self.model, exc)
            return None


class GroqProvider(LLMProvider):
    endpoint = "https://api.groq.com/openai/v1/chat/completions"

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model

    @property
    def is_available(self) -> bool:
        return bool(self.api_key)

    def _chat(
        self,
        system_prompt: str,
        user_prompt: str,
        json_mode: bool = False,
        history: list[dict[str, str]] | None = None,
    ) -> str | None:
        if not self.api_key:
            return None
        msgs: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
        if history:
            for m in history[-8:]:
                role = "assistant" if m.get("role") == "assistant" else "user"
                content = (m.get("text") or "").strip()
                if content:
                    msgs.append({"role": role, "content": content})
        msgs.append({"role": "user", "content": user_prompt})
        payload: dict[str, Any] = {
            "model": self.model,
            "temperature": 0.2 if json_mode else 0.35,
            "messages": msgs,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}
        t0 = time.perf_counter()
        logger.info("Calling GroqProvider (model=%s, json=%s)", self.model, json_mode)
        try:
            resp = httpx.post(
                self.endpoint,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
                timeout=20.0,
            )
            ms = int((time.perf_counter() - t0) * 1000)
            if resp.status_code >= 400:
                logger.warning("GroqProvider (%s) HTTP %s in %dms: %s", self.model, resp.status_code, ms, resp.text[:200])
                return None
            data = resp.json()
            text = data["choices"][0]["message"]["content"].strip()
            text = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()
            logger.info("GroqProvider (%s) succeeded in %dms (%d chars, json=%s)", self.model, ms, len(text), json_mode)
            return text or None
        except Exception as exc:
            logger.warning("GroqProvider (%s) failed: %s", self.model, exc)
            return None

    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        schema: dict[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        raw = self._chat(system_prompt, user_prompt, json_mode=True)
        if not raw:
            return None
        try:
            return json.loads(raw)
        except Exception:
            return None

    def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        history: list[dict[str, str]] | None = None,
    ) -> str | None:
        return self._chat(system_prompt, user_prompt, json_mode=False, history=history)


class RoundRobinLLMProvider(LLMProvider):
    """Rotates across primary providers (Groq) with optional fallback providers (Gemini)."""

    def __init__(
        self,
        providers: list[LLMProvider],
        fallback_providers: list[LLMProvider] | None = None,
    ) -> None:
        self.providers = providers
        self.fallback_providers = fallback_providers or []
        self._lock = threading.Lock()
        self._index = 0

    def _ordered_providers(self) -> list[LLMProvider]:
        ordered: list[LLMProvider] = []
        if self.providers:
            with self._lock:
                start = self._index % len(self.providers)
                self._index = (self._index + 1) % len(self.providers)
            ordered.extend(self.providers[start:] + self.providers[:start])
        ordered.extend(self.fallback_providers)
        return ordered

    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        schema: dict[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        for provider in self._ordered_providers():
            res = provider.generate_json(system_prompt, user_prompt, schema=schema)
            if res is not None:
                return res
        return None

    def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        history: list[dict[str, str]] | None = None,
    ) -> str | None:
        for provider in self._ordered_providers():
            res = provider.generate_text(system_prompt, user_prompt, history=history)
            if res is not None:
                return res
        return None


_singleton_provider: RoundRobinLLMProvider | None = None


def get_llm_provider() -> LLMProvider:
    """Use Groq for all chat/text orchestration; keep Gemini strictly as fallback so Vision quota is preserved."""
    global _singleton_provider
    if _singleton_provider is not None:
        return _singleton_provider

    primary: list[LLMProvider] = []
    fallback: list[LLMProvider] = []

    if LLM_PROVIDER in ("round_robin", "groq", "groq_first"):
        for key in GROQ_API_KEYS:
            p = GroqProvider(api_key=key, model=GROQ_MODEL)
            if p.is_available:
                primary.append(p)

    # OpenRouter free-tier fallback for chat if Groq fails
    for key in OPENROUTER_API_KEYS:
        p = GroqProvider(api_key=key, model="openrouter/free")
        p.endpoint = "https://openrouter.ai/api/v1/chat/completions"
        if p.is_available:
            fallback.append(p)

    if LLM_PROVIDER in ("round_robin", "gemini", "groq_first"):
        for key in GEMINI_API_KEYS:
            p = GeminiProvider(api_key=key, model="gemini-3.5-flash-lite")
            if p.is_available:
                if LLM_PROVIDER == "gemini":
                    primary.append(p)
                else:
                    fallback.append(p)

    _singleton_provider = RoundRobinLLMProvider(primary, fallback_providers=fallback)
    return _singleton_provider
