# Optional: run the backend in a container (local Docker or Render's Docker runtime).
# The render.yaml Blueprint uses the native Python runtime and does NOT need this.
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

ENV PORT=8000
EXPOSE 8000

# Shell form so $PORT is expanded at runtime (Render injects it).
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT}
