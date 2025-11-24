# Guía: Conectar Backend Desplegado con MySQL de Hostinger

## 🎯 Escenario: Backend en Railway/Heroku + MySQL en Hostinger

### Opciones de Arquitectura

```
┌─────────────────────────────────────────────────────────┐
│                    OPCIÓN A (Recomendada)               │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Frontend (React)          Backend (Django)             │
│  ↓                         ↓                            │
│  Hostinger                 Railway/Heroku               │
│  almacenlocal.com          api.almacenlocal.com         │
│                            ↓                            │
│                       MySQL Hostinger                   │
│                       (Acceso Remoto)                   │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                    OPCIÓN B (Más Simple)                │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Frontend (React)          Backend (Django)             │
│  ↓                         ↓                            │
│  Hostinger                 Railway/Heroku               │
│  almacenlocal.com          ↓                            │
│                       PostgreSQL/MySQL                  │
│                       (Incluido en Railway)             │
└─────────────────────────────────────────────────────────┘
```

---

## 📋 OPCIÓN A: Backend en Railway + MySQL Hostinger

### Paso 1: Habilitar Acceso Remoto en MySQL Hostinger

#### 1.1 Ir a MySQL Remote en Hostinger

```
hPanel → Databases → Remote MySQL
```

#### 1.2 Añadir IP o Permitir Todas (temporal)

**Para desarrollo (INSEGURO pero funcional):**
```
Allowed IP: %
```

**Para producción (SEGURO):**
Necesitas la IP de Railway. Para obtenerla:

```bash
# Opción 1: Desde Railway CLI
railway run env

# Opción 2: Contactar soporte de Railway
# Las IPs cambian, mejor usar servicio con IP fija
```

**Problema:** Railway no da IP fija en plan gratuito.

**Solución:** Usar servicio con IP fija o permitir todas las IPs temporalmente.

### Paso 2: Configurar Backend Django para MySQL Remoto

#### 2.1 Actualizar `backend/requirements.txt`

Añadir driver MySQL:
```txt
mysqlclient==2.2.0
# O alternativamente:
PyMySQL==1.1.0
```

#### 2.2 Actualizar `backend/abarrotes_api/settings.py`

```python
import os
from urllib.parse import urlparse

# Configuración de Base de Datos
if os.getenv('DATABASE_URL'):
    # Para Railway con variable de entorno
    db_url = urlparse(os.getenv('DATABASE_URL'))
    
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.mysql',
            'NAME': db_url.path[1:],
            'USER': db_url.username,
            'PASSWORD': db_url.password,
            'HOST': db_url.hostname,
            'PORT': db_url.port or 3306,
            'OPTIONS': {
                'init_command': "SET sql_mode='STRICT_TRANS_TABLES'",
                'charset': 'utf8mb4',
            },
        }
    }
else:
    # Configuración manual (desarrollo/producción)
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.mysql',
            'NAME': os.getenv('DB_NAME', 'u807527370_elpinon'),
            'USER': os.getenv('DB_USER', 'u807527370_admin'),
            'PASSWORD': os.getenv('DB_PASSWORD'),
            'HOST': os.getenv('DB_HOST', '127.0.0.1'),  # IP de Hostinger
            'PORT': os.getenv('DB_PORT', '3306'),
            'OPTIONS': {
                'connect_timeout': 10,
                'init_command': "SET sql_mode='STRICT_TRANS_TABLES'",
                'charset': 'utf8mb4',
            },
        }
    }

# Permitir host de producción
ALLOWED_HOSTS = [
    'localhost',
    '127.0.0.1',
    'almacenlocal.com',
    'www.almacenlocal.com',
    '.railway.app',  # Todos los subdominios de Railway
    '.up.railway.app',
]

# CORS para permitir frontend
CORS_ALLOWED_ORIGINS = [
    "https://almacenlocal.com",
    "https://www.almacenlocal.com",
    "http://localhost:3000",
]
```

### Paso 3: Obtener Credenciales de MySQL Hostinger

#### En phpMyAdmin de Hostinger:

```
Host: [Buscar en hPanel → Databases → MySQL info]
```

Usualmente es:
- `127.0.0.1` (acceso local)
- `mysql.hostinger.com` o `mysql.hostinger.es` (acceso remoto)
- O una IP específica como `153.92.xxx.xxx`

### Paso 4: Configurar Variables de Entorno en Railway

```bash
# En Railway Dashboard → Variables

DB_NAME=u807527370_elpinon
DB_USER=u807527370_admin  # Tu usuario de Hostinger
DB_PASSWORD=tu_contraseña_mysql
DB_HOST=mysql.hostinger.com  # O la IP que te dé Hostinger
DB_PORT=3306

# Otras variables importantes
SECRET_KEY=tu-django-secret-key-segura
DEBUG=False
ALLOWED_HOSTS=.railway.app,almacenlocal.com
```

### Paso 5: Migrar y Sincronizar

```bash
# En Railway, ejecutar comandos:
railway run python manage.py migrate
railway run python manage.py createsuperuser
```

---

## 📋 OPCIÓN B: Backend en Railway + PostgreSQL Railway (RECOMENDADO)

Esta es **mucho más fácil** y **más confiable**.

### Ventajas:
- ✅ PostgreSQL incluido gratis en Railway
- ✅ Configuración automática
- ✅ Backups automáticos
- ✅ No problemas de IP/firewall
- ✅ Mejor rendimiento (misma red)

### Paso 1: Crear Proyecto en Railway

```bash
# Instalar Railway CLI
npm install -g @railway/cli

# Login
railway login

# En la carpeta backend
cd backend
railway init

# Vincular servicio PostgreSQL
railway add postgresql
```

### Paso 2: Railway Configurará Automáticamente

Railway crea automáticamente la variable `DATABASE_URL`:
```
postgresql://user:password@host:5432/railway
```

### Paso 3: Actualizar `settings.py` para PostgreSQL

```python
import os
import dj_database_url

# Database
DATABASES = {
    'default': dj_database_url.config(
        default=os.getenv('DATABASE_URL'),
        conn_max_age=600,
        conn_health_checks=True,
    )
}
```

### Paso 4: Actualizar `requirements.txt`

```txt
# Añadir
dj-database-url==2.1.0
psycopg2-binary==2.9.9
```

### Paso 5: Desplegar

```bash
# Desde backend/
railway up

# Ejecutar migraciones
railway run python manage.py migrate
railway run python manage.py createsuperuser
```

---

## 🔄 Migrar Datos de MySQL a PostgreSQL

Si ya tienes datos en MySQL Hostinger y quieres usar PostgreSQL Railway:

### Opción 1: Script Python de Migración

```python
# migrate_data.py
import os
import django
import mysql.connector
from django.conf import settings

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'abarrotes_api.settings')
django.setup()

from productos.models import Producto, Categoria
from auth_app.models import Usuario

# Conectar a MySQL
mysql_conn = mysql.connector.connect(
    host='mysql.hostinger.com',
    user='u807527370_admin',
    password='tu_password',
    database='u807527370_elpinon'
)

cursor = mysql_conn.cursor(dictionary=True)

# Migrar categorías
cursor.execute("SELECT * FROM categorias")
for row in cursor.fetchall():
    Categoria.objects.get_or_create(
        id=row['id'],
        defaults={
            'nombre': row['nombre'],
            'descripcion': row['descripcion'],
            'icono': row['icono'],
        }
    )

# Migrar productos
cursor.execute("SELECT * FROM productos")
for row in cursor.fetchall():
    Producto.objects.get_or_create(
        id=row['id'],
        defaults={
            'nombre': row['nombre'],
            'precio': row['precio'],
            'stock': row['stock'],
            # ... más campos
        }
    )

print("Migración completada!")
```

### Opción 2: Exportar/Importar con pgloader

```bash
# Instalar pgloader
# En Linux/Mac:
brew install pgloader

# Migrar
pgloader mysql://user:pass@mysql.hostinger.com/u807527370_elpinon \
          postgresql://user:pass@railway-host/railway
```

---

## 🌐 Configurar Frontend para Usar API

### Actualizar `frontend/.env`

```properties
# Backend API URL
REACT_APP_BACKEND_URL=https://tu-app.up.railway.app/api

# O si usas subdominio personalizado
REACT_APP_BACKEND_URL=https://api.almacenlocal.com/api

# Firebase (mantener para autenticación)
REACT_APP_FIREBASE_API_KEY=AIzaSyBSlnwqaNz845hw6vZkHhSJenvPAS-Yvk0
# ... resto de credenciales Firebase
```

### Rebuild Frontend

```powershell
cd C:\Users\anali\OneDrive\Documentos\abarrote-1\frontend
npm run build
```

### Re-subir a Hostinger

Subir el nuevo `build/` a `public_html/`

---

## 🔒 Seguridad: Configurar Acceso Remoto MySQL

### Si usas MySQL Hostinger desde Railway:

#### 1. Obtener IP de Railway (Complicado)

Railway no da IP fija gratuita. Opciones:

**A) Permitir todas las IPs (⚠️ RIESGO):**
```
Remote MySQL → Add IP: %
```

**B) Usar servicio proxy con IP fija:**
- QuotaGuard (addon para Railway)
- Cloudflare Tunnel

**C) Actualizar IP manualmente cuando cambie**

#### 2. Usuario MySQL Específico

Crear usuario solo para acceso remoto:

```sql
-- En phpMyAdmin
CREATE USER 'remote_user'@'%' IDENTIFIED BY 'password_seguro';
GRANT SELECT, INSERT, UPDATE, DELETE ON u807527370_elpinon.* TO 'remote_user'@'%';
FLUSH PRIVILEGES;
```

#### 3. Usar SSL (Recomendado)

```python
# settings.py
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'OPTIONS': {
            'ssl': {
                'ca': '/path/to/ca-cert.pem',
            }
        }
    }
}
```

---

## 📊 Comparación de Opciones

| Aspecto | Railway + MySQL Hostinger | Railway + PostgreSQL Railway |
|---------|---------------------------|------------------------------|
| **Configuración** | ⚠️ Compleja | ✅ Simple |
| **Costo** | Hosting + Railway | Solo Railway (gratis) |
| **Velocidad** | ⚠️ Red externa | ✅ Red interna |
| **IPs/Firewall** | ⚠️ Problemas | ✅ Sin problemas |
| **Backups** | Manual | ✅ Automático |
| **Escalabilidad** | ⚠️ Limitada | ✅ Buena |

---

## 🎯 MI RECOMENDACIÓN

### Para tu caso específico:

**OPCIÓN 1 (Más Simple):** 
```
Frontend (Hostinger) → Firebase (sin backend)
```
- ✅ Ya funciona
- ✅ Gratis
- ✅ Sin complicaciones

**OPCIÓN 2 (Si necesitas backend):**
```
Frontend (Hostinger) → Backend Railway + PostgreSQL Railway
```
- ✅ Todo integrado
- ✅ Fácil de configurar
- ✅ Escalable

**OPCIÓN 3 (Solo si es necesario):**
```
Frontend (Hostinger) → Backend Railway + MySQL Hostinger
```
- ⚠️ Complicado
- ⚠️ Problemas de IP
- ⚠️ Más lento

---

## 🚀 Guía Paso a Paso: Desplegar Backend en Railway

### 1. Preparar Backend

```powershell
cd C:\Users\anali\OneDrive\Documentos\abarrote-1\backend
```

### 2. Crear archivos necesarios

#### `Procfile`
```
web: gunicorn abarrotes_api.wsgi
```

#### `runtime.txt`
```
python-3.11
```

#### Actualizar `requirements.txt`
```txt
Django>=4.2
djangorestframework
django-cors-headers
firebase-admin
gunicorn
whitenoise
dj-database-url
psycopg2-binary
python-decouple
```

### 3. Actualizar `settings.py`

```python
import os
import dj_database_url

# Static files con Whitenoise
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',  # Añadir
    # ... resto
]

STATIC_ROOT = os.path.join(BASE_DIR, 'staticfiles')
STATICFILES_STORAGE = 'whitenoise.storage.CompressedManifestStaticFilesStorage'

# Database
DATABASES = {
    'default': dj_database_url.config(
        default='sqlite:///db.sqlite3',
        conn_max_age=600
    )
}
```

### 4. Desplegar en Railway

```bash
# Instalar CLI
npm install -g @railway/cli

# Login
railway login

# Inicializar
railway init

# Añadir PostgreSQL
railway add postgresql

# Desplegar
railway up

# Migrar
railway run python manage.py migrate
railway run python manage.py createsuperuser
```

### 5. Obtener URL del Backend

```bash
railway domain
# Te dará algo como: https://tu-proyecto.up.railway.app
```

### 6. Actualizar Frontend

```properties
# frontend/.env
REACT_APP_BACKEND_URL=https://tu-proyecto.up.railway.app/api
```

---

## ✅ Checklist Completo

- [ ] Decidir: ¿Firebase, Railway+PostgreSQL, o Railway+MySQL?
- [ ] Si MySQL Hostinger: Habilitar acceso remoto
- [ ] Si PostgreSQL: Crear servicio en Railway
- [ ] Actualizar `requirements.txt`
- [ ] Actualizar `settings.py`
- [ ] Crear `Procfile` y `runtime.txt`
- [ ] Desplegar backend en Railway
- [ ] Ejecutar migraciones
- [ ] Crear superusuario
- [ ] Actualizar URL en frontend
- [ ] Rebuild y re-subir frontend
- [ ] Probar conexión completa

---

¿Qué opción prefieres? Te ayudo con los pasos específicos.
