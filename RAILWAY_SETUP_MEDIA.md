# 📸 Configuración de Archivos Media en Railway

## Problema
Railway **NO tiene sistema de archivos persistente**. Los archivos subidos (como imágenes de productos) se pierden al hacer redeploy.

## Solución: Railway Volumes

### Paso 1: Crear un Volume en Railway

1. Ve a tu proyecto en Railway: https://railway.app/
2. Click en tu servicio **backend**
3. Ve a la pestaña **"Volumes"**
4. Click en **"+ New Volume"**
5. Configura:
   - **Volume Name**: `media-files`
   - **Mount Path**: `/app/media`
   - **Size**: 1 GB (puedes aumentarlo después)
6. Click en **"Add Volume"**

### Paso 2: Configurar Variable de Entorno

En la pestaña **"Variables"** de Railway, agrega:

```
RAILWAY_VOLUME_MOUNT_PATH=/app/media
```

### Paso 3: Redeploy

Railway redeployará automáticamente. Ahora las imágenes se guardarán en el volume persistente.

---

## ✅ Verificación

Después del deploy:

1. Sube una imagen de producto desde el admin
2. Verifica que la URL sea: `https://elpinon-production-f267.up.railway.app/media/productos/imagen.jpg`
3. Haz un redeploy del backend
4. Verifica que la imagen **sigue disponible** ✅

---

## 🔄 Alternativa: AWS S3 (Recomendado para producción a largo plazo)

Si necesitas más confiabilidad y escalabilidad, considera migrar a AWS S3:

### Ventajas de S3:
- ✅ Más confiable
- ✅ CDN integrado (CloudFront)
- ✅ Backups automáticos
- ✅ Escalable sin límites

### Implementación S3 (para el futuro):

1. Instalar: `pip install django-storages boto3`
2. Configurar en `settings.py`:

```python
if not DEBUG:
    # AWS S3 Configuration
    AWS_ACCESS_KEY_ID = os.getenv('AWS_ACCESS_KEY_ID')
    AWS_SECRET_ACCESS_KEY = os.getenv('AWS_SECRET_ACCESS_KEY')
    AWS_STORAGE_BUCKET_NAME = os.getenv('AWS_STORAGE_BUCKET_NAME')
    AWS_S3_REGION_NAME = 'us-east-1'
    AWS_S3_FILE_OVERWRITE = False
    AWS_DEFAULT_ACL = 'public-read'
    
    # S3 para media files
    DEFAULT_FILE_STORAGE = 'storages.backends.s3boto3.S3Boto3Storage'
    MEDIA_URL = f'https://{AWS_STORAGE_BUCKET_NAME}.s3.amazonaws.com/'
```

---

## 📊 Estado Actual

- ✅ Código configurado para soportar Railway Volumes
- ⏳ **Acción requerida**: Crear volume en Railway dashboard
- ⏳ **Acción requerida**: Configurar variable `RAILWAY_VOLUME_MOUNT_PATH`
