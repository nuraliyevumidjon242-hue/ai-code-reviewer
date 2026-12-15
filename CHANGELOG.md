# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial project structure and architecture
- Backend with FastAPI, PostgreSQL, Redis
- Frontend with Next.js 14, React 18, TypeScript
- AI integration with Google Gemini API
- Code review functionality (syntax, logic, security, performance)
- Interactive AI Tutor with chat interface
- Big O complexity analysis with AST
- OAuth authentication (Google, GitHub)
- Project management and code history
- Docker support for development and production
- CI/CD pipeline with GitHub Actions

### Changed
- N/A

### Deprecated
- N/A

### Removed
- N/A

### Fixed
- N/A

### Security
- N/A

## [1.0.0] - 2024-01-15

### Added
- **Core Features**
  - AI-powered code review for Python, JavaScript, TypeScript
  - Static analysis integration (Ruff, Pylint, ESLint)
  - AI Tutor with Socratic teaching method
  - Big O complexity analysis with confidence levels
  - Code optimization suggestions with diffs
  - Multi-language support (O'zbek, English)

- **Authentication & Authorization**
  - JWT-based authentication
  - Google OAuth 2.0
  - GitHub OAuth 2.0
  - Role-based access control (Guest, User, Premium, Admin)
  - Usage limits and rate limiting

- **Project Management**
  - Create and manage code projects
  - File upload and editing
  - Public/private project visibility
  - Project sharing capabilities

- **History & Analytics**
  - Complete review history
  - Statistics dashboard
  - Export functionality
  - Search and filtering

- **Technical Infrastructure**
  - PostgreSQL with async SQLAlchemy
  - Redis for caching and task queues
  - Docker Compose for development
  - Production-ready Docker setup with Nginx
  - GitHub Actions CI/CD pipeline
  - Database migrations with Alembic

- **Security**
  - Input validation and sanitization
  - Secure password hashing (bcrypt)
  - CORS and CSP headers
  - Rate limiting on API endpoints
  - No code execution on main server

### Changed
- N/A

### Deprecated
- N/A

### Removed
- N/A

### Fixed
- N/A

### Security
- Implemented secure authentication flow
- Added rate limiting for auth endpoints
- Configured security headers
- Validated all user inputs

---

## Release Types

- **Major** (X.0.0): Breaking changes, major new features
- **Minor** (X.Y.0): New features, backward compatible
- **Patch** (X.Y.Z): Bug fixes, backward compatible

## Upgrade Guide

### From 0.x to 1.0.0
This is the initial release. No upgrade needed.

---

## Links

- [GitHub Releases](https://github.com/your-org/ai-code-reviewer/releases)
- [Documentation](https://docs.aicodereviewer.uz)
- [API Reference](https://api.aicodereviewer.uz/docs)