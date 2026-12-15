import json
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, Dict, Optional

import google.generativeai as genai
import structlog

from app.core.config import settings

logger = structlog.get_logger()


@dataclass
class AIResponse:
    content: str
    tokens_used: int
    model: str
    provider: str


class AIProvider(ABC):
    @abstractmethod
    async def generate(
        self, prompt: str, system_prompt: Optional[str] = None, **kwargs
    ) -> AIResponse:
        pass

    @abstractmethod
    async def generate_structured(
        self, prompt: str, schema: Dict[str, Any], system_prompt: Optional[str] = None
    ) -> Dict[str, Any]:
        pass


class GeminiProvider(AIProvider):
    def __init__(self, api_key: str, model: str = "gemini-1.5-pro"):
        genai.configure(api_key=api_key)
        self.model_name = model
        self.model = genai.GenerativeModel(model)

    async def generate(
        self, prompt: str, system_prompt: Optional[str] = None, **kwargs
    ) -> AIResponse:
        try:
            full_prompt = f"{system_prompt}\n\n{prompt}" if system_prompt else prompt
            response = await self.model.generate_content_async(full_prompt)

            return AIResponse(
                content=response.text,
                tokens_used=(
                    response.usage_metadata.total_token_count
                    if response.usage_metadata
                    else 0
                ),
                model=self.model_name,
                provider="gemini",
            )
        except Exception as e:
            logger.error("gemini_generation_failed", error=str(e))
            raise

    async def generate_structured(
        self, prompt: str, schema: Dict[str, Any], system_prompt: Optional[str] = None
    ) -> Dict[str, Any]:
        structured_prompt = f"""{system_prompt or ''}

{prompt}

Return the response as valid JSON matching this schema:
{json.dumps(schema, indent=2)}

Only return the JSON object, no additional text."""

        response = await self.generate(structured_prompt)
        try:
            return json.loads(response.content)
        except json.JSONDecodeError as e:
            logger.error(
                "gemini_json_parse_failed", error=str(e), content=response.content[:500]
            )
            raise


class MockProvider(AIProvider):
    """Mock provider for testing without API keys"""

    async def generate(
        self, prompt: str, system_prompt: Optional[str] = None, **kwargs
    ) -> AIResponse:
        return AIResponse(
            content="Mock AI response for testing",
            tokens_used=100,
            model="mock",
            provider="mock",
        )

    async def generate_structured(
        self, prompt: str, schema: Dict[str, Any], system_prompt: Optional[str] = None
    ) -> Dict[str, Any]:
        issues = []
        if "os.system" in prompt or "eval(" in prompt or "innerHTML" in prompt:
            issues.append(
                {
                    "type": "security",
                    "severity": "high",
                    "title": "Tavakkal xavfsizlik amaliyoti",
                    "explanation": "Foydalanuvchi kiritishlari bevosita xavfli APIga berilmoqda.",
                    "suggestion": "Kiritishni tozalang va xavfsiz alternativadan foydalaning.",
                }
            )
        return {"summary": "Mock AI tahlili yakunlandi", "score": 70, "issues": issues}


def get_ai_provider() -> AIProvider:
    if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY not in (
        "your-gemini-api-key",
        "test-key",
    ):
        return GeminiProvider(settings.GEMINI_API_KEY, settings.GEMINI_MODEL)
    logger.warning(
        "using_mock_ai_provider", reason="No valid Gemini API key configured"
    )
    return MockProvider()
