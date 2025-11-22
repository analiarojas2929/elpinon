#!/bin/bash
set -e

echo "🚀 Starting Django application..."

# Ejecutar migraciones
echo "📦 Running database migrations..."
python manage.py migrate --noinput || echo "⚠️ Migrations failed or not needed"

# Crear superusuario si no existe
echo "👤 Creating superuser if not exists..."
python manage.py shell -c "
from django.contrib.auth import get_user_model;
User = get_user_model();
if not User.objects.filter(username='admin').exists():
    User.objects.create_superuser('admin', 'admin@example.com', 'changeme123')
    print('✅ Superuser created')
else:
    print('ℹ️ Superuser already exists')
" || echo "⚠️ Superuser creation skipped"

# Colectar archivos estáticos
echo "📁 Collecting static files..."
python manage.py collectstatic --noinput || echo "⚠️ Static files collection failed"

echo "✅ Django setup completed!"
echo "🌐 Starting server..."

# Ejecutar comando proporcionado
exec "$@"
