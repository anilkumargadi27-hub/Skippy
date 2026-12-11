# Skyppy · Intercity courier

**[Open the live Skyppy demo](https://skyppy-courier.onrender.com/)** · [API health](https://skyppy-courier.onrender.com/api/health)

A mobile-first internship demo by [Gadi Anilkumar](https://github.com/anilkumargadi27-hub). Compare delivery speeds, book a simulated shipment and ask policy questions with a verifiable source.

[Design](https://www.figma.com/design/w3tvwrf7qAfw4q5K6usOA4?node-id=1-2) · [FAQ](docs/FAQ.md) · [Evaluation](docs/TEST_RESULTS.md) · [Product note](docs/WRITEUP.pdf) · [Review guide](docs/INTERVIEW_PREPARATION.md)

![Local homepage](screenshots/home.png)

## Run locally

Use Python 3.12 and Node 24. From the repository root in an activated Python environment run

```sh
pip install -r backend/requirements.txt httpx==0.28.1
cd frontend
npm ci
npm run build
cd ..
python -m backend.evaluate
python -m uvicorn backend.main:app --port 8041 --no-access-log
```

Open http://127.0.0.1:8041 and use fictional data. In another Linux terminal run `cd frontend && npm test` for the Chromium flow. It creates a simulated booking and refreshes screenshots. The Python evaluation writes the table and CSV against an isolated database.

## System

```mermaid
flowchart TD
  UI[React and Vite] --> API[FastAPI]
  API --> R[NumPy retrieval]
  R --> KB[15 FAQ records]
  API --> Q[Quote and booking rules]
  Q --> DB[Temporary SQLite]
  API --> S[Demo support tickets]
  S --> DB
```

FastAPI serves the SPA and JSON on one origin. See /docs for interactive schemas. GET /api/health and /api/faqs expose status and content. POST /api/chat accepts question and optional previous FAQ ID. POST /api/quotes and /api/bookings validate parcel inputs. GET /api/tracking/{id} or /api/bookings/{id} reads a simulation. POST /api/bookings/{id}/cancel checks the cutoff. POST /api/support stores only a topic.

## Retrieval and response

```mermaid
flowchart LR
  Q[Question] --> E[Latent and sparse vectors] --> R[Rank and validate] --> A[Cite or decline]
```

[Retrieval details](docs/RAG_ARCHITECTURE.md) · [Render setup](docs/DEPLOYMENT.md) · [AI disclosure](docs/AI_DISCLOSURE.md)

![Mobile support](screenshots/chat.png)

## Demo boundaries

Policies are fictional. Tracking advances every 30 seconds independently of pickup date. No real payments, parcel dispatch, refund transfer or human contact occur. Do not enter real customer data. Anyone holding a private ID can see or cancel the demo before pickup. Name, phone and address fields are validated but not stored. Records disappear when the temporary disk resets. No API keys are required.

Before real use add account authorization, durable encrypted storage, real carrier events, monitoring and evaluation with independent customer queries.
