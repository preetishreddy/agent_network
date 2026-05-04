FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY onboarding/ ./onboarding/

ENV PYTHONPATH=/app

CMD ["uvicorn", "onboarding.main:app", "--host", "0.0.0.0", "--port", "8080"]
