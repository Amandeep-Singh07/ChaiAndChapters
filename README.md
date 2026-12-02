# ChaiAndChapters

A cozy AI-powered book recommendation app and personal reading list tracker built with **Django + Django REST Framework**, **Google Gemini**, and a **React 18 + Vite + Tailwind CSS** frontend.

## Tech Stack

- **Frontend:** React 18, Vite, React Router (`react-router-dom`), Tailwind CSS v4 with CSS variables for light & dark mode
- **Backend:** Django 5, Django REST Framework, PyJWT (`httpOnly` cookie authentication), WhiteNoise
- **AI:** Google Gemini (`google-genai`)
- **Database:** SQLite in local development, PostgreSQL on Render (`DATABASE_URL`)

## Local Development Setup

### 1. Backend (Django)

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
python manage.py migrate
python manage.py runserver
```

Django runs at `http://127.0.0.1:8000`.

### 2. Frontend (Vite Dev Server)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api`, `/get-response`, and `/admin` to `http://127.0.0.1:8000`.

### 3. Production Build & Serving via Django

```bash
cd frontend
npm run build
cd ..
python manage.py collectstatic --noinput
python manage.py runserver
```

Django serves the built React SPA (`frontend/dist/index.html` and hashed assets) at `http://127.0.0.1:8000`.

## Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | Django cryptographic secret key | Dev fallback (set in prod) |
| `JWT_SECRET` | Secret used to sign HS256 JWT cookies | Falls back to `DJANGO_SECRET_KEY` |
| `GEMINI_API_KEY` | Google Gemini API key | `""` |
| `GEMINI_MODEL` | Primary Gemini model name | `gemini-3.6-flash` |
| `GOOGLE_CLIENT_ID` | Optional Google OAuth 2.0 Web Client ID for "Continue with Google" | `""` |
| `DEBUG` | Enable debug mode (`True`/`False`) | `True` |
| `ALLOWED_HOSTS` | Comma-separated allowed hostnames | `localhost,127.0.0.1` |
| `DATABASE_URL` | PostgreSQL connection string (prod) | Unset (uses SQLite) |
| `THROTTLE_RATE_ANON` | DRF anonymous rate limit | `30/min` |
| `THROTTLE_RATE_USER` | DRF authenticated user rate limit | `120/min` |
| `THROTTLE_RATE_AUTH` | Scoped limit for login/register | `10/min` |
| `THROTTLE_RATE_RECOMMENDATIONS` | Scoped limit for `/get-response` | `10/min` |

## Testing

Run Django unit & API tests:

```bash
python manage.py test
```

Build the React frontend to verify bundle compilation:

```bash
cd frontend && npm run build
```

## Deploying on Render

`render.yaml` defines the PostgreSQL database and web service.

> **Important Render Runtime Note:** Render's native `runtime: python` environment does not preinstall Node.js/`npm` by default. If the `cd frontend && npm ci && npm run build` step in `render.yaml` fails on Render because `npm` is missing, choose one of two options:
> 1. **Commit `frontend/dist`** (remove `frontend/dist/` from `.gitignore`, run `npm run build` locally before pushing, and remove the `cd frontend && npm ci && npm run build && cd ..` part from `render.yaml`).
> 2. **Use a Docker runtime** (`runtime: docker`) with a `Dockerfile` that installs both Python and Node.js.
