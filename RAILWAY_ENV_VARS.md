# Variables de Entorno para Railway - Backend

Copia estas variables en Railway Dashboard → Backend Service → Variables

## Variables Requeridas:

```bash
# Django Settings
DEBUG=False
SECRET_KEY=django-insecure-mnk&*85xw-rv&$x7zwf@rag18wp)kz5u)hy@a^%lo_bzpp9$

# Hosts Permitidos (con dominio personalizado)
ALLOWED_HOSTS=api.almacenlocal.com,almacenlocal.com,elpinon.almacenlocal.com,www.almacenlocal.com,elpinon-production-f267.up.railway.app,.railway.app,.up.railway.app

# CORS - Orígenes Permitidos
CORS_ALLOWED_ORIGINS=https://elpinon.almacenlocal.com,https://almacenlocal.com,https://www.almacenlocal.com

# MercadoPago - Credenciales de PRODUCCIÓN
MERCADOPAGO_ACCESS_TOKEN=APP_USR-3344321254971100-112017-1c98a3917c5d73c3798d583e4fa9d6b7-238235729
MERCADOPAGO_PUBLIC_KEY=APP_USR-da549772-8f14-4174-b10f-96bcfd4f7f69
MERCADOPAGO_CLIENT_ID=3344321254971100
MERCADOPAGO_CLIENT_SECRET=F1zMjBeiKcRWqJQTS9m3UbW3QuGsOBjC

# Google OAuth
GOOGLE_CLIENT_ID=427928958540-tlb8ap4q5n8vdjb9le5rivfr0il7da5p.apps.googleusercontent.com

# Database (Railway PostgreSQL)
# Esta variable la proporciona Railway automáticamente cuando conectas la base de datos
# DATABASE_URL=postgresql://user:password@host:port/database
```

## 📝 Notas:

1. **DATABASE_URL**: Si tienes PostgreSQL en Railway, esta variable se agrega automáticamente.
2. **SECRET_KEY**: En producción deberías generar una nueva clave secreta más segura.
3. **DEBUG**: SIEMPRE debe ser `False` en producción.

## ⚠️ IMPORTANTE:

Después de agregar/modificar variables de entorno en Railway:
- Railway redesplegará automáticamente el servicio
- Espera a que termine el deploy antes de probar
