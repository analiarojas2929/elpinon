# 🚨 SOLUCIÓN URGENTE: Error de Railway

## ❌ El Problema

Railway sigue intentando desplegar desde la carpeta raíz en lugar de `backend/`.

```
✖ Railpack could not determine how to build the app.
```

---

## ✅ SOLUCIÓN 1: Configurar Root Directory (CRÍTICO)

**Este es el paso MÁS IMPORTANTE que debes hacer AHORA:**

### Pasos Exactos:

1. **Ve a Railway Dashboard:**
   ```
   https://railway.app/dashboard
   ```

2. **Click en tu proyecto** `elpinon`

3. **Click en tu servicio** (el que está fallando)

4. **Click en la pestaña "Settings"** (⚙️)

5. **Busca la sección que dice:**
   - "Build Settings" o
   - "Service Settings" o
   - "Deploy Settings"

6. **Encuentra el campo "Root Directory" o "Working Directory"**

7. **Escribe exactamente:**
   ```
   backend
   ```

8. **Guarda** (puede ser automático o hay un botón "Save")

9. **Railway re-desplegará automáticamente**

---

## ✅ SOLUCIÓN 2: Si no encuentras "Root Directory"

He creado un archivo `railway.json` en la raíz que le dice a Railway que vaya a `backend/`.

### Haz commit y push:

```powershell
cd C:\Users\anali\OneDrive\Documentos\abarrote-1

git add railway.json backend/Procfile backend/runtime.txt backend/requirements.txt backend/abarrotes_api/settings.py

git commit -m "Configure Railway deployment for backend"

git push
```

Railway detectará los cambios y re-desplegará.

---

## ✅ SOLUCIÓN 3: Crear Servicio Nuevo con Railway CLI

Si las anteriores no funcionan, usa Railway CLI:

```powershell
# Instalar Railway CLI (si no lo tienes)
npm install -g @railway/cli

# Login
railway login

# Ir a la carpeta backend
cd C:\Users\anali\OneDrive\Documentos\abarrote-1\backend

# Inicializar nuevo servicio desde backend
railway init

# Selecciona tu proyecto existente o crea uno nuevo

# Desplegar
railway up
```

---

## 🔍 Verificar Configuración Actual

### En Railway Dashboard:

1. Ve a tu servicio
2. Click en "Settings"
3. Busca estas secciones:

**Build Command:**
```bash
pip install -r requirements.txt
```

**Start Command:**
```bash
gunicorn abarrotes_api.wsgi --bind 0.0.0.0:$PORT
```

**Root Directory:**
```
backend
```

---

## 📸 Captura de Pantalla de Referencia

En Railway Settings, deberías ver algo como:

```
┌─────────────────────────────────┐
│ Deploy Settings                 │
├─────────────────────────────────┤
│ Root Directory:  backend        │ ← ESTO ES CRÍTICO
│                                 │
│ Build Command:                  │
│ pip install -r requirements.txt │
│                                 │
│ Start Command:                  │
│ gunicorn abarrotes_api.wsgi ... │
└─────────────────────────────────┘
```

---

## ⚡ Solución Rápida Alternativa

Si nada funciona, crea un **repositorio solo con backend**:

### Opción A: Subir solo backend a GitHub

1. **Crear nuevo repo en GitHub:** `elpinon-backend`

2. **Subir solo backend:**
   ```powershell
   cd C:\Users\anali\OneDrive\Documentos\abarrote-1\backend
   
   git init
   git add .
   git commit -m "Initial backend setup"
   git branch -M main
   git remote add origin https://github.com/analiarojas2929/elpinon-backend.git
   git push -u origin main
   ```

3. **En Railway:**
   - New Project → Deploy from GitHub
   - Selecciona `elpinon-backend`
   - Ahora no habrá confusión sobre qué carpeta usar

---

## 🎯 LA SOLUCIÓN MÁS PROBABLE

**El problema es que no configuraste "Root Directory" en Railway.**

### Pasos Exactos (CON IMÁGENES MENTALES):

1. Railway Dashboard → Tu proyecto
2. Click en el servicio que falla
3. Pestaña **"Settings"** (icono de engranaje ⚙️)
4. Scroll hasta encontrar **"Root Directory"** o **"Source"**
5. Campo de texto donde escribes: `backend`
6. Guardar
7. Esperar re-deploy automático

---

## 📝 Checklist de Verificación

Antes de continuar, verifica que tengas:

- [ ] Proyecto en Railway creado
- [ ] Repositorio conectado a Railway
- [ ] **Root Directory configurado como `backend`** ← CRÍTICO
- [ ] Variables de entorno añadidas (SECRET_KEY, DEBUG, etc)
- [ ] Servicio PostgreSQL añadido al proyecto

---

## 🆘 Si Nada Funciona

**Comparte una captura de pantalla de:**

1. Railway Dashboard → Tu servicio → Settings (toda la página)
2. El error completo en Railway Logs

O dime:
- ¿Ves la opción "Root Directory" en Settings?
- ¿Qué opciones ves en la sección de Deploy/Build Settings?

---

## 💡 Alternativa: Usar nixpacks.toml

Si Railway no muestra "Root Directory", crea este archivo:

**En la raíz del proyecto:**

```toml
# nixpacks.toml
[phases.setup]
nixPkgs = ["python310"]

[phases.install]
cmds = ["cd backend && pip install -r requirements.txt"]

[phases.build]
cmds = ["cd backend && python manage.py collectstatic --noinput"]

[start]
cmd = "cd backend && gunicorn abarrotes_api.wsgi --bind 0.0.0.0:$PORT"
```

Luego haz commit y push.

---

**¿Encontraste la opción "Root Directory" en Railway Settings?**
