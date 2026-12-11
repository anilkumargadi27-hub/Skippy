# Skyppy · Intercity courier

**[Open the live Skyppy demo](https://skyppy-courier.onrender.com/)** · [API health](https://skyppy-courier.onrender.com/api/health)

A mobile-first internship demo by [Gadi Anilkumar](https://github.com/anilkumargadi27-hub). Compare delivery speeds, book a simulated shipment and ask policy questions with a verifiable source.

[Design](https://www.figma.com/design/w3tvwrf7qAfw4q5K6usOA4?node-id=1-2) · [FAQ](docs/FAQ.md) · [Evaluation](docs/TEST_RESULTS.md) · [Product note](docs/WRITEUP.pdf) · [Review guide](docs/INTERVIEW_PREPARATION.md)

![Local homepage](screenshots/home.png)

## Setup steps

Install Git, Python 3.12 and Node.js 24 with npm. No API key or separate database server is required.

### 1. Clone the repository

```sh
git clone https://github.com/anilkumargadi27-hub/Skippy.git
cd Skippy
```

### 2. Create and activate a Python environment

**Windows (Command Prompt)**

```bat
py -3.12 -m venv .venv
.venv\Scripts\activate.bat
```

**macOS or Linux**

```sh
python3.12 -m venv .venv
source .venv/bin/activate
```

### 3. Install dependencies and build the frontend

Run these commands from the folder containing this README.

```sh
python -m pip install -r backend/requirements.txt httpx==0.28.1
cd frontend
npm ci
npm run build
cd ..
```

### 4. Start the app

```sh
python -m uvicorn backend.main:app --port 8041 --no-access-log
```

Keep this terminal open. Visit [Skyppy](http://127.0.0.1:8041), [API documentation](http://127.0.0.1:8041/docs) or the [health check](http://127.0.0.1:8041/api/health). FastAPI serves both the frontend and backend. Stop the server with Ctrl+C.

Try asking “What is the maximum parcel weight?” and expand the source. Then ask “Does Skyppy provide insurance?” to see the handoff offer. Use fictional details for bookings.

### 5. Run the tests

From the repository root with the Python environment active, run the assessment and regression checks. They use a temporary database and regenerate the [FAQ](docs/FAQ.md), [results table](docs/TEST_RESULTS.md) and [CSV](docs/TEST_RESULTS.csv).

```sh
python -m backend.evaluate
```

For the Linux browser test, keep the server running on port 8041 and open a second terminal in the repository root. This test creates a demo booking and refreshes the screenshots.

```sh
cd frontend
npm test
```

For Docker and Render instructions, see the [deployment guide](docs/DEPLOYMENT.md).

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
