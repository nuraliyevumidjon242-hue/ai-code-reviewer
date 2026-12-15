.PHONY: help dev build test lint clean docker-up docker-down docker-logs migrate

# Default target
help:
	@echo "AI Code Reviewer - Development Commands"
	@echo ""
	@echo "Development:"
	@echo "  make dev           Start development environment (Docker Compose)"
	@echo "  make dev-backend   Start only backend services"
	@echo "  make dev-frontend  Start only frontend services"
	@echo ""
	@echo "Backend:"
	@echo "  make backend-install   Install backend dependencies"
	@echo "  make backend-run       Run backend locally"
	@echo "  make backend-test      Run backend tests"
	@echo "  make backend-lint      Run backend linting"
	@echo "  make migrate           Run database migrations"
	@echo "  make migrate-create    Create new migration"
	@echo ""
	@echo "Frontend:"
	@echo "  make frontend-install  Install frontend dependencies"
	@echo "  make frontend-run      Run frontend locally"
	@echo "  make frontend-test     Run frontend tests"
	@echo "  make frontend-lint     Run frontend linting"
	@echo "  make frontend-build    Build frontend for production"
	@echo ""
	@echo "Docker:"
	@echo "  make docker-up         Start all services with Docker Compose"
	@echo "  make docker-down       Stop all services"
	@echo "  make docker-logs       View logs"
	@echo "  make docker-build      Build Docker images"
	@echo "  make docker-prod       Start production environment"
	@echo ""
	@echo "Utilities:"
	@echo "  make clean             Clean up generated files"
	@echo "  make format            Format code (backend + frontend)"

# Development
dev: docker-up

dev-backend:
	cd docker && docker-compose up -d postgres redis
	cd backend && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt
	cd backend && uvicorn app.main:app --reload

dev-frontend:
	cd frontend && npm install
	cd frontend && npm run dev

# Backend
backend-install:
	cd backend && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt

backend-run:
	cd backend && source venv/bin/activate && uvicorn app.main:app --reload

backend-test:
	cd backend && source venv/bin/activate && pytest tests/ -v

backend-lint:
	cd backend && source venv/bin/activate && black --check . && isort --check . && mypy app/ && ruff check .

migrate:
	cd backend && source venv/bin/activate && alembic upgrade head

migrate-create:
	cd backend && source venv/bin/activate && alembic revision --autogenerate -m "$(MSG)"

# Frontend
frontend-install:
	cd frontend && npm install

frontend-run:
	cd frontend && npm run dev

frontend-test:
	cd frontend && npm test

frontend-lint:
	cd frontend && npm run lint

frontend-build:
	cd frontend && npm run build

# Docker
docker-up:
	cd docker && docker-compose up -d

docker-down:
	cd docker && docker-compose down

docker-logs:
	cd docker && docker-compose logs -f

docker-build:
	cd docker && docker-compose build

docker-prod:
	cd docker && docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Clean
clean:
	cd backend && rm -rf venv __pycache__ .pytest_cache .coverage htmlcov *.egg-info dist build
	cd frontend && rm -rf node_modules .next out dist
	cd docker && docker-compose down -v

# Format
format:
	cd backend && source venv/bin/activate && black . && isort .
	cd frontend && npx prettier --write .