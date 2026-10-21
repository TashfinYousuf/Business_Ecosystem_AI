# backend/Dockerfile
FROM python:3.12-slim

WORKDIR /app

# Install system dependencies for psycopg2 and image processing
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source code
COPY . .

# Run schema healer and start FastAPI production server
EXPOSE 8000
CMD ["sh", "-c", "python3 manage_db.py && uvicorn core-api.main:app --host 0.0.0.0 --port 8000 --workers 2"]