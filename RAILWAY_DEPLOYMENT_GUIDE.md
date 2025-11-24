# 🚀 Guía Rápida: Desplegar Backend en Railway

## ✅ Archivos Preparados

Ya he creado todos los archivos necesarios:
- ✅ `backend/Procfile` - Comando de inicio
- ✅ `backend/runtime.txt` - Versión de Python
- ✅ `backend/railway.toml` - Configuración Railway
- ✅ `backend/requirements.txt` - Dependencias actualizadas
- ✅ `backend/abarrotes_api/settings.py` - Configuración para producción

---

## 📋 Pasos para Desplegar

### 1. **IMPORTANTE: Configurar Root Directory en Railway**

El error que tuviste es porque Railway estaba buscando en la raíz del proyecto, pero tu backend está en la carpeta `backend/`.

**Solución:**

1. Ve a tu proyecto en Railway: https://railway.app/dashboard
2. Click en tu servicio `elpinon`
3. Ve a **Settings** (⚙️)
4. Busca la sección **"Service Settings"** o **"Build"**
5. Encuentra el campo **"Root Directory"**
6. Escribe: `backend`
7. Click en **"Save"** o se guarda automáticamente

### 2. Añadir Servicio PostgreSQL

1. En tu proyecto Railway, click en **"+ New"**
2. Selecciona **"Database"** → **"PostgreSQL"**
3. Railway creará automáticamente la variable `DATABASE_URL`

### 3. Configurar Variables de Entorno

En Railway → Tu servicio → **Variables**:

```bash
# Django
SECRET_KEY=tu-clave-secreta-muy-larga-y-aleatoria-aqui
DEBUG=False
ALLOWED_HOSTS=.railway.app,almacenlocal.com,www.almacenlocal.com

# La variable DATABASE_URL se crea automáticamente al añadir PostgreSQL
```

**Generar SECRET_KEY segura:**
```python
# Ejecuta esto en Python local:
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

### 4. Re-desplegar

1. Railway detectará los cambios automáticamente
2. O haz click en **"Deploy"** manualmente
3. Espera a que termine el deployment

### 5. Ejecutar Migraciones

Una vez desplegado:

1. Ve a tu servicio en Railway
2. Click en la pestaña **"Deployments"**
3. En el deployment activo, click en **"View Logs"**
4. Busca el botón o tab de **"Terminal"** o **"Console"**

**O usa Railway CLI:**

```bash
# Instalar Railway CLI
npm install -g @railway/cli

# Login
railway login

# Vincular al proyecto
railway link

# Ejecutar migraciones
railway run python manage.py migrate

# Crear superusuario
railway run python manage.py createsuperuser

# Recolectar archivos estáticos
railway run python manage.py collectstatic --noinput
```

### 6. Obtener URL del Backend

```bash
# Con Railway CLI
railway domain

# O en Dashboard:
# Railway → Tu servicio → Settings → Domains
```

Te dará algo como: `https://elpinon-production-xxxx.up.railway.app`

---

## 🔧 Solución al Error Actual

**Tu error específico:**
```
✖ Railpack could not determine how to build the app.
```

**Causa:** Railway está mirando la raíz del proyecto, no la carpeta `backend/`

**Solución inmediata:**

### Opción A: Configurar Root Directory (RECOMENDADO)

1. Railway Dashboard → Settings
2. **Root Directory**: `backend`
3. Save y re-deploy

### Opción B: Reorganizar Proyecto (alternativa)

Subir solo la carpeta backend a un repo separado, pero es más trabajo.

---

## 📝 Checklist Post-Deployment

Una vez desplegado exitosamente:

- [ ] Verificar que el servicio está "Running" (verde)
- [ ] Ejecutar migraciones: `railway run python manage.py migrate`
- [ ] Crear superusuario: `railway run python manage.py createsuperuser`
- [ ] Recolectar estáticos: `railway run python manage.py collectstatic --noinput`
- [ ] Probar acceso a la API: `https://tu-url.railway.app/api/`
- [ ] Actualizar frontend `.env` con la nueva URL

---

## 🌐 Actualizar Frontend

Una vez que tengas la URL del backend:

### 1. Actualizar `frontend/.env`

```properties
# Backend API URL - ACTUALIZAR CON TU URL DE RAILWAY
REACT_APP_BACKEND_URL=https://elpinon-production-xxxx.up.railway.app/api

# Firebase (mantener)
REACT_APP_FIREBASE_API_KEY=AIzaSyBSlnwqaNz845hw6vZkHhSJenvPAS-Yvk0
REACT_APP_FIREBASE_AUTH_DOMAIN=abarrote-1b0ce.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=abarrote-1b0ce
REACT_APP_FIREBASE_STORAGE_BUCKET=abarrote-1b0ce.firebasestorage.app
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=321524889314
REACT_APP_FIREBASE_APP_ID=1:321524889314:web:8e3111d922e2b1179550bb
REACT_APP_FIREBASE_MEASUREMENT_ID=G-Y9JKMB7M1Y

# MercadoPago
REACT_APP_MP_PUBLIC_KEY=APP_USR-da549772-8f14-4174-b10f-96bcfd4f7f69
# ... resto de variables
```

### 2. Rebuild Frontend

```powershell
cd C:\Users\anali\OneDrive\Documentos\abarrote-1\frontend
npm run build
```

### 3. Re-subir a Hostinger

Sube el contenido de `frontend/build/` a `public_html/` en Hostinger.

---

## 🆘 Troubleshooting

### Error: "Application failed to respond"

**Solución:**
```bash
# Verificar que el PORT sea dinámico en Procfile
web: gunicorn abarrotes_api.wsgi --bind 0.0.0.0:$PORT
```

### Error: "Database connection failed"

**Solución:**
1. Verifica que añadiste el servicio PostgreSQL
2. La variable `DATABASE_URL` debe existir automáticamente
3. Chequea en Variables si está presente

### Error: "collectstatic failed"

**Solución:**
```bash
# Ejecutar manualmente
railway run python manage.py collectstatic --noinput
```

### Ver logs en tiempo real

```bash
railway logs
```

---

## 📊 Costos de Railway

### Plan Gratuito (Hobby):
- ✅ $5 USD de crédito mensual gratis
- ✅ 500 horas de ejecución/mes
- ✅ PostgreSQL incluido
- ⚠️ El servicio se "duerme" después de inactividad

### Si necesitas más:
- **Developer Plan**: $20/mes
- **Team Plan**: $50/mes

**Suficiente para empezar con el plan gratuito.**

---

## ✅ Resumen de Pasos

1. ✅ **Configurar Root Directory** en Railway → `backend`
2. ✅ **Añadir PostgreSQL** al proyecto
3. ✅ **Configurar Variables** (SECRET_KEY, DEBUG, etc)
4. ✅ **Re-desplegar** (automático o manual)
5. ✅ **Ejecutar migraciones** via Railway CLI
6. ✅ **Obtener URL** del backend
7. ✅ **Actualizar frontend** con nueva URL
8. ✅ **Rebuild y re-subir** frontend a Hostinger

---

## 🎯 Próximo Paso AHORA

**Ve a Railway Dashboard y configura:**

```
Settings → Root Directory → backend
```

Luego Railway re-desplegará automáticamente y debería funcionar.

**¿Necesitas ayuda con algún paso específico?**
