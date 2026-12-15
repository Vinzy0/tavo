FROM python:3.11-slim AS base

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app

FROM base AS cloudrun
USER 10001:10001
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]

# Render and Compose use the default target. Only Render migrates shared Neon.
FROM base AS render
COPY alembic.ini .
COPY alembic ./alembic
CMD ["sh", "-c", "alembic upgrade head && python -m app.bootstrap_demo && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
