# Contributing to AI Code Reviewer

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## 🚀 Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/your-username/ai-code-reviewer.git`
3. Create a feature branch: `git checkout -b feature/amazing-feature`
4. Make your changes
5. Run tests and linting
6. Commit your changes: `git commit -m 'Add amazing feature'`
7. Push to your branch: `git push origin feature/amazing-feature`
8. Open a Pull Request

## 📋 Development Setup

### Prerequisites
- Docker 24+ and Docker Compose 2+
- Python 3.12+
- Node.js 20+
- Git

### Quick Start
```bash
# Using Makefile (recommended)
make dev

# Or manually
cd docker && docker-compose up -d
```

## 🏗 Project Structure

```
ai-code-reviewer/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── api/            # API endpoints
│   │   ├── core/           # Core configuration
│   │   ├── models/         # SQLAlchemy models
│   │   ├── schemas/        # Pydantic schemas
│   │   └── services/       # Business logic
│   └── tests/              # Unit and integration tests
├── frontend/               # Next.js frontend
│   ├── src/
│   │   ├── app/           # App Router pages
│   │   ├── components/    # React components
│   │   ├── context/       # React context
│   │   ├── hooks/         # Custom hooks
│   │   ├── lib/           # Utilities
│   │   └── types/         # TypeScript types
└── docker/                # Docker configuration
```

## ✅ Code Standards

### Backend (Python)
- Follow PEP 8 style guide
- Use type hints for all functions
- Format with `black` and `isort`
- Lint with `ruff` and `mypy`
- Write tests with `pytest`
- Docstrings for public functions

```bash
# Format code
make format

# Lint
make backend-lint

# Test
make backend-test
```

### Frontend (TypeScript/React)
- Use TypeScript strict mode
- Follow React best practices
- Use functional components with hooks
- Format with `prettier`
- Lint with `eslint`
- Write tests with `jest` and `react-testing-library`

```bash
# Format code
make format

# Lint
make frontend-lint

# Test
make frontend-test
```

## 🧪 Testing

### Backend Tests
```bash
# Run all tests
make backend-test

# Run with coverage
cd backend && pytest --cov=app --cov-report=html
```

### Frontend Tests
```bash
# Run all tests
make frontend-test

# Run with coverage
cd frontend && npm test -- --coverage
```

## 📝 Commit Messages

Follow conventional commits format:

```
type(scope): description

[optional body]

[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

Examples:
```
feat(auth): add GitHub OAuth support
fix(review): handle syntax errors in Python code
docs(api): update API documentation
style(frontend): format components with prettier
```

## 🔀 Pull Request Process

1. Ensure your PR targets the `develop` branch (or `main` for hotfixes)
2. Fill out the PR template completely
3. Ensure all CI checks pass
4. Request review from maintainers
5. Address review comments
6. Squash and merge when approved

### PR Checklist
- [ ] Tests pass
- [ ] Linting passes
- [ ] Type checking passes
- [ ] Documentation updated
- [ ] No breaking changes (or documented)
- [ ] Changelog updated (for significant changes)

## 🐛 Reporting Bugs

Use GitHub Issues with the bug report template:
1. Clear description of the bug
2. Steps to reproduce
3. Expected vs actual behavior
4. Environment details (OS, browser, versions)
5. Screenshots if applicable

## 💡 Feature Requests

Use GitHub Issues with the feature request template:
1. Clear description of the feature
2. Use case / problem it solves
3. Proposed implementation (if any)
4. Alternatives considered

## 🔒 Security

If you discover a security vulnerability, please email security@aicodereviewer.uz instead of opening a public issue.

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

## 🤝 Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](https://www.contributor-covenant.org/version/2/1/code_of_conduct/). By participating, you agree to uphold this code.

---

Thank you for contributing! 🎉