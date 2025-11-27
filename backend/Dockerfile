# Dockerfile para Django Backend - Compatible con Railway
FROM python:3.11-slim

# Variables de entorno
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    DJANGO_SETTINGS_MODULE=abarrotes_api.settings

# Directorio de trabajo
WORKDIR /app

# Instalar dependencias del sistema
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    libpq-dev \
    sqlite3 \
    && rm -rf /var/lib/apt/lists/*

# Copiar requirements primero (para aprovechar cache de Docker)
COPY backend/requirements.txt .

# Instalar dependencias Python
RUN pip install --upgrade pip && \
    pip install -r requirements.txt && \
    pip install gunicorn whitenoise dj-database-url

# Copiar código de la aplicación desde la carpeta backend
COPY backend/ .

# Crear directorios necesarios y dar permisos
RUN mkdir -p /app/staticfiles /app/media /app/media/productos && \
    chmod -R 755 /app/media && \
    chmod -R 755 /app/staticfiles

# Colectar archivos estáticos
RUN python manage.py collectstatic --noinput || echo "⚠️ No static files to collect"

# Hacer ejecutable el script de entrada
RUN chmod +x docker-entrypoint.sh || echo "⚠️ docker-entrypoint.sh not found"

# Exponer puerto
EXPOSE 8000

# Usar ENTRYPOINT para ejecutar el script de inicio
ENTRYPOINT ["/app/docker-entrypoint.sh"]

# Comando por defecto usando shell form para expandir $PORT
# Railway usará $PORT, localmente usará 8001
CMD gunicorn abarrotes_api.wsgi:application --bind 0.0.0.0:${PORT:-8001} --workers 3 --timeout 120 --access-logfile - --error-logfile -
