# 🏙️ RepoCity

**Explore any GitHub repository as a 3D city.** Every file is a building, every folder a district, and AI explains any file you click.

![RepoCity screenshot](docs/screenshot.png)

## ✨ Features
- **3D city view:** building height = file size, colour = language, districts = folders (treemap layout)
- **AI file summaries:** click a building to see what the file does, why it exists, key points and connected files
- **Verified connections:** AI-suggested related files are checked against the real repo, so invented files are removed
- **Smart caching:** repo data cached for 24 hours, summaries cached per file version (git SHA)
- **Resilient AI calls:** automatic retry on busy servers, fallback model, and request deduplication

## 🛠️ Tech Stack
| Layer | Tech |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS, React Three Fiber, Drei |
| Backend | Node.js, Express 5, TypeScript, Zod |
| Database | PostgreSQL (Neon) |
| APIs | GitHub REST API, Google Gemini API |

## 🧱 How it works
1. User enters a repo (`owner/repo` or GitHub link)
2. Backend checks the cache, otherwise fetches the file tree from GitHub and filters noise (`node_modules`, images, lock files)
3. Frontend builds a treemap: each folder gets space by its file count, recursively
4. Clicking a building requests an AI summary: cache → GitHub file content → Gemini → validate → save

## 🚀 Run locally

### Backend
```bash
cd backend
npm install
cp .env.example .env   # add DATABASE_URL, GITHUB_TOKEN, GEMINI_API_KEY
npm run db:migrate
npm run dev            # http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
echo NEXT_PUBLIC_API_URL=http://localhost:5000 > .env.local
npm run dev            # http://localhost:3000
```

## 📡 API
| Method | Route | Description |
|---|---|---|
| GET | `/api/health` | Server and database status |
| GET | `/api/repos/:owner/:repo` | Repository file tree (`?refresh=true` to skip cache) |
| GET | `/api/repos/:owner/:repo/summary?path=` | AI summary of one file |

## 🗺️ Roadmap
- [ ] AI Tour: guided camera flight through the most important files
- [ ] Lines between connected buildings
- [ ] Private repos with GitHub login
- [ ] Live deployment

## 👤 Author
**Muhammad Hussain**, Software Engineering student at Iqra University