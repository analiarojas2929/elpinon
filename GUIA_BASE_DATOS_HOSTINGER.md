# Guía: Crear Base de Datos en Hostinger para El Piñón

## 🗄️ Opciones de Base de Datos en Hostinger

Tu aplicación usa **Firebase/Firestore** (base de datos NoSQL en la nube), NO una base de datos MySQL tradicional de Hostinger.

### ⚠️ IMPORTANTE: Dos Enfoques Posibles

**Opción A: Seguir usando Firebase** (Recomendado - Ya está configurado)
**Opción B: Migrar a MySQL en Hostinger** (Requiere reescribir el backend)

---

## 📋 Opción A: Usar Firebase (RECOMENDADO)

### ✅ Ventajas
- ✅ Ya está configurado en tu frontend
- ✅ Base de datos en tiempo real
- ✅ Autenticación integrada
- ✅ No requiere servidor backend propio
- ✅ Escalable automáticamente
- ✅ Plan gratuito generoso

### 📝 Pasos para Verificar/Configurar Firebase

#### 1. Verificar Firebase Console
```
https://console.firebase.google.com/project/abarrote-1b0ce
```

#### 2. Reglas de Seguridad Firestore
Ve a **Firestore Database → Rules** y usa estas reglas:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Usuarios - Solo el dueño puede leer/escribir
    match /usuarios/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      allow read: if request.auth != null && 
                     get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.rol == 'admin';
    }
    
    // Productos - Lectura pública, escritura solo admin
    match /productos/{productId} {
      allow read: if true;
      allow write: if request.auth != null && 
                      get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.rol == 'admin';
    }
    
    // Categorías - Lectura pública, escritura solo admin
    match /categorias/{categoryId} {
      allow read: if true;
      allow write: if request.auth != null && 
                      get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.rol == 'admin';
    }
    
    // Pedidos - Solo el dueño y admin
    match /pedidos/{orderId} {
      allow read: if request.auth != null && 
                     (resource.data.userId == request.auth.uid || 
                      get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.rol == 'admin');
      allow create: if request.auth != null;
      allow update: if request.auth != null && 
                       get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.rol == 'admin';
    }
    
    // Carritos - Solo el dueño
    match /carritos/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Ventas - Solo admin
    match /ventas/{ventaId} {
      allow read, write: if request.auth != null && 
                            get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.rol == 'admin';
    }
    
    // Inventario - Solo admin
    match /inventario/{itemId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
                      get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.rol == 'admin';
    }
  }
}
```

#### 3. Reglas de Storage (para imágenes)
Ve a **Storage → Rules**:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /productos/{productId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && 
                      request.resource.size < 5 * 1024 * 1024 && // 5MB máx
                      request.resource.contentType.matches('image/.*');
    }
    
    match /logos/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

#### 4. Configurar Dominio Firebase
Ve a **Authentication → Settings → Authorized domains** y añade:
```
almacenlocal.com
www.almacenlocal.com
```

#### 5. Tu Frontend YA está Configurado
Tu `.env` ya tiene las credenciales correctas:
```properties
REACT_APP_FIREBASE_API_KEY=AIzaSyBSlnwqaNz845hw6vZkHhSJenvPAS-Yvk0
REACT_APP_FIREBASE_AUTH_DOMAIN=abarrote-1b0ce.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=abarrote-1b0ce
...
```

**✅ ¡LISTO! Firebase ya funciona desde tu dominio.**

---

## 📋 Opción B: Crear MySQL en Hostinger (Alternativa)

### ⚠️ Advertencia
Esto requiere:
- Reescribir TODO el backend de Django
- Modificar TODO el frontend
- Configurar servidor Python (no incluido en hosting compartido)
- Mucho más trabajo

### Pasos si decides migrar a MySQL:

#### 1. Crear Base de Datos en Hostinger

1. **Accede a hPanel**
   ```
   https://hpanel.hostinger.com
   ```

2. **Buscar la opción de Base de Datos** (puede estar en diferentes lugares):
   
   **Opción A:** Barra lateral izquierda
   - Busca "Databases" o "Base de datos"
   - Click en "MySQL Databases" o "Bases de datos MySQL"
   
   **Opción B:** Desde el Website
   - Click en tu sitio web `almacenlocal.com`
   - Busca la pestaña "Database" o "Bases de datos" en el menú superior
   - O busca en "Advanced" → "Databases"
   
   **Opción C:** Búsqueda directa
   - Usa el buscador en la parte superior del hPanel
   - Escribe "MySQL" o "database"
   - Selecciona "MySQL Databases"
   
   **Opción D:** Dashboard principal
   - En el dashboard principal, busca un widget o card que diga "Databases"
   - Puede estar en la sección "Tools" o "Herramientas"

3. **Crear Nueva Base de Datos**
   - Nombre: `u123456789_elpinon`
   - Usuario: `u123456789_admin`
   - Contraseña: [genera una segura]
   - Host: `localhost` o `mysql.hostinger.com`

4. **Anotar Credenciales**
   ```
   DB_NAME: u123456789_elpinon
   DB_USER: u123456789_admin
   DB_PASSWORD: [tu_contraseña]
   DB_HOST: localhost
   DB_PORT: 3306
   ```

#### 2. Acceder a phpMyAdmin

1. Desde hPanel → **Databases → phpMyAdmin**
2. Crear tablas manualmente o importar SQL

#### 3. Esquema de Base de Datos Requerido

```sql
-- Usuarios
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uid VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    nombre VARCHAR(255),
    rol ENUM('cliente', 'admin') DEFAULT 'cliente',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Productos
CREATE TABLE productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    stock INT DEFAULT 0,
    categoria_id INT,
    imagen_url VARCHAR(500),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
);

-- Categorías
CREATE TABLE categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    icono VARCHAR(50)
);

-- Pedidos
CREATE TABLE pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    estado ENUM('pendiente', 'procesando', 'completado', 'cancelado') DEFAULT 'pendiente',
    direccion TEXT,
    metodo_pago VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES usuarios(uid)
);

-- Detalle Pedidos
CREATE TABLE detalle_pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    producto_id INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
    FOREIGN KEY (producto_id) REFERENCES productos(id)
);
```

#### 4. Actualizar Backend Django

Necesitarías modificar `backend/abarrotes_api/settings.py`:

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': 'u123456789_elpinon',
        'USER': 'u123456789_admin',
        'PASSWORD': 'tu_contraseña',
        'HOST': 'localhost',
        'PORT': '3306',
    }
}
```

#### 5. Problema: Hostinger Hosting Compartido NO soporta Django

Necesitarías:
- VPS de Hostinger (más caro)
- O desplegar backend en Railway/Heroku
- Configurar API REST
- Actualizar frontend para usar API en vez de Firebase

---

## 🎯 RECOMENDACIÓN FINAL

### ✅ MANTÉN FIREBASE (Opción A)

**Razones:**
1. ✅ Ya está funcionando
2. ✅ No requiere servidor backend
3. ✅ Gratis hasta 50,000 lecturas/día
4. ✅ Base de datos en tiempo real
5. ✅ Autenticación incluida
6. ✅ Backups automáticos
7. ✅ Escalable sin esfuerzo

**Lo que debes hacer:**
1. Verificar reglas de seguridad en Firebase Console
2. Añadir `almacenlocal.com` a dominios autorizados
3. ¡Listo! Ya funciona

### ❌ NO uses MySQL de Hostinger a menos que:
- Tengas un VPS (no hosting compartido)
- Estés dispuesta a reescribir toda la app
- Necesites características específicas de SQL

---

## 🚀 Pasos Inmediatos

### 1. Verificar Firebase está funcionando

Abre la consola del navegador en https://almacenlocal.com y verifica:

```javascript
// En la consola del navegador (F12)
// No debería haber errores de Firebase
```

### 2. Añadir dominio a Firebase

1. Ve a: https://console.firebase.google.com/project/abarrote-1b0ce/authentication/settings
2. En **Authorized domains**, añade:
   - `almacenlocal.com`
   - `www.almacenlocal.com`

### 3. Verificar que funcione

Prueba:
- Registro de usuario
- Login
- Ver productos
- Añadir al carrito
- Crear pedido

---

## 📊 Monitoreo de Firebase

### Ver uso y estadísticas:
```
https://console.firebase.google.com/project/abarrote-1b0ce/usage
```

### Límites del Plan Gratuito (Spark):
- ✅ 50,000 lecturas/día
- ✅ 20,000 escrituras/día
- ✅ 1 GB almacenamiento
- ✅ 10 GB transferencia/mes

**Suficiente para empezar y crecer.**

---

## 🆘 Si necesitas migrar a MySQL más adelante

Te puedo ayudar a:
1. Exportar datos de Firebase
2. Crear script de migración
3. Configurar VPS o Railway para Django
4. Actualizar frontend para usar API REST

Pero por ahora, **Firebase es la mejor opción**.

---

## ✅ Checklist Final

- [ ] Verificar Firebase Console: https://console.firebase.google.com/project/abarrote-1b0ce
- [ ] Añadir `almacenlocal.com` a dominios autorizados
- [ ] Configurar reglas de seguridad Firestore
- [ ] Configurar reglas de Storage
- [ ] Probar login en producción
- [ ] Probar crear pedido en producción

**¿Todo funciona? ¡Perfecto! Firebase es tu base de datos.**
