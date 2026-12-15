from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func
from sqlalchemy.orm import selectinload
from datetime import datetime
from app.models.project import CodeProject, ProjectFile
from app.models.review import Review
import structlog

logger = structlog.get_logger()


class ProjectService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_project(
        self,
        user_id: int,
        name: str,
        description: Optional[str],
        language: str,
        is_public: bool = False,
        files: Optional[List[Dict[str, Any]]] = None
    ) -> CodeProject:
        project = CodeProject(
            user_id=user_id,
            name=name,
            description=description,
            language=language,
            is_public=is_public,
        )
        self.db.add(project)
        await self.db.flush()
        
        if files:
            for file_data in files:
                project_file = ProjectFile(
                    project_id=project.id,
                    filename=file_data["filename"],
                    path=file_data.get("path"),
                    content=file_data["content"],
                    language=file_data["language"],
                    size=len(file_data["content"].encode("utf-8")),
                )
                self.db.add(project_file)
        
        await self.db.commit()
        await self.db.refresh(project)
        return project

    async def get_project_by_id(self, project_id: int, user_id: Optional[int] = None) -> Optional[CodeProject]:
        query = select(CodeProject).options(
            selectinload(CodeProject.files),
            selectinload(CodeProject.reviews)
        ).where(CodeProject.id == project_id)
        
        if user_id is not None:
            query = query.where(CodeProject.user_id == user_id)
        else:
            query = query.where(CodeProject.is_public == True)
        
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def get_user_projects(
        self,
        user_id: int,
        page: int = 1,
        page_size: int = 20
    ) -> Dict[str, Any]:
        query = select(CodeProject).where(CodeProject.user_id == user_id)
        query = query.order_by(desc(CodeProject.updated_at))
        
        count_query = select(func.count()).select_from(query.subquery())
        total = await self.db.scalar(count_query)
        
        offset = (page - 1) * page_size
        query = query.offset(offset).limit(page_size)
        
        result = await self.db.execute(query)
        projects = result.scalars().all()
        
        return {
            "items": projects,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size
        }

    async def update_project(
        self,
        project_id: int,
        user_id: int,
        name: Optional[str] = None,
        description: Optional[str] = None,
        language: Optional[str] = None,
        is_public: Optional[bool] = None
    ) -> Optional[CodeProject]:
        project = await self.get_project_by_id(project_id, user_id)
        if not project:
            return None
        
        if name is not None:
            project.name = name
        if description is not None:
            project.description = description
        if language is not None:
            project.language = language
        if is_public is not None:
            project.is_public = is_public
        
        project.updated_at = datetime.utcnow()
        await self.db.commit()
        await self.db.refresh(project)
        return project

    async def delete_project(self, project_id: int, user_id: int) -> bool:
        project = await self.get_project_by_id(project_id, user_id)
        if not project:
            return False
        
        await self.db.delete(project)
        await self.db.commit()
        return True

    async def add_file(
        self,
        project_id: int,
        user_id: int,
        filename: str,
        content: str,
        language: str,
        path: Optional[str] = None
    ) -> Optional[ProjectFile]:
        project = await self.get_project_by_id(project_id, user_id)
        if not project:
            return None
        
        project_file = ProjectFile(
            project_id=project.id,
            filename=filename,
            path=path,
            content=content,
            language=language,
            size=len(content.encode("utf-8")),
        )
        self.db.add(project_file)
        project.updated_at = datetime.utcnow()
        await self.db.commit()
        await self.db.refresh(project_file)
        return project_file

    async def update_file(
        self,
        file_id: int,
        user_id: int,
        filename: Optional[str] = None,
        content: Optional[str] = None,
        path: Optional[str] = None
    ) -> Optional[ProjectFile]:
        result = await self.db.execute(
            select(ProjectFile)
            .join(CodeProject)
            .where(ProjectFile.id == file_id, CodeProject.user_id == user_id)
        )
        project_file = result.scalar_one_or_none()
        if not project_file:
            return None
        
        if filename is not None:
            project_file.filename = filename
        if content is not None:
            project_file.content = content
            project_file.size = len(content.encode("utf-8"))
        if path is not None:
            project_file.path = path
        
        project_file.updated_at = datetime.utcnow()
        
        # Update project timestamp
        project = await self.get_project_by_id(project_file.project_id, user_id)
        if project:
            project.updated_at = datetime.utcnow()
        
        await self.db.commit()
        await self.db.refresh(project_file)
        return project_file

    async def delete_file(self, file_id: int, user_id: int) -> bool:
        result = await self.db.execute(
            select(ProjectFile)
            .join(CodeProject)
            .where(ProjectFile.id == file_id, CodeProject.user_id == user_id)
        )
        project_file = result.scalar_one_or_none()
        if not project_file:
            return False
        
        await self.db.delete(project_file)
        
        project = await self.get_project_by_id(project_file.project_id, user_id)
        if project:
            project.updated_at = datetime.utcnow()
        
        await self.db.commit()
        return True