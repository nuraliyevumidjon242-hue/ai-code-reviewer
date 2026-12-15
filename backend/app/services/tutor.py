from dataclasses import dataclass
from typing import Any, Dict, List, Optional

import structlog

from app.services.ai_provider import get_ai_provider

logger = structlog.get_logger()


@dataclass
class TutorResponse:
    message: str
    suggested_questions: List[str]
    exercises: List[Dict[str, Any]]
    metadata: Dict[str, Any]


class AITutorService:
    def __init__(self):
        self.ai_provider = get_ai_provider()

    async def chat(
        self,
        message: str,
        session_history: List[Dict[str, Any]],
        language: str = "uz",
        skill_level: str = "beginner",
        context: Optional[Dict[str, Any]] = None,
    ) -> TutorResponse:
        system_prompt = self._get_system_prompt(language, skill_level)

        # Build conversation history
        conversation = self._build_conversation(session_history, message, context)

        user_prompt = self._get_chat_prompt(
            conversation, language, skill_level, context
        )

        schema = {
            "type": "object",
            "properties": {
                "response": {"type": "string"},
                "suggested_questions": {"type": "array", "items": {"type": "string"}},
                "exercises": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "title": {"type": "string"},
                            "description": {"type": "string"},
                            "difficulty": {
                                "type": "string",
                                "enum": ["easy", "medium", "hard"],
                            },
                            "starter_code": {"type": "string"},
                            "solution": {"type": "string"},
                            "hints": {"type": "array", "items": {"type": "string"}},
                        },
                    },
                },
                "metadata": {"type": "object"},
            },
            "required": ["response", "suggested_questions", "exercises", "metadata"],
        }

        try:
            result = await self.ai_provider.generate_structured(
                user_prompt, schema, system_prompt
            )
            return TutorResponse(
                message=result.get("response", ""),
                suggested_questions=result.get("suggested_questions", []),
                exercises=result.get("exercises", []),
                metadata=result.get("metadata", {}),
            )
        except Exception as e:
            logger.error("tutor_chat_failed", error=str(e))
            return TutorResponse(
                message="Kechirasiz, xatolik yuz berdi. Iltimos, qayta urinib ko'ring.",
                suggested_questions=[],
                exercises=[],
                metadata={"error": str(e)},
            )

    async def explain_code(
        self,
        code: str,
        language: str,
        skill_level: str = "beginner",
        focus: Optional[str] = None,
    ) -> Dict[str, Any]:
        system_prompt = self._get_explain_prompt(language, skill_level)
        user_prompt = f"""Explain this {language} code for a {skill_level} level learner.

Code:
```{language}
{code}
```

{f"Focus on: {focus}" if focus else ""}

Provide:
1. Overall explanation
2. Line-by-line breakdown
3. Key concepts used
4. Suggested exercises to practice"""

        schema = {
            "type": "object",
            "properties": {
                "explanation": {"type": "string"},
                "line_by_line": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "line": {"type": "integer"},
                            "code": {"type": "string"},
                            "explanation": {"type": "string"},
                        },
                    },
                },
                "key_concepts": {"type": "array", "items": {"type": "string"}},
                "suggested_exercises": {"type": "array", "items": {"type": "string"}},
            },
            "required": [
                "explanation",
                "line_by_line",
                "key_concepts",
                "suggested_exercises",
            ],
        }

        try:
            return await self.ai_provider.generate_structured(
                user_prompt, schema, system_prompt
            )
        except Exception as e:
            logger.error("explain_code_failed", error=str(e))
            return {
                "explanation": "Kodni tushuntirishda xatolik yuz berdi.",
                "line_by_line": [],
                "key_concepts": [],
                "suggested_exercises": [],
            }

    async def optimize_code(
        self, code: str, language: str, focus: Optional[str] = None
    ) -> Dict[str, Any]:
        system_prompt = f"""You are an expert {language} optimizer.
Focus: {focus or 'general optimization (performance, readability, best practices)'}

Provide optimized code with clear explanations of improvements."""

        user_prompt = f"""Optimize this {language} code:

```{language}
{code}
```

Return:
1. Optimized code
2. Explanation of changes
3. List of improvements made"""

        schema = {
            "type": "object",
            "properties": {
                "optimized_code": {"type": "string"},
                "explanation": {"type": "string"},
                "improvements": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "type": {"type": "string"},
                            "description": {"type": "string"},
                            "before": {"type": "string"},
                            "after": {"type": "string"},
                        },
                    },
                },
            },
            "required": ["optimized_code", "explanation", "improvements"],
        }

        try:
            return await self.ai_provider.generate_structured(
                user_prompt, schema, system_prompt
            )
        except Exception as e:
            logger.error("optimize_code_failed", error=str(e))
            return {
                "optimized_code": code,
                "explanation": "Optimallashtirishda xatolik yuz berdi.",
                "improvements": [],
            }

    def _get_system_prompt(self, language: str, skill_level: str) -> str:
        lang_names = {"uz": "O'zbek", "en": "English"}

        level_guides = {
            "beginner": "Use simple terms, avoid jargon. Explain concepts with analogies. Encourage learning.",
            "intermediate": "Use technical terms appropriately. Focus on best practices and patterns.",
            "advanced": "Deep technical discussion. Focus on architecture, optimization, trade-offs.",
        }

        return f"""You are a friendly, patient programming tutor.
Language: {lang_names.get(language, 'English')}
Student level: {skill_level}
Guidance: {level_guides.get(skill_level, level_guides['beginner'])}

Teaching principles:
- NEVER give the direct answer immediately
- Guide with questions (Socratic method)
- Break complex problems into smaller steps
- Use analogies and real-world examples
- Encourage experimentation
- Celebrate progress, not just correctness
- Adapt explanations to the student's level

Response format: Always respond in the specified JSON structure."""

    def _get_explain_prompt(self, language: str, skill_level: str) -> str:
        return f"""You are an expert {language} programming teacher explaining code to a {skill_level} student.
Be clear, educational, and encouraging. Break down complex concepts."""

    def _get_chat_prompt(
        self,
        conversation: List[Dict[str, str]],
        language: str,
        skill_level: str,
        context: Optional[Dict[str, Any]],
    ) -> str:
        context_str = ""
        if context:
            if context.get("code"):
                context_str += f"\n\nCurrent code context:\n```{context.get('language', language)}\n{context['code']}\n```"
            if context.get("review_summary"):
                context_str += f"\n\nCode review summary: {context['review_summary']}"
            if context.get("current_topic"):
                context_str += f"\n\nCurrent learning topic: {context['current_topic']}"

        history_str = "\n".join(
            [
                f"{msg['role'].capitalize()}: {msg['content']}"
                for msg in conversation[-10:]  # Last 10 messages
            ]
        )

        return f"""Conversation history:
{history_str}
{context_str}

Student's latest message: {conversation[-1]['content'] if conversation else ''}

Respond as a tutor following the JSON format."""

    def _build_conversation(
        self,
        session_history: List[Dict[str, Any]],
        current_message: str,
        context: Optional[Dict[str, Any]],
    ) -> List[Dict[str, str]]:
        conversation = []

        for msg in session_history[-10:]:  # Last 10 messages
            conversation.append(
                {"role": msg.get("role", "user"), "content": msg.get("content", "")}
            )

        conversation.append({"role": "user", "content": current_message})
        return conversation
