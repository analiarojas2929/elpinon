# Guía de Deployment a Hostinger - El Piñón Minimarket

## ✅ Configuración Completada

- ✅ `homepage` configurado en `package.json` como `https://almacenlocal.com`
- ✅ Build de producción generado exitosamente en `frontend/build/`
- ✅ Tamaño del bundle optimizado: **413.67 kB** (gzipped)

## 📋 Pasos para Subir a Hostinger

### Opción 1: Usando File Manager de Hostinger (Recomendado)

1. **Acceder a Hostinger**
   - Ingresa a tu panel de Hostinger: https://hpanel.hostinger.com
   - Ve a la sección **File Manager**

2. **Navegar a public_html**
   ```
   almacenlocal.com → public_html/
   ```

3. **Limpiar carpeta public_html (IMPORTANTE)**
   - Elimina TODO el contenido actual de `public_html/` 
   - O renombra la carpeta actual como `public_html_backup`

4. **Subir archivos del build**
   - Ve a la carpeta local: `C:\Users\anali\OneDrive\Documentos\abarrote-1\frontend\build\`
   - Selecciona **TODO** el contenido de la carpeta `build`:
     ```
     ✓ index.html
     ✓ manifest.json
     ✓ robots.txt
     ✓ asset-manifest.json
     ✓ Carpeta assets/
     ✓ Carpeta static/
     ```
   - Arrastra y suelta todos estos archivos dentro de `public_html/`
   - **NO subas la carpeta "build", solo su CONTENIDO**

5. **Verificar estructura final**
   ```
   public_html/
   ├── index.html
   ├── manifest.json
   ├── robots.txt
   ├── asset-manifest.json
   ├── assets/
   │   └── logos/
   │       └── logo-el-pinon-nuevo.png
   └── static/
       ├── css/
       │   └── main.3aa801b9.css
       └── js/
           ├── main.f6213c37.js
           └── 453.d7446e4a.chunk.js
   ```

6. **Configurar .htaccess para React Router**
   - Crea un archivo `.htaccess` en `public_html/` con el siguiente contenido:
   ```apache
   <IfModule mod_rewrite.c>
     RewriteEngine On
     RewriteBase /
     RewriteRule ^index\.html$ - [L]
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteCond %{REQUEST_FILENAME} !-l
     RewriteRule . /index.html [L]
   </IfModule>
   ```

### Opción 2: Usando FTP/SFTP

1. **Conectar por FTP**
   - Host: `ftp.almacenlocal.com`
   - Usuario: Tu usuario de hosting
   - Puerto: 21 (FTP) o 22 (SFTP)
   - Usa FileZilla o WinSCP

2. **Subir archivos**
   - Navega a `/public_html/`
   - Sube todo el contenido de `frontend/build/`
   - Crea el archivo `.htaccess` como se indicó arriba

### Opción 3: Usando SSH (Avanzado)

```bash
# Conectar a Hostinger
ssh usuario@almacenlocal.com

# Limpiar public_html
cd public_html
rm -rf *

# Subir archivos (desde tu computadora local)
# Usa WinSCP o ejecuta desde PowerShell:
scp -r C:\Users\anali\OneDrive\Documentos\abarrote-1\frontend\build\* usuario@almacenlocal.com:~/public_html/
```

## 🔧 Archivo .htaccess Completo (Recomendado)

Crea `public_html/.htaccess` con este contenido completo:

```apache
# React Router - Redirigir todas las rutas a index.html
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  
  # No procesar archivos existentes
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_FILENAME} !-l
  
  # Redirigir todo a index.html
  RewriteRule . /index.html [L]
</IfModule>

# Compresión GZIP
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript application/json
</IfModule>

# Cache control
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpg "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/gif "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/svg+xml "access plus 1 year"
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
  ExpiresByType text/javascript "access plus 1 month"
</IfModule>

# Security headers
<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set X-Frame-Options "SAMEORIGIN"
  Header set X-XSS-Protection "1; mode=block"
</IfModule>
```

## 🌐 Verificación

1. **Accede a tu sitio**
   ```
   https://almacenlocal.com
   ```

2. **Verifica que funcionen las rutas**
   - https://almacenlocal.com/
   - https://almacenlocal.com/productos
   - https://almacenlocal.com/cart
   - https://almacenlocal.com/checkout

3. **Verifica la consola del navegador**
   - Presiona F12
   - Revisa que no haya errores 404 en archivos CSS/JS

## 🔄 Para Futuras Actualizaciones

Cada vez que hagas cambios en el código:

```powershell
# Navegar al frontend
cd C:\Users\anali\OneDrive\Documentos\abarrote-1\frontend

# Generar nuevo build
npm run build

# Subir archivos a Hostinger (reemplazar todos)
```

## ⚠️ Problemas Comunes y Soluciones

### 1. Página en blanco
- **Causa**: Archivos no subidos correctamente
- **Solución**: Verifica que `index.html` esté en la raíz de `public_html/`

### 2. Error 404 en CSS/JS
- **Causa**: Ruta incorrecta de archivos
- **Solución**: Verifica que la carpeta `static/` esté en `public_html/static/`

### 3. Rutas de React no funcionan (404 al recargar)
- **Causa**: Falta el archivo `.htaccess`
- **Solución**: Crea el `.htaccess` como se indicó arriba

### 4. Imágenes no cargan
- **Causa**: Carpeta `assets/` no subida
- **Solución**: Sube la carpeta `assets/logos/` a `public_html/assets/logos/`

### 5. El sitio no se actualiza
- **Causa**: Cache del navegador o CDN de Hostinger
- **Solución**: 
  - Limpia cache del navegador (Ctrl + Shift + Delete)
  - En Hostinger, ve a Website → Cache y limpia el cache

## 📦 Estructura Final Correcta

```
public_html/
├── .htaccess                          ← Crear manualmente
├── index.html                         ← De build/
├── manifest.json                      ← De build/
├── robots.txt                         ← De build/
├── asset-manifest.json                ← De build/
├── assets/                            ← De build/
│   └── logos/
│       └── logo-el-pinon-nuevo.png
└── static/                            ← De build/
    ├── css/
    │   └── main.3aa801b9.css
    └── js/
        ├── main.f6213c37.js
        └── 453.d7446e4a.chunk.js
```

## ✨ Listo!

Tu aplicación estará disponible en:
**https://almacenlocal.com**

---

**Nota**: Los archivos del backend (Django) deben desplegarse por separado en un servidor que soporte Python, como Railway, Heroku, o un VPS.
