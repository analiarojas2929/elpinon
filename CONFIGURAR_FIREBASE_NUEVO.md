# Configurar Firebase - Proyecto Nuevo (elpinon-bf321)

## ✅ Lo que Ya Hice

- ✅ Actualicé `frontend/.env` con las nuevas credenciales de Firebase
- ✅ Generé un nuevo build con las credenciales actualizadas
- ✅ Actualicé la URL del backend a: `https://elpinon.almacenlocal.com/api`

## 🔥 Configuración Requerida en Firebase Console

### 1. Ir a Firebase Console

```
https://console.firebase.google.com/project/elpinon-bf321
```

---

### 2. Habilitar Firestore Database

1. En el menú lateral, click en **"Firestore Database"**
2. Click en **"Create database"** o **"Crear base de datos"**
3. Selecciona:
   - **Location:** `us-central` (o el más cercano a Chile)
   - **Mode:** `Start in production mode` (configuraremos reglas después)
4. Click en **"Next"** → **"Enable"**

---

### 3. Configurar Reglas de Seguridad Firestore

Una vez creada la base de datos:

1. Ve a **Firestore Database → Rules**
2. Reemplaza el contenido con estas reglas:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Función helper para verificar admin
    function isAdmin() {
      return request.auth != null && 
             get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.rol == 'admin';
    }
    
    // Usuarios - Solo el dueño y admin pueden leer/escribir
    match /usuarios/{userId} {
      allow read: if request.auth != null && 
                     (request.auth.uid == userId || isAdmin());
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && 
                               (request.auth.uid == userId || isAdmin());
    }
    
    // Productos - Lectura pública, escritura solo admin
    match /productos/{productId} {
      allow read: if true;
      allow write: if isAdmin();
    }
    
    // Categorías - Lectura pública, escritura solo admin
    match /categorias/{categoryId} {
      allow read: if true;
      allow write: if isAdmin();
    }
    
    // Pedidos - Solo el dueño y admin
    match /pedidos/{orderId} {
      allow read: if request.auth != null && 
                     (resource.data.userId == request.auth.uid || isAdmin());
      allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
      allow update, delete: if isAdmin();
    }
    
    // Carritos - Solo el dueño
    match /carritos/{cartId} {
      allow read, write: if request.auth != null && 
                            resource.data.userId == request.auth.uid;
      allow create: if request.auth != null && 
                       request.resource.data.userId == request.auth.uid;
    }
    
    // Ventas - Solo admin
    match /ventas/{ventaId} {
      allow read, write: if isAdmin();
    }
    
    // Inventario - Solo admin
    match /inventario/{itemId} {
      allow read: if isAdmin();
      allow write: if isAdmin();
    }
    
    // Direcciones - Solo el dueño
    match /direcciones/{addressId} {
      allow read, write: if request.auth != null && 
                            resource.data.userId == request.auth.uid;
      allow create: if request.auth != null && 
                       request.resource.data.userId == request.auth.uid;
    }
    
    // Métodos de Pago - Solo el dueño
    match /metodos_pago/{paymentId} {
      allow read, write: if request.auth != null && 
                            resource.data.userId == request.auth.uid;
      allow create: if request.auth != null && 
                       request.resource.data.userId == request.auth.uid;
    }
  }
}
```

3. Click en **"Publish"** o **"Publicar"**

---

### 4. Habilitar Authentication

1. En el menú lateral, click en **"Authentication"**
2. Click en **"Get started"** o **"Comenzar"**
3. Habilita los métodos de inicio de sesión:

#### Email/Password:
   - Click en **"Email/Password"**
   - Activa el switch **"Enable"**
   - Click en **"Save"**

#### Google (Opcional):
   - Click en **"Google"**
   - Activa el switch **"Enable"**
   - Agrega email de soporte: `tu@email.com`
   - Click en **"Save"**

---

### 5. Configurar Dominios Autorizados

1. Ve a **Authentication → Settings → Authorized domains**
2. Añade los siguientes dominios:

```
almacenlocal.com
www.almacenlocal.com
elpinon.almacenlocal.com
```

3. Click en **"Add domain"** para cada uno

---

### 6. Habilitar Storage (para imágenes de productos)

1. En el menú lateral, click en **"Storage"**
2. Click en **"Get started"** o **"Comenzar"**
3. Selecciona **"Start in production mode"**
4. Selecciona location: `us-central` (o el más cercano)
5. Click en **"Done"**

#### Configurar Reglas de Storage:

1. Ve a **Storage → Rules**
2. Reemplaza con:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    // Productos - Lectura pública, escritura con autenticación
    match /productos/{productId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && 
                      request.resource.size < 5 * 1024 * 1024 && // 5MB máx
                      request.resource.contentType.matches('image/.*');
    }
    
    // Logos - Lectura pública, escritura con autenticación
    match /logos/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // Avatares de usuarios - Solo el dueño
    match /users/{userId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && 
                      request.auth.uid == userId &&
                      request.resource.size < 2 * 1024 * 1024; // 2MB máx
    }
  }
}
```

3. Click en **"Publish"**

---

### 7. Crear Índices en Firestore (Opcional pero Recomendado)

1. Ve a **Firestore Database → Indexes**
2. Click en **"Add index"**

**Índice para Productos:**
```
Collection: productos
Fields:
  - categoria (Ascending)
  - activo (Ascending)
  - nombre (Ascending)
Query scope: Collection
```

**Índice para Pedidos:**
```
Collection: pedidos
Fields:
  - userId (Ascending)
  - estado (Ascending)
  - created_at (Descending)
Query scope: Collection
```

---

## 📊 Crear Datos Iniciales

### Opción 1: Desde Firebase Console (Manual)

1. Ve a **Firestore Database → Data**
2. Click en **"Start collection"**
3. Collection ID: `categorias`
4. Document ID: (auto ID)
5. Añade campos:
   ```
   nombre: "Abarrotes"
   descripcion: "Productos de despensa"
   icono: "shopping_basket"
   activo: true
   ```

### Opción 2: Desde tu App (Automático)

Si tienes scripts de migración en `backend/`, puedes ejecutarlos localmente:

```powershell
cd C:\Users\anali\OneDrive\Documentos\abarrote-1\backend
python crear_productos_demo.py
```

---

## 🔑 Crear Usuario Administrador

### Opción A: Desde Firebase Console

1. Ve a **Authentication → Users**
2. Click en **"Add user"**
3. Email: `admin@elpinon.com`
4. Password: `[tu contraseña segura]`
5. Click en **"Add user"**
6. Copia el **UID** del usuario creado

7. Ve a **Firestore Database → Data**
8. Navega a colección `usuarios`
9. Crea documento con ID = UID copiado
10. Añade campos:
    ```
    uid: [el UID del usuario]
    email: "admin@elpinon.com"
    nombre: "Administrador"
    rol: "admin"
    activo: true
    created_at: [timestamp actual]
    ```

### Opción B: Desde la App

1. Regístrate normalmente en la app
2. Ve a Firestore Console
3. Encuentra tu usuario en la colección `usuarios`
4. Edita el campo `rol` → cambia a `"admin"`

---

## 🚀 Desplegar Frontend Actualizado

1. **El build ya está listo** en: `frontend/build/`

2. **Subir a Hostinger:**
   - Accede a File Manager de Hostinger
   - Ve a `public_html/`
   - **Elimina** todo el contenido actual
   - **Sube** todo el contenido de `frontend/build/`
   - Asegúrate de incluir el archivo `.htaccess`

3. **Verificar:**
   - Accede a `https://almacenlocal.com`
   - Abre la consola (F12)
   - No debería haber errores de Firebase

---

## ✅ Checklist de Configuración

- [ ] Firestore Database habilitada
- [ ] Reglas de Firestore configuradas
- [ ] Authentication habilitada (Email/Password)
- [ ] Dominios autorizados añadidos:
  - [ ] almacenlocal.com
  - [ ] www.almacenlocal.com
  - [ ] elpinon.almacenlocal.com
- [ ] Storage habilitado
- [ ] Reglas de Storage configuradas
- [ ] Usuario administrador creado
- [ ] Categorías iniciales creadas
- [ ] Frontend desplegado en Hostinger
- [ ] App probada en producción

---

## 🔍 Verificar que Todo Funciona

### 1. Probar Autenticación
```
https://almacenlocal.com
```
- Registrarte como nuevo usuario
- Iniciar sesión
- Cerrar sesión

### 2. Probar Firestore
- Ver productos (si ya creaste algunos)
- Añadir al carrito
- Crear pedido

### 3. Verificar Consola
Presiona F12 y verifica que NO haya errores en:
- ❌ Firebase initialization
- ❌ Firestore connection
- ❌ Authentication
- ❌ CORS

---

## 📝 Notas Importantes

### Diferencias con Proyecto Anterior

**Proyecto Antiguo:** `abarrote-1b0ce`
**Proyecto Nuevo:** `elpinon-bf321`

Si tienes datos en el proyecto antiguo que quieres migrar:

1. Exporta datos del proyecto antiguo
2. Importa al proyecto nuevo
3. O usa ambos proyectos (desarrollo vs producción)

### URLs Importantes

```
Firebase Console:
https://console.firebase.google.com/project/elpinon-bf321

Frontend Producción:
https://almacenlocal.com

Subdomain Backend (si configuras):
https://elpinon.almacenlocal.com
```

---

## 🆘 Problemas Comunes

### Error: "Missing or insufficient permissions"
**Solución:** Verifica las reglas de Firestore

### Error: "Auth domain not authorized"
**Solución:** Añade tu dominio en Authentication → Settings → Authorized domains

### Error: "Firebase: Error (auth/unauthorized-domain)"
**Solución:** Mismo que arriba

### Los productos no aparecen
**Solución:** Crea categorías y productos en Firestore

---

**¿Listo para configurar? Ve a Firebase Console y sigue los pasos.**
