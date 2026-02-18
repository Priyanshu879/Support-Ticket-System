# Support Ticket System

A Support ticket management system with LLM-powered auto-classification.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Django 4.2 + Django REST Framework |
| Database | PostgreSQL via Neon (external managed) |
| LLM | Google Gemini 2.0 Flash |
| Frontend | React 18 + Vite |
| HTTP Client | Axios |
| Containerization | Docker + Docker Compose |

---

## Project Structure

```
.
├── backend/
│   ├── config/             # Django project settings, URLs, WSGI
│   ├── tickets/            # Core app: models, views, serializers, services
│   ├── Dockerfile
│   ├── entrypoint.sh       # Auto-migrates then starts server
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/client.js   # Axios instance
│   │   ├── pages/          # TicketList, TicketCreate, Stats
│   │   └── App.jsx         # Router + nav
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── .env.example
```

---

## Setup

### 1. Clone and configure environment

```bash
git clone <repo-url>
cd support-ticket-system

cp .env.example .env
```

Edit `.env` with your values:

```env
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1,0.0.0.0

# Neon PostgreSQL connection string
DATABASE_URL=postgresql://user:password@host.neon.tech/dbname?sslmode=require

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# Google Gemini — free tier at https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your-gemini-api-key-here
```

### 2. Run

```bash
docker-compose up --build
```

That's it. No other steps.

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000/api/ |
| Django Admin | http://localhost:8000/admin/ |

### First-time migration

Migrations run automatically on every backend startup via `entrypoint.sh`. To generate a new migration after a model change:

```bash
docker-compose run --rm backend python manage.py makemigrations tickets
```

---

## API Endpoints

### Tickets

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/tickets/` | List all tickets (paginated, newest first) |
| `POST` | `/api/tickets/` | Create a new ticket |
| `PATCH` | `/api/tickets/<id>/` | Update ticket fields (e.g. status) |
| `GET` | `/api/tickets/stats/` | Aggregated statistics |
| `POST` | `/api/tickets/classify/` | LLM-powered category + priority suggestion |

### Filtering & Search

```
GET /api/tickets/?category=billing
GET /api/tickets/?priority=high&status=open
GET /api/tickets/?search=invoice
GET /api/tickets/?category=technical&priority=critical&search=login
```

All filters are combinable. Search runs against `title` and `description`.

### Stats response shape

```json
{
  "total_tickets": 42,
  "open_tickets": 18,
  "avg_tickets_per_day": 3.5,
  "priority_breakdown": { "low": 5, "medium": 12, "high": 20, "critical": 5 },
  "category_breakdown": { "billing": 10, "technical": 22, "account": 6, "general": 4 }
}
```

### Classify request / response

```json
// POST /api/tickets/classify/
{ "description": "I was charged twice this month" }

// Response
{ "suggested_category": "billing", "suggested_priority": "high" }
```

---

## LLM Integration

**Model:** Google Gemini 2.0 Flash

**Why Gemini over OpenAI:**
- Free tier suitable for development and classification tasks — no billing required
- `response_mime_type: application/json` enforces structured output natively
- `temperature: 0` ensures deterministic, reproducible classifications

**How it works:**
When a user types a ticket description (15+ characters), the frontend debounces 800ms then calls `POST /api/tickets/classify/`. Gemini receives a structured prompt and returns a JSON object with `category` and `priority`. The values are validated against the allowed choices before being returned — any unexpected value is replaced with `null`.

**Failure handling:**

If the Gemini API key is missing or the API call fails, the system returns null suggestions. Ticket submission remains fully functional.


---

## Design Decisions

**Database constraints enforced at two levels**
Django's `CheckConstraint` in `Meta.constraints` generates PostgreSQL `CHECK` constraints in the migration. Invalid values are rejected by the database even if application-level validation is bypassed.

**Stats endpoint uses a single ORM aggregate query**
All counts (total, open, per-priority, per-category) are computed in one `aggregate()` call using conditional `Count(filter=Q(...))`. No Python loops, no N+1 queries.

**Entrypoint pattern (ENTRYPOINT + CMD)**
The `entrypoint.sh` runs setup (migration) then delegates to `exec "$@"`. `CMD` provides the default command (`runserver`). This allows `docker-compose run --rm backend python manage.py <command>` to work without bypassing the migration step.

**LLM as advisory only**
Classification suggestions prefill the form dropdowns but the user always has the final choice. Null suggestions (on LLM failure) simply leave the dropdowns empty — no UX degradation.

**No authentication:**
Authentication is intentionally omitted as it is out of scope for this assessment.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `SECRET_KEY` | Yes | Django secret key |
| `DEBUG` | Yes | `True` for development |
| `ALLOWED_HOSTS` | Yes | Comma-separated hostnames |
| `DATABASE_URL` | Yes | Full PostgreSQL connection string |
| `CORS_ALLOWED_ORIGINS` | Yes | Comma-separated frontend origins |
| `GEMINI_API_KEY` | No | Gemini API key — LLM features disabled if absent |
