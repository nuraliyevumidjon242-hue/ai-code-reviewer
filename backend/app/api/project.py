import structlog
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_current_user, get_project_service
from app.models.user import User
from app.schemas.project import (
    CodeProjectCreate,
    CodeProjectResponse,
    CodeProjectUpdate,
    ProjectFileCreate,
    ProjectFileResponse,
    ProjectFileUpdate,
    ProjectListResponse,
)
from app.services.project import ProjectService

logger = structlog.get_logger()

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.post(
    "/", response_model=CodeProjectResponse, status_code=status.HTTP_201_CREATED
)
async def create_project(
    project_data: CodeProjectCreate,
    current_user: User = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
):
    project = await project_service.create_project(
        user_id=current_user.id,
        name=project_data.name,
        description=project_data.description,
        language=project_data.language,
        is_public=project_data.is_public,
        files=[f.model_dump() for f in project_data.files],
    )
    return CodeProjectResponse.model_validate(project)


@router.get("/", response_model=dict)
async def list_projects(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
):
    result = await project_service.get_user_projects(
        user_id=current_user.id, page=page, page_size=page_size
    )
    return {
        "items": [ProjectListResponse.model_validate(p) for p in result["items"]],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"],
        "total_pages": result["total_pages"],
    }


@router.get("/{project_id}", response_model=CodeProjectResponse)
async def get_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
):
    project = await project_service.get_project_by_id(project_id, current_user.id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Project not found"
        )
    return CodeProjectResponse.model_validate(project)


@router.patch("/{project_id}", response_model=CodeProjectResponse)
async def update_project(
    project_id: int,
    project_data: CodeProjectUpdate,
    current_user: User = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
):
    project = await project_service.update_project(
        project_id=project_id,
        user_id=current_user.id,
        name=project_data.name,
        description=project_data.description,
        language=project_data.language,
        is_public=project_data.is_public,
    )
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Project not found"
        )
    return CodeProjectResponse.model_validate(project)


@router.delete("/{project_id}")
async def delete_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
):
    success = await project_service.delete_project(project_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Project not found"
        )
    return {"message": "Project deleted"}


# File endpoints
@router.post(
    "/{project_id}/files",
    response_model=ProjectFileResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_file(
    project_id: int,
    file_data: ProjectFileCreate,
    current_user: User = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
):
    project_file = await project_service.add_file(
        project_id=project_id,
        user_id=current_user.id,
        filename=file_data.filename,
        content=file_data.content,
        language=file_data.language,
        path=file_data.path,
    )
    if not project_file:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Project not found"
        )
    return ProjectFileResponse.model_validate(project_file)


@router.patch("/{project_id}/files/{file_id}", response_model=ProjectFileResponse)
async def update_file(
    project_id: int,
    file_id: int,
    file_data: ProjectFileUpdate,
    current_user: User = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
):
    project_file = await project_service.update_file(
        file_id=file_id,
        user_id=current_user.id,
        filename=file_data.filename,
        content=file_data.content,
        path=file_data.path,
    )
    if not project_file:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="File not found"
        )
    return ProjectFileResponse.model_validate(project_file)


@router.delete("/{project_id}/files/{file_id}")
async def delete_file(
    project_id: int,
    file_id: int,
    current_user: User = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
):
    success = await project_service.delete_file(file_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="File not found"
        )
    return {"message": "File deleted"}
