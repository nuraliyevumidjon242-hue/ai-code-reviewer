# AI Code Reviewer & Interactive Tutor

Sun'iy intellekt asosida kod tahlili, xatolarni tushuntirish va interaktiv o'qitish platformasi.

## 🚀 Xususiyatlar

- **AI Kod Reviyusi**: Sintaksis, mantiqiy xatolar, xavfsizlik zaifliklari, samaradorlik va best practice tavsiyalari
- **Interaktiv AI O'qituvchi**: Virtual dasturlash ustozi bilan suhbat, kodni qatorma-qator tushuntirish
- **Big O Analizatori**: AST va statik tahlil asosida vaqt va xotira murakkabligini baholash
- **Kod Optimallashtirish**: Yaxshilangan kod variantlari va izohlar
- **Ko'p Til Qo'llab-Quvvatlash**: Python, JavaScript, TypeScript
- **Monaco Editor**: Professional kod muharriri (VS Code editorki)
- **OAuth Autentifikatsiya**: Google va GitHub orqali kirish
- **Tahlil Tarixi**: Barcha reviyular saqlanib, statistika ko'rsatiladi

## 🛠 Texnologiyalar

### Frontend
- Next.js 14 (App Router)
- React 18 + TypeScript
- Tailwind CSS
- Monaco Editor (@monaco-editor/react)
- TanStack Query
- NextAuth.js

### Backend
- Python 3.12 + FastAPI
- PostgreSQL 16 + SQLAlchemy 2.0 (async)
- Redis 7
- Google Gemini AI
- Ruff, Pylint, ESLint (statik tahlil)
- JWT autentifikatsiya

### Infrastructure
- Docker + Docker Compose
- Nginx (production)

## 📋 Talablar

- Docker 24+ va Docker Compose 2+
- Google Gemini API kaliti (https://makersuite.google.com/app/apikey)
- Google OAuth credentials (Google Cloud Console)
- GitHub OAuth credentials (GitHub Developer Settings)

## 🚀 Tez Ishga Tushirish

### 1. Repository klonlash
```bash
git clone <repository-url>
cd ai-code-reviewer
```

### 2. Environment fayllarni sozlash
```bash
# Backend
cp backend/.env.example backend/.env
# .env faylini tahrirlang va API kalitlarini kiriting

# Frontend
cp frontend/.env.example frontend/.env.local
```

### 3. Docker Compose bilan ishga tushirish
```bash
cd docker
docker-compose up -d --build
```

### 4. Brauzerda ochish
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## ⚙️ Konfiguratsiya

### Asosiy environment o'zgaruvchilari (backend/.env)

```env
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
```

### OAuth Sozlash

#### Google OAuth
1. [Google Cloud Console](https://console.cloud.google.com/) ga kiring
2. Yangi loyiha yarating yoki tanlang
3. APIs & Services > Credentials > Create Credentials > OAuth client ID
4. Application type: Web application
5. Authorized redirect URIs: `http://localhost:3000/auth/callback/google`
6. Client ID va Client Secret ni `.env` ga qo'shing

#### GitHub OAuth
1. [GitHub Developer Settings](https://github.com/settings/developers) ga kiring
2. New OAuth App
3. Authorization callback URL: `http://localhost:3000/auth/callback/github`
4. Client ID va Client Secret ni `.env` ga qo'shing

## 📁 Loyiha Tuzilishi

```
ai-code-reviewer/
├── docker/
│   └── docker-compose.yml
├── backend/
│   ├── app/
│   │   ├── api/           # API endpoints
│   │   ├── core/          # Config, database, security
│   │   ├── models/        # SQLAlchemy models
│   │   ├── schemas/       # Pydantic schemas
│   │   ├── services/      # Business logic
│   │   └── main.py        # FastAPI app
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/           # Next.js App Router pages
│   │   ├── components/    # React components
│   │   ├── context/       # React context
│   │   ├── hooks/         # Custom hooks
│   │   ├── lib/           # Utilities, API client
│   │   └── types/         # TypeScript types
│   ├── package.json
│   ├── Dockerfile
│   └── .env.example
└── README.md
```

## 🔧 Development

### Backend development
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# .env ni tahrirlang
uvicorn app.main:app --reload
```

### Frontend development
```bash
cd frontend
npm install
cp .env.example .env.local
# .env.local ni tahrirlang
npm run dev
```

### Testlar
```bash
# Backend
cd backend
pytest

# Frontend
cd frontend
npm run test
```

## 📚 API Endpoints

### Autentifikatsiya
- `POST /api/auth/register` - Ro'yxatdan o'tish
- `POST /api/auth/login` - Kirish
- `GET /api/auth/me` - Joriy foydalanuvchi
- `PATCH /api/auth/me` - Profilni yangilash
- `GET /api/auth/google` - Google OAuth URL
- `GET /api/auth/github` - GitHub OAuth URL
- `POST /api/auth/callback/{provider}` - OAuth callback

### Kod Tahlili
- `POST /api/review/analyze` - Kodni tahlil qilish
- `GET /api/review/{id}` - Tahlil natijasini olish
- `GET /api/review/` - Tahlillar ro'yxati
- `POST /api/review/explain` - Kodni tushuntirish
- `POST /api/review/optimize` - Kodni optimallashtirish
- `POST /api/review/complexity` - Big O analizi

### Loyihalar
- `POST /api/projects/` - Loyiha yaratish
- `GET /api/projects/` - Loyihalar ro'yxati
- `GET /api/projects/{id}` - Loyiha tafsilotlari
- `PATCH /api/projects/{id}` - Loyihani yangilash
- `DELETE /api/projects/{id}` - Loyihani o'chirish

### AI O'qituvchi Chat
- `POST /api/chat/sessions` - Sessiya yaratish
- `GET /api/chat/sessions` - Sessiyalar ro'yxati
- `POST /api/chat/message` - Xabar yuborish

## 🔒 Xavfsizlik

- Foydalanuvchi kodi serverda bevosita bajarilmaydi
- API kalitlari faqat serverda saqlanadi
- JWT tokenlar HttpOnly cookie'larda
- Rate limiting va input validation
- CORS sozlamalari
- SQL injection himoyasi (SQLAlchemy ORM)

## 🚀 Production Deploy

### Docker Compose (Production)
```bash
cd docker
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Environment o'zgaruvchilarni o'zgartiring:
- `ENVIRONMENT=production`
- `DEBUG=False`
- `JWT_SECRET` - kuchli random string
- `FRONTEND_URL` - production domain
- SSL sertifikatlari (Let's Encrypt yoki o'zingizni)

## 📝 License

MIT License - details in [LICENSE](LICENSE) file.

## 🤝 Hissa Qo'shish

1. Fork qiling
2. Feature branch yarating (`git checkout -b feature/amazing-feature`)
3. O'zgarishlarni commit qiling (`git commit -m 'Add amazing feature'`)
4. Branch ni push qiling (`git push origin feature/amazing-feature`)
5. Pull Request oching

## 📞 Aloqa

- GitHub Issues: [Issues](https://github.com/your-repo/issues)
- Email: support@aicodereviewer.uz

---

**AI Code Reviewer** - Kodiz sifatini oshiring, AI yordamida o'rganing! 🚀