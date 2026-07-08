# CamShield — Backend (Django REST API)

The Application Layer. Handles auth, scan requests, and history, calling the
FastAPI ML service (`../ml_service`) for predictions.

## Setup
```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # then edit
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 8000
```
The ML service must also be running (see ../ml_service).

## Endpoints
| Method | Path                | Auth | Purpose                    |
|--------|---------------------|------|----------------------------|
| POST   | /api/auth/register  | no   | Create a citizen account   |
| POST   | /api/auth/login     | no   | Get JWT access + refresh    |
| POST   | /api/auth/refresh   | no   | Refresh access token        |
| GET    | /api/auth/me        | yes  | Current user profile        |
| POST   | /api/scan/sms       | yes  | Analyse an SMS              |
| POST   | /api/scan/url       | yes  | Analyse a URL               |
| GET    | /api/scan/history   | yes  | Your past scans             |
| POST   | /api/scan/batch     | yes  | Queue a bulk scan (async)   |
| GET    | /api/scan/task/<id> | yes  | Poll a queued task          |
| GET    | /api/health         | no   | Liveness                    |

## Auth example
```bash
TOKEN=$(curl -s -X POST localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"me","password":"..."}' | python -c "import sys,json;print(json.load(sys.stdin)['access'])")

curl -X POST localhost:8000/api/scan/url \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"url":"http://mtn-momo.verify.tk/login"}'
```

## Tests
```bash
pytest          # 10 tests, ML service mocked
```

## Roles
`user` (default), `analyst`, `institution`, `admin`. Public registration always
creates `user`; elevated roles are assigned by an admin.

## Running the full stack with Docker
From the project root (where docker-compose.yml lives):
```bash
docker compose up --build
```
This starts Postgres, Redis, the FastAPI ML service, Django (web), and a Celery
worker. The API is at http://localhost:8000, the ML service at :8001.

## Async (Celery) — running without Docker
```bash
# terminal 1: redis
redis-server
# terminal 2: celery worker
celery -A camshield_api worker -l info
# terminal 3: django
python manage.py runserver
```
