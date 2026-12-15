
AI Code Reviewer & Interactive Tutor

An AI-powered code analysis, error explanation, and interactive learning platform.

🚀 Features

• AI Code Review: Syntax, logical errors, security vulnerabilities, performance, and best practice recommendations
• Interactive AI Tutor: Chat with a virtual programming mentor, line-by-line code explanations
• Big O Analyzer: Time and space complexity estimation based on AST and static analysis
• Code Optimization: Improved code variants and explanations
• Multi-Language Support: Python, JavaScript, TypeScript
• Monaco Editor: Professional code editor (VS Code editor)
• OAuth Authentication: Sign in via Google and GitHub
• Analysis History: All reviews are saved and displayed with statistics

🛠 Technologies


Frontend

• Next.js 14 (App Router)
• React 18 + TypeScript
• Tailwind CSS
• Monaco Editor (@monaco-editor/react)
• TanStack Query
• NextAuth.js

Backend

• Python 3.12 + FastAPI
• PostgreSQL 16 + SQLAlchemy 2.0 (async)
• Redis 7
• Google Gemini AI
• Ruff, Pylint, ESLint (static analysis)
• JWT authentication

Infrastructure

• Docker + Docker Compose
• Nginx (production)

📋 Prerequisites

• Docker 24+ and Docker Compose 2+
• Google Gemini API key (https://makersuite.google.com/app/apikey)
• Google OAuth credentials (Google Cloud Console)
• GitHub OAuth credentials (GitHub Developer Settings)

🚀 Quick Start


1. Clone the repository

bash
git clone <repository-url>
cd ai-code-reviewer
Use code with caution.

2. Configure environment files

bash
# Backend
cp backend/.env.example backend/.env
# Edit the .env file and enter your API keys

# Frontend
cp frontend/.env.example frontend/.env.local
Use code with caution.

3. Run with Docker Compose

bash
cd docker
docker-compose up -d --build
Use code with caution.

4. Open in browser

• Frontend: http://localhost:3000
• Backend API: http://localhost:8000
• API Docs: http://localhost:8000/docs

⚙️ Configuration


Main environment variables (backend/.env)

env
# Database
POSTGRES_USER=ai_reviewer
POSTGRES_PASSWORD=your_secure_password
POSTGRES_DB=ai_reviewer
DATABASE_URL=postgresql+asyncpg://ai_reviewer:your_secure_password@postgres:5432/ai_reviewer

# Redis
REDIS_URL=redis://redis:6379

# JWT
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# GitHub OAuth
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# Frontend URL
FRONTEND_URL=http://localhost:3000

# AI Provider - Google Gemini
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-1.5-pro
Use code with caution.

OAuth Setup


Google OAuth

1. Log in to Google Cloud Console
2. Create or select a new project
3. APIs & Services > Credentials > Create Credentials > OAuth client ID
4. Application type: Web application
5. Authorized redirect URIs: http://localhost:3000/auth/callback/google
6. Add the Client ID and Client Secret to .env

GitHub OAuth

1. Log in to GitHub Developer Settings
2. New OAuth App
3. Authorization callback URL: http://localhost:3000/auth/callback/github
4. Add the Client ID and Client Secret to .env

📁 Project Structure

Show Code
Download diagram SVG

🔧 Development


Backend development

bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env
uvicorn app.main:app --reload
Use code with caution.

Frontend development

bash
cd frontend
npm install
cp .env.example .env.local
# Edit .env.local
npm run dev
Use code with caution.

Tests

bash
# Backend
cd backend
pytest

# Frontend
cd frontend
npm run test
Use code with caution.

📚 API Endpoints


Authentication

• POST /api/auth/register - Register
• POST /api/auth/login - Log in
• GET /api/auth/me - Current user
• PATCH /api/auth/me - Update profile
• GET /api/auth/google - Google OAuth URL
• GET /api/auth/github - GitHub OAuth URL
• POST /api/auth/callback/{provider} - OAuth callback

Code Analysis

• POST /api/review/analyze - Analyze code
• GET /api/review/{id} - Get analysis result
• GET /api/review/ - List of analyses
• POST /api/review/explain - Explain code
• POST /api/review/optimize - Optimize code
• POST /api/review/complexity - Big O analysis

Projects

• POST /api/projects/ - Create project
• GET /api/projects/ - List of projects
• GET /api/projects/{id} - Project details
• PATCH /api/projects/{id} - Update project
• DELETE /api/projects/{id} - Delete project

AI Tutor Chat

• POST /api/chat/sessions - Create session
• GET /api/chat/sessions - List of sessions
• POST /api/chat/message - Send message

🔒 Security

• User code is not executed directly on the server
• API keys are stored only on the server
• JWT tokens in HttpOnly cookies
• Rate limiting and input validation
• CORS settings
• SQL injection protection (SQLAlchemy ORM)

🚀 Production Deploy


Docker Compose (Production)

bash
cd docker
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
Use code with caution.

Update environment variables:

• ENVIRONMENT=production
• DEBUG=False
• JWT_SECRET - strong random string
• FRONTEND_URL - production domain
• SSL certificates (Let's Encrypt or your own)

📝 License

MIT License - details in LICENSE file.

🤝 Contributing

1. Fork the repository
2. Create a feature branch (git checkout -b feature/amazing-feature)
3. Commit your changes (git commit -m 'Add amazing feature')
4. Push the branch (git push origin feature/amazing-feature)
5. Open a Pull Request

📞 Contact

• GitHub Issues: Issues
• Email: nuraliyevumidjon1993@gmail.com
