# Question Bank App

A scaffolded backend for AI-driven question generation, staging review, and question paper template creation.

## Features

- AI question generation engine with structured payload support
- Review state for generated questions before committing to the permanent bank
- CRUD operations for staged questions
- Permanent question storage in MariaDB using Prisma
- Paper template creator with section rules and variant generation

## Getting Started

1. Copy `.env.example` to `.env` and update values.
2. Start MariaDB with Docker:

```bash
cd question-bank-app
docker compose up -d
```

3. Install dependencies:

```bash
npm install
```

4. Initialize Prisma and migrate schema:

```bash
npx prisma generate
npx prisma migrate dev --name init
```

5. Start the development server:

```bash
npm run dev
```

## API Endpoints

### Questions

- `POST /api/questions/generate` — generate and stage questions
- `GET /api/questions/staging` — list staged review questions
- `PUT /api/questions/staging/:id` — update a staged question
- `DELETE /api/questions/staging/:id` — delete a staged question
- `POST /api/questions/staging/:id/regen` — regenerate a staged question
- `POST /api/questions/staging/:id/commit` — move a staged question into the permanent bank
- `GET /api/questions` — list published questions
- `GET /api/questions/:id` — get published question by id

### Papers

- `POST /api/papers` — create a paper template with sections
- `GET /api/papers` — list templates
- `POST /api/papers/:id/variants` — generate 3 variants of the paper structure

## Notes

- If `OLLAMA_API_URL` is configured, the scaffold attempts to call an Ollama-compatible endpoint.
- If the external AI call fails, the service falls back to placeholder question generation.
- The paper variant generator selects questions from the permanent bank using section criteria.

## Frontend UI

- A minimal frontend is available at the root URL after starting the server.
- Access it via `http://localhost:4000/`.
- Use the Generate & Review tab to create staged questions and commit them into the question bank.
- Use the Paper Templates tab to define template sections and generate paper variants.
