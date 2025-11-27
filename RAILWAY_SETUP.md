# 🚂 Configuración de Railway para El Piñón

## Variables de Entorno Requeridas

Configura estas variables en el dashboard de Railway:

### Variables Básicas (REQUERIDAS)

```bash
# Django
SECRET_KEY=tu-secret-key-super-segura-aqui
DEBUG=False
ALLOWED_HOSTS=.railway.app,.up.railway.app

# Puerto (Railway lo configura automáticamente)
PORT=8000
```

### Variables de Base de Datos (OPCIONAL)

Si usas PostgreSQL de Railway, estas variables se configuran automáticamente:

```bash
DATABASE_URL=postgresql://user:password@host:port/database
```

Si no configuras `DATABASE_URL`, la aplicación usará SQLite (por defecto).

### Variables de Firebase (OPCIONAL)

Si usas autenticación con Firebase:

```bash
FIREBASE_CREDENTIALS={"type":"service_account",...}
```

### Variables de CORS (OPCIONAL)

```bash
CORS_ALLOWED_ORIGINS=https://tu-frontend.vercel.app,https://tu-dominio.com
```

## Pasos para Deployar en Railway

### 1. Crear el Proyecto en Railway

1. Ve a [railway.app](https://railway.app)
2. Click en "New Project"
3. Selecciona "Deploy from GitHub repo"
4. Autoriza Railway a acceder a tu repositorio
5. Selecciona el repositorio `elpinon`

### 2. Configurar el Servicio Backend

1. Railway detectará automáticamente el Dockerfile
2. El `root directory` debe estar vacío (no configurar nada)
3. Railway usará el archivo `railway.json` para la configuración

### 3. Configurar Variables de Entorno

1. En el dashboard de Railway, selecciona tu servicio backend
2. Ve a la pestaña "Variables"
3. Agrega las variables requeridas:
   - `SECRET_KEY`: Genera una clave secreta única
   - `DEBUG`: `False`
   - `ALLOWED_HOSTS`: `.railway.app,.up.railway.app`

### 4. (OPCIONAL) Agregar PostgreSQL

Si quieres usar PostgreSQL en lugar de SQLite:

1. En tu proyecto de Railway, click en "+ New"
2. Selecciona "Database" → "PostgreSQL"
3. Railway automáticamente configurará la variable `DATABASE_URL`
4. El backend se reconectará automáticamente

### 5. Verificar el Deploy

1. Espera a que el build y deploy se completen
2. Railway te dará una URL como: `https://elpinon-production-xxxx.up.railway.app`
3. Verifica el healthcheck: `https://tu-url.railway.app/api/health/`
4. Deberías ver: `{"status": "healthy", "database": "connected"}`

## Comandos Útiles en Railway

### Ver logs en tiempo real
```bash
railway logs
```

### Ejecutar migraciones manualmente
```bash
railway run python manage.py migrate
```

### Crear superusuario
```bash
railway run python manage.py createsuperuser
```

### Abrir shell de Django
```bash
railway run python manage.py shell
```

## Troubleshooting

### El healthcheck falla

1. Revisa los "Deploy Logs" en Railway
2. Verifica que todas las variables de entorno estén configuradas
3. Asegúrate de que `ALLOWED_HOSTS` incluya `.railway.app`

### Error de base de datos

1. Si usas SQLite, es normal que se recree en cada deploy
2. Para persistencia, agrega PostgreSQL de Railway
3. Verifica que `DATABASE_URL` esté configurada correctamente

### Error 502 Bad Gateway

1. Verifica los logs de deploy
2. El servidor puede estar tardando en iniciar
3. Aumenta el `healthcheckTimeout` si es necesario

### Archivos media no se guardan

1. Railway usa almacenamiento efímero
2. Para persistencia de imágenes, usa:
   - AWS S3
   - Cloudinary
   - Railway Volumes (en beta)

## Estructura del Proyecto

```
abarrote-1/
├── backend/
│   ├── Dockerfile              # Configuración de Docker
│   ├── docker-entrypoint.sh    # Script de inicio
│   ├── requirements.txt        # Dependencias Python
│   └── ...
├── frontend/
│   └── ...
├── railway.json                # Configuración de Railway
└── RAILWAY_SETUP.md           # Este archivo
```

## Contacto y Soporte

- Documentación de Railway: https://docs.railway.app
- Status de Railway: https://status.railway.app
