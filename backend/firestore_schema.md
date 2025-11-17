# Esquema Firestore para El Piñón - Hacienda Las Araucarias
## Mapeo exacto de Oracle SQL → Firestore NoSQL

## 📊 Estructura de Colecciones y Documentos

### 🔑 Principios de diseño aplicados:
1. **Nombres idénticos**: Mantener los mismos nombres de campos de Oracle
2. **Desnormalización estratégica**: Solo donde mejore el rendimiento
3. **Subcollections**: Para relaciones uno-a-muchos
4. **Embedding limitado**: Solo para datos que siempre se consultan juntos

---

## 📁 Colecciones Principales

### 1️⃣ `/usuarios/{id_usuario}` 
**Mapeo de tabla: `usuarios`**

```javascript
{
  // ID generado por Firestore (equivale a id_usuario)
  id_usuario: "auto_generated_id",
  
  nombre_usuario: "juan.perez",
  nombre_completo: "Juan Pérez González",
  correo_electronico: "juan@email.com",
  hash_contrasena: "firebase_auth_uid", // En Firestore usamos Firebase Auth
  telefono: "+56912345678",
  rol: "cliente", // "cliente" | "admin" | "repartidor"
  esta_activo: true,
  es_staff: false,
  es_superusuario: false,
  fecha_registro: timestamp,
  ultimo_acceso: timestamp,
  fecha_creacion: timestamp
}
```

#### Subcolección: `/usuarios/{id_usuario}/direcciones/{id_direccion}`
**Mapeo de tabla: `direcciones`**

```javascript
{
  id_direccion: "auto_generated_id",
  id_usuario: "ref_to_parent", // Referencia al padre
  calle: "Av. Libertador Bernardo O'Higgins",
  numero: "1234",
  comuna: "Santiago",
  ciudad: "Santiago",
  instrucciones_entrega: "Dejar en portería, tocar timbre 301",
  latitud: -33.4489,
  longitud: -70.6693,
  es_principal: true,
  fecha_creacion: timestamp
}
```

---

### 2️⃣ `/categorias/{id_categoria}`
**Mapeo de tabla: `categorias`**

```javascript
{
  id_categoria: "auto_generated_id",
  nombre_categoria: "Menestras",
  slug: "menestras",
  descripcion: "Legumbres y granos seleccionados de nuestra hacienda",
  esta_activa: true,
  fecha_creacion: timestamp
}
```

---

### 3️⃣ `/productos/{id_producto}`
**Mapeo de tabla: `productos`**

```javascript
{
  id_producto: "auto_generated_id",
  id_categoria: "ref_to_categoria",
  nombre_producto: "Porotos Negros 1kg",
  descripcion: "Porotos negros orgánicos cultivados en nuestra hacienda...",
  precio: 3500,
  stock_disponible: 150,
  url_imagen: "https://storage.googleapis.com/.../producto.jpg",
  codigo_sku: "PON-1KG-001",
  esta_activo: true,
  fecha_creacion: timestamp,
  fecha_actualizacion: timestamp
}
```

#### Subcolección: `/productos/{id_producto}/resenas_producto/{id_resena}`
**Mapeo de tabla: `resenas_producto`**

```javascript
{
  id_resena: "auto_generated_id",
  id_producto: "ref_to_parent",
  id_usuario: "ref_to_user",
  calificacion: 5,
  comentario: "Excelente producto, muy frescos",
  fecha_creacion: timestamp
}
```

#### Subcolección: `/productos/{id_producto}/movimientos_stock/{id_movimiento}`
**Mapeo de tabla: `movimientos_stock`**

```javascript
{
  id_movimiento: "auto_generated_id",
  id_producto: "ref_to_parent",
  tipo_movimiento: "ingreso", // "ingreso" | "venta" | "ajuste" | "devolucion"
  cantidad: 50,
  origen: "Compra a proveedor X",
  notas: "Lote 2024-11-17",
  fecha_movimiento: timestamp
}
```

---

### 4️⃣ `/pedidos/{id_pedido}`
**Mapeo de tabla: `pedidos`**

```javascript
{
  id_pedido: "auto_generated_id",
  id_usuario: "ref_to_user",
  id_direccion: "ref_to_direccion",
  id_repartidor: "ref_to_repartidor", // null si es retiro en tienda
  
  fecha_pedido: timestamp,
  monto_total: 17000,
  estado: "recibido", // ver tabla estados_pedido
  metodo_entrega: "despacho", // ver tabla metodos_entrega
  notas_pedido: "Llamar antes de entregar",
  fecha_creacion: timestamp
}
```

#### Subcolección: `/pedidos/{id_pedido}/detalle_pedido/{id_detalle}`
**Mapeo de tabla: `detalle_pedido`**

```javascript
{
  id_detalle: "auto_generated_id",
  id_pedido: "ref_to_parent",
  id_producto: "ref_to_producto",
  cantidad: 2,
  precio_unitario: 3500, // Precio congelado al momento de la compra
  nombre_producto: "Porotos Negros 1kg", // Nombre congelado
  subtotal: 7000
}
```

---

### 5️⃣ `/boletas/{id_boleta}`
**Mapeo de tabla: `boletas`**

```javascript
{
  id_boleta: "auto_generated_id",
  folio_boleta: "B-2025-001234",
  id_usuario: "ref_to_user",
  id_pedido: "ref_to_pedido",
  
  fecha_emision: timestamp,
  subtotal: 15000,
  impuestos: 2850, // 19% IVA
  descuento: 0,
  total: 17850,
  metodo_pago: "transferencia", // ver tabla metodos_pago
  estado: "emitida", // ver tabla estados_boleta
  notas_boleta: "",
  fecha_creacion: timestamp
}
```

#### Subcolección: `/boletas/{id_boleta}/detalle_boleta/{id_detalle_boleta}`
**Mapeo de tabla: `detalle_boleta`**

```javascript
{
  id_detalle_boleta: "auto_generated_id",
  id_boleta: "ref_to_parent",
  id_producto: "ref_to_producto",
  nombre_producto: "Porotos Negros 1kg", // Congelado
  cantidad: 2,
  precio_unitario: 3500, // Congelado
  subtotal: 7000
}
```

---

### 6️⃣ `/pagos/{id_pago}`
**Mapeo de tabla: `pagos`**

```javascript
{
  id_pago: "auto_generated_id",
  id_usuario: "ref_to_user",
  id_pedido: "ref_to_pedido",
  id_boleta: "ref_to_boleta",
  
  proveedor_pago: "webpay",
  referencia_externa: "TRX-123456789",
  monto: 17850,
  metodo_pago: "transferencia", // ver tabla metodos_pago
  estado: "confirmado", // ver tabla estados_pago
  
  fecha_pago: timestamp,
  fecha_actualizacion: timestamp
}
```

---

## 📋 Colecciones de Catálogo/Referencia

### 7️⃣ `/roles_usuario/{codigo}`
**Mapeo de tabla: `roles_usuario`**

```javascript
{
  codigo: "cliente", // PK
  descripcion: "Cliente"
}
```

### 8️⃣ `/estados_pedido/{codigo}`
**Mapeo de tabla: `estados_pedido`**

```javascript
{
  codigo: "recibido", // PK
  descripcion: "Recibido"
}
```

### 9️⃣ `/metodos_entrega/{codigo}`
**Mapeo de tabla: `metodos_entrega`**

```javascript
{
  codigo: "despacho", // PK
  descripcion: "Despacho a domicilio"
}
```

### 🔟 `/estados_boleta/{codigo}`
**Mapeo de tabla: `estados_boleta`**

```javascript
{
  codigo: "emitida", // PK
  descripcion: "Emitida"
}
```

### 1️⃣1️⃣ `/metodos_pago/{codigo}`
**Mapeo de tabla: `metodos_pago`**

```javascript
{
  codigo: "efectivo", // PK
  descripcion: "Efectivo"
}
```

### 1️⃣2️⃣ `/estados_pago/{codigo}`
**Mapeo de tabla: `estados_pago`**

```javascript
{
  codigo: "pendiente", // PK
  descripcion: "Pendiente"
}
```

---

## 🔐 Reglas de Seguridad de Firestore

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Funciones helper
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    function isAdmin() {
      return isAuthenticated() && 
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.rol == 'admin';
    }
    
    // Users - Solo el dueño o admin pueden leer/escribir
    match /users/{userId} {
      allow read: if isOwner(userId) || isAdmin();
      allow create: if isAuthenticated();
      allow update: if isOwner(userId) || isAdmin();
      allow delete: if isAdmin();
      
      // Subcolección de direcciones
      match /direcciones/{direccionId} {
        allow read, write: if isOwner(userId) || isAdmin();
      }
    }
    
    // Categorías - Todos pueden leer, solo admin puede escribir
    match /categorias/{categoriaId} {
      allow read: if true;
      allow write: if isAdmin();
    }
    
    // Productos - Todos pueden leer, solo admin puede escribir
    match /productos/{productoId} {
      allow read: if true;
      allow write: if isAdmin();
      
      // Reviews - Usuarios autenticados pueden crear, admin puede borrar
      match /reviews/{reviewId} {
        allow read: if true;
        allow create: if isAuthenticated();
        allow update: if isOwner(resource.data.usuarioId) || isAdmin();
        allow delete: if isAdmin();
      }
      
      // Stock movements - Solo admin
      match /stockMovimientos/{movimientoId} {
        allow read, write: if isAdmin();
      }
    }
    
    // Pedidos - Usuario puede leer sus pedidos, admin puede ver todos
    match /pedidos/{pedidoId} {
      allow read: if isOwner(resource.data.usuarioId) || isAdmin();
      allow create: if isAuthenticated();
      allow update: if isAdmin();
      allow delete: if isAdmin();
    }
    
    // Boletas - Usuario puede leer sus boletas, admin puede ver todas
    match /boletas/{boletaId} {
      allow read: if isOwner(resource.data.usuarioId) || isAdmin();
      allow write: if isAdmin();
    }
    
    // Pagos - Usuario puede leer sus pagos, admin puede ver todos
    match /pagos/{pagoId} {
      allow read: if isOwner(resource.data.usuarioId) || isAdmin();
      allow create: if isAuthenticated();
      allow update: if isAdmin();
    }
    
    // Configuración - Todos pueden leer, solo admin puede escribir
    match /configuracion/{settingKey} {
      allow read: if true;
      allow write: if isAdmin();
    }
  }
}
```

---

## 📝 Índices Compuestos Recomendados

En Firebase Console → Firestore → Indexes, crear:

```javascript
// Productos por categoría y activos
Collection: productos
Fields: categoriaId (Ascending), activo (Ascending), createdAt (Descending)

// Pedidos por usuario y estado
Collection: pedidos
Fields: usuarioId (Ascending), estado (Ascending), createdAt (Descending)

// Pedidos por fecha
Collection: pedidos
Fields: estado (Ascending), createdAt (Descending)

// Boletas por usuario y fecha
Collection: boletas
Fields: usuarioId (Ascending), fecha (Descending)

// Reviews por producto y calificación
Collection: productos/{productoId}/reviews
Fields: calificacion (Descending), createdAt (Descending)
```

---

## 🚀 Ventajas de esta estructura NoSQL:

✅ **Lectura rápida**: Datos desnormalizados listos para mostrar
✅ **Escalabilidad**: Firestore escala automáticamente
✅ **Tiempo real**: Listeners para actualizaciones en vivo
✅ **Seguridad**: Reglas granulares por colección
✅ **Búsqueda**: Integración con Algolia para búsqueda avanzada
✅ **Sin servidor**: No necesitas gestionar infraestructura
✅ **Gratis hasta cierto punto**: Generous free tier

## ⚠️ Consideraciones:

❌ **No soporta JOINs**: Debes desnormalizar datos
❌ **Consultas limitadas**: No puedes hacer OR complejos
❌ **Transacciones limitadas**: Máximo 500 documentos
❌ **Costo por operación**: Paga por lecturas/escrituras
