# Render deployment

Push main to anilkumargadi27-hub/Skippy. Connect the repository in Render and apply render.yaml as a Blueprint. Verify the free plan, Docker runtime, main branch, health path /api/health and commit-triggered deploys before applying. The Dockerfile compiles Vite, copies dist into the Python image and starts Uvicorn on the injected PORT. DB_PATH defaults to /tmp/skyppy.db in Docker. The example environment file is illustrative. No secrets or paid integrations are needed.

For local Docker verification run docker build -t skyppy . and docker run --rm -p 8000:8000 skyppy. For hosted verification check /api/health, then run BASE_URL with the actual origin as an environment variable for npm test from frontend on Linux. This creates demo records. Commit a verified demo link in README and compare the new Git SHA to the next live deploy. A blueprint alone does not prove a deployment.
