# SynapseOS deployment

## Docker Compose

The repository includes a complete local production-style stack. First create a private environment file from the template and replace all placeholder values with strong unique secrets:

```bash
cp .env.example .env
chmod 600 .env
```

Then build and start the stack:

```bash
docker compose up -d --build
docker compose exec backend npm run db:seed
```

Services:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`
- AI Engine: `http://localhost:8000`
- PostgreSQL: `localhost:5432`

The backend container applies Prisma migrations before starting. Admin credentials come from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`. Keep the file private, and change the seed password before using real company data.

The app services are available on `localhost:3000`, `localhost:5000`, and `localhost:8000`. Stop them with `docker compose down`; database data remains in the named volume. `docker compose down -v` also deletes the database volume and its data.

AI commands require a reachable OpenAI-compatible provider. The example `.env` uses Ollama on the host; install/start Ollama and pull the configured model, or set a provider URL, model, and valid API key before expecting AI commands to run.

## Hosted deployment

The frontend is Next.js standalone output. The backend requires Node.js 20+, PostgreSQL 15+, and the migration command. The AI Engine requires Python 3.11+.

Set these environment variables per service:

### Backend

- `DATABASE_URL`
- `JWT_SECRET`
- `FRONTEND_URL`
- `AI_ENGINE_URL`
- `AI_ENGINE_INTERNAL_SECRET`
- `SEED_ADMIN_EMAIL`
- `SEED_ADMIN_PASSWORD`

Run `npx prisma migrate deploy` before starting the backend, then start `dist/src/server.js`.

### Frontend

Set `NEXT_PUBLIC_API_URL` at build time to the public backend `/api/v1` URL, then run the standalone image or `npm run build && npm start`.

### AI Engine

Set `BACKEND_INTERNAL_URL`, `AI_ENGINE_INTERNAL_SECRET`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`, and `AI_REQUEST_TIMEOUT_SECONDS`.

## Production checks

- Use HTTPS for every public service.
- Keep all provider keys and JWT secrets server-side.
- Restrict CORS to exact frontend origins.
- Backup PostgreSQL before migrations.
- Replace seed credentials and rotate secrets before real data is imported.
