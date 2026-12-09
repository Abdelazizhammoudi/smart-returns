FROM node:22-bookworm-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN node --test tests/avatar.test.js && npm run build

FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt "gunicorn>=23,<24" "whitenoise>=6.8,<7" "dj-database-url>=2.3,<4" "psycopg[binary]>=3.2,<4"
COPY backend/ ./
COPY --from=frontend-build /app/frontend/dist/ /app/backend/frontend_dist/
RUN python manage.py test fitting
ENV DJANGO_SETTINGS_MODULE=config.production DJANGO_DEBUG=0
EXPOSE 10000
CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py seed_demo && python manage.py collectstatic --noinput && exec gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-10000} --workers 2 --threads 2 --access-logfile -"]
