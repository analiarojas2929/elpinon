# Diagnóstico de Redirección MercadoPago

## Problema
Después de realizar un pago con MercadoPago, no redirecciona correctamente a la página de confirmación.

## Configuración Actual

### Backend (`pagos/views.py`)
- **URLs de retorno configuradas:**
  - Success: `{FRONTEND_URL}/checkout/success`
  - Failure: `{FRONTEND_URL}/checkout/failure`
  - Pending: `{FRONTEND_URL}/checkout/pending`

- **Detección automática de FRONTEND_URL:**
  1. Variable de entorno `FRONTEND_URL`
  2. Header HTTP_ORIGIN
  3. Header HTTP_REFERER
  4. Fallback: `https://elpinon.almacenlocal.com`

- **Auto-return:** Se activa solo en producción (no localhost)

### Frontend (`App.tsx`)
- **Rutas configuradas:**
  ```tsx
  /checkout/success → MercadoPagoResult
  /checkout/failure → MercadoPagoResult
  /checkout/pending → MercadoPagoResult
  ```

## Variables de Entorno Requeridas

### Backend (Railway/Producción)
```env
FRONTEND_URL=https://elpinon.almacenlocal.com
BACKEND_URL=https://elpinon-production-f267.up.railway.app
MERCADOPAGO_ACCESS_TOKEN=tu_token_aqui
MERCADOPAGO_PUBLIC_KEY=tu_public_key_aqui
```

### Frontend (Build de Producción)
```env
REACT_APP_API_URL=https://elpinon-production-f267.up.railway.app
```

## Cómo Verificar en Producción

### 1. Verificar logs del backend
Después de crear una preferencia de pago, deberías ver estos logs:
```
URLs de retorno configuradas para: https://elpinon.almacenlocal.com
Creando preferencia MercadoPago con back_urls: 
  success=https://elpinon.almacenlocal.com/checkout/success
  failure=https://elpinon.almacenlocal.com/checkout/failure
  pending=https://elpinon.almacenlocal.com/checkout/pending
Auto return: enabled (is_localhost=False)
```

### 2. Verificar que las rutas funcionan manualmente
Prueba acceder directamente a:
- https://elpinon.almacenlocal.com/checkout/success
- https://elpinon.almacenlocal.com/checkout/failure
- https://elpinon.almacenlocal.com/checkout/pending

Deberías ver la página de MercadoPagoResult (aunque sin datos de pago).

### 3. Verificar variables de entorno en Railway
```bash
# En Railway Dashboard → Variables
FRONTEND_URL debe estar configurada como: https://elpinon.almacenlocal.com
```

## Solución de Problemas

### Si las rutas no funcionan (404)
**Causa:** El problema del `"homepage": "."` en package.json causaba rutas incorrectas.
**Solución:** Ya eliminamos esa línea. Necesitas hacer un nuevo build:
```bash
cd frontend
npm run build
```

### Si MercadoPago no redirecciona
**Posibles causas:**
1. `auto_return` no está activado (solo funciona en HTTPS, no en localhost)
2. Las URLs están mal configuradas en la preferencia
3. El usuario está cerrando la ventana de MercadoPago antes de que redireccione

**Para verificar:**
- Revisa los logs del backend cuando se crea la preferencia
- Verifica que `FRONTEND_URL` esté correctamente configurada
- Asegúrate de que el sitio esté en HTTPS (Railway lo hace automáticamente)

### Si aparece error de CORS
**Causa:** El frontend no puede hacer requests al backend.
**Solución:** Verifica que en `backend/abarrotes_api/settings.py` esté:
```python
CORS_ALLOWED_ORIGINS = [
    'https://elpinon.almacenlocal.com',
    'http://localhost:3001',
]
```

## Cambios Realizados

1. ✅ Eliminado `"homepage": "."` de package.json
2. ✅ Mejorada detección automática de FRONTEND_URL en el backend
3. ✅ Agregados logs detallados para debugging
4. ✅ Rutas correctamente configuradas en App.tsx
5. ✅ MercadoPagoResult preparado para recibir parámetros de la URL

## Próximos Pasos

1. **Hacer nuevo build del frontend:**
   ```bash
   cd frontend
   npm run build
   ```

2. **Desplegar en Railway:**
   - El backend se redesplegará automáticamente con los nuevos logs
   - El frontend necesita ser reconstruido y servido

3. **Probar el flujo completo:**
   - Crear un pedido
   - Proceder a MercadoPago
   - Completar el pago
   - Verificar que redirecciona a `/checkout/success`
   - Ver los detalles del pedido

4. **Revisar logs en Railway:**
   - Buscar el mensaje "URLs de retorno configuradas para:"
   - Verificar que la URL sea correcta
   - Verificar que auto_return esté enabled

## Contacto
Si el problema persiste después de estos pasos, comparte:
- Los logs del backend cuando se crea la preferencia
- La URL a la que intenta redireccionar MercadoPago
- Capturas de pantalla del error (si hay alguno)
