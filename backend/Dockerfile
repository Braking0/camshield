FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# psycopg2 needs a compiler + libpq at build time
RUN apt-get update && apt-get install -y --no-install-recommends \
        gcc libpq-dev && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000
CMD ["gunicorn", "camshield_api.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3"]
