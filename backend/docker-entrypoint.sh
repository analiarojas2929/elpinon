#!/bin/bash
set -e

echo "🚀 Starting Django application..."

# Esperar un poco para asegurar que la red esté lista
sleep 2

# Ejecutar migraciones (ignorar errores si falla)
echo "📦 Running database migrations..."
python manage.py migrate --noinput || echo "⚠️ Migrations failed - continuing anyway"

# Crear superusuario si no existe (ignorar errores si falla)
echo "👤 Creating superuser if not exists..."
python manage.py shell -c "
from django.contrib.auth import get_user_model;
User = get_user_model();
if not User.objects.filter(username='admin').exists():
    User.objects.create_superuser('admin', 'admin@example.com', 'changeme123')
    print('✅ Superuser created')
else:
    print('ℹ️ Superuser already exists')
" 2>/dev/null || echo "⚠️ Superuser creation skipped"

# Colectar archivos estáticos (ignorar errores si falla)
echo "📁 Collecting static files..."
python manage.py collectstatic --noinput || echo "⚠️ Static files collection failed"

echo "✅ Django setup completed!"
echo "🌐 Starting server on port ${PORT:-8001}..."

# Ejecutar comando proporcionado
exec "$@"
