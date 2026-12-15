from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class CodeProject(Base):
    __tablename__ = "code_projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )

    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    language = Column(String(50), nullable=False)

    is_public = Column(Integer, default=0, nullable=False)  # 0: private, 1: public

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user = relationship("User", back_populates="projects")
    reviews = relationship("Review", back_populates="project")
    files = relationship(
        "ProjectFile", back_populates="project", cascade="all, delete-orphan"
    )


class ProjectFile(Base):
    __tablename__ = "project_files"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer, ForeignKey("code_projects.id", ondelete="CASCADE"), nullable=False
    )

    filename = Column(String(255), nullable=False)
    path = Column(String(500), nullable=True)
    content = Column(Text, nullable=False)
    language = Column(String(50), nullable=False)
    size = Column(Integer, nullable=False)

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    project = relationship("CodeProject", back_populates="files")

    __table_args__ = (Index("ix_project_files_project", "project_id"),)
