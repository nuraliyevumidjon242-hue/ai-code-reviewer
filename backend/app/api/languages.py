from fastapi import APIRouter

from app.schemas.common import LanguageInfo

router = APIRouter(prefix="/languages", tags=["Languages"])


SUPPORTED_LANGUAGES = [
    LanguageInfo(
        id="python",
        name="Python",
        extensions=[".py", ".pyw", ".pyi"],
        mime_types=["text/x-python", "application/x-python"],
    ),
    LanguageInfo(
        id="javascript",
        name="JavaScript",
        extensions=[".js", ".jsx", ".mjs", ".cjs"],
        mime_types=["text/javascript", "application/javascript"],
    ),
    LanguageInfo(
        id="typescript",
        name="TypeScript",
        extensions=[".ts", ".tsx", ".mts", ".cts"],
        mime_types=["application/typescript", "text/typescript"],
    ),
]


@router.get("/", response_model=list[LanguageInfo])
async def list_languages():
    return SUPPORTED_LANGUAGES


@router.get("/{language_id}", response_model=LanguageInfo)
async def get_language(language_id: str):
    for lang in SUPPORTED_LANGUAGES:
        if lang.id == language_id:
            return lang
    from fastapi import HTTPException, status

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND, detail="Language not found"
    )
