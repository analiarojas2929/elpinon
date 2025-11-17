# Esquema Firestore para El Piñón - Hacienda Las Araucarias

## 📊 Estructura de Colecciones y Documentos

### 🔑 Reglas de diseño NoSQL aplicadas:
1. **Desnormalización**: Duplicar datos frecuentemente consultados
2. **Referencias**: Para relaciones muchos-a-muchos
3. **Subcollections**: Para datos jerárquicos
4. **Embedding**: Para datos que siempre se consultan juntos

---

## 📁 Colecciones Principales

### 1️⃣ `/users/{userId}`
```javascript
{
  uid: "firebase_auth_uid",
  username: "usuario123",
  nombre: "Juan",
  apellido: "Pérez",
  email: "juan@email.com",
  telefono: "+56912345678",
  rol: "cliente", // "cliente" | "admin" | "repartidor"
  isActive: true,
  isStaff: false,
  isSuperuser: false,
  createdAt: timestamp,
  lastLogin: timestamp,
  
  // Dirección principal (desnormalizada para acceso rápido)
  direccionPrincipal: {
    calle: "Av. Principal",
    numero: "123",
    comuna: "Santiago",
    ciudad: "Santiago",
    lat: -33.4489,
    lng: -70.6693
  }
}
```

#### Subcolección: `/users/{userId}/direcciones/{direccionId}`
```javascript
{
  calle: "Av. Secundaria",
  numero: "456",
  comuna: "Providencia",
  ciudad: "Santiago",
  instrucciones: "Dejar en portería",
  lat: -33.4372,
  lng: -70.6506,
  principal: false,
  createdAt: timestamp
}
```

---

### 2️⃣ `/categorias/{categoriaId}`
```javascript
{
  nombre: "Menestras",
  slug: "menestras",
  descripcion: "Productos artesanales de la hacienda",
  activo: true,
  productoCount: 25, // Contador desnormalizado
  createdAt: timestamp
}
```

---

### 3️⃣ `/productos/{productoId}`
```javascript
{
  categoriaId: "ref_to_categoria",
  categoriaNombre: "Menestras", // Desnormalizado
  nombre: "Porotos Negros 1kg",
  descripcion: "Porotos negros orgánicos...",
  precio: 3500,
  stock: 150,
  imagenUrl: "https://storage.googleapis.com/.../producto.jpg",
  sku: "PON-1KG-001",
  activo: true,
  
  // Métricas desnormalizadas
  rating: 4.5,
  reviewCount: 12,
  ventasTotales: 234,
  
  createdAt: timestamp,
  updatedAt: timestamp
}
```

#### Subcolección: `/productos/{productoId}/reviews/{reviewId}`
```javascript
{
  usuarioId: "user_ref",
  usuarioNombre: "Juan Pérez", // Desnormalizado
  calificacion: 5,
  comentario: "Excelente producto",
  createdAt: timestamp
}
```

#### Subcolección: `/productos/{productoId}/stockMovimientos/{movimientoId}`
```javascript
{
  tipo: "entrada", // "entrada" | "salida" | "ajuste"
  cantidad: 50,
  stockAnterior: 100,
  stockNuevo: 150,
  origen: "Compra a proveedor X",
  notas: "Lote 2024-11",
  creadoEn: timestamp,
  creadoPor: "admin_user_id"
}
```

---

### 4️⃣ `/pedidos/{pedidoId}`
```javascript
{
  // IDs de referencia
  usuarioId: "user_ref",
  direccionId: "direccion_ref",
  repartidorId: "repartidor_ref", // null si es retiro en tienda
  
  // Datos desnormalizados del usuario
  usuarioNombre: "Juan Pérez",
  usuarioEmail: "juan@email.com",
  usuarioTelefono: "+56912345678",
  
  // Dirección de entrega (desnormalizada)
  direccionEntrega: {
    calle: "Av. Principal",
    numero: "123",
    comuna: "Santiago",
    ciudad: "Santiago",
    instrucciones: "Dejar en portería",
    lat: -33.4489,
    lng: -70.6693
  },
  
  // Datos del pedido
  numeroOrden: "PED-2024-001234",
  fechaCreacion: timestamp,
  montoSubtotal: 15000,
  montoEnvio: 2000,
  montoTotal: 17000,
  
  // Estados
  estado: "recibido", // "recibido" | "en_preparacion" | "listo_para_entrega" | "en_transito" | "entregado" | "cancelado"
  metodoEntrega: "despacho", // "despacho" | "retiro_tienda"
  
  // Tracking
  historialEstados: [
    {
      estado: "recibido",
      fecha: timestamp,
      nota: "Pedido recibido"
    },
    {
      estado: "en_preparacion",
      fecha: timestamp,
      nota: "En preparación"
    }
  ],
  
  // Items del pedido (desnormalizados - datos congelados)
  items: [
    {
      productoId: "prod_ref",
      nombreProducto: "Porotos Negros 1kg",
      sku: "PON-1KG-001",
      cantidad: 2,
      precioUnitario: 3500,
      subtotal: 7000,
      imagenUrl: "https://..."
    },
    {
      productoId: "prod_ref_2",
      nombreProducto: "Lentejas 500g",
      sku: "LEN-500G-001",
      cantidad: 3,
      precioUnitario: 2500,
      subtotal: 7500,
      imagenUrl: "https://..."
    }
  ],
  
  notas: "Llamar antes de entregar",
  createdAt: timestamp,
  updatedAt: timestamp
}
```

---

### 5️⃣ `/boletas/{boletaId}`
```javascript
{
  // Identificación
  folio: "BOL-2024-001234",
  
  // Referencias
  usuarioId: "user_ref",
  pedidoId: "pedido_ref",
  
  // Datos desnormalizados
  usuarioNombre: "Juan Pérez",
  usuarioEmail: "juan@email.com",
  
  // Montos
  fecha: timestamp,
  subtotal: 15000,
  impuestos: 2850, // 19% IVA
  descuento: 0,
  total: 17850,
  
  // Pago
  metodoPago: "transferencia", // "efectivo" | "tarjeta" | "transferencia" | "otro"
  estado: "emitida", // "pendiente" | "emitida" | "anulada"
  
  // Items (congelados del pedido)
  items: [
    {
      productoId: "prod_ref",
      nombreProducto: "Porotos Negros 1kg",
      cantidad: 2,
      precioUnitario: 3500,
      subtotal: 7000
    }
  ],
  
  notas: "",
  createdAt: timestamp
}
```

---

### 6️⃣ `/pagos/{pagoId}`
```javascript
{
  usuarioId: "user_ref",
  pedidoId: "pedido_ref",
  boletaId: "boleta_ref",
  
  // Datos del proveedor de pago
  proveedor: "webpay", // "webpay" | "mercadopago" | "khipu" | "manual"
  referenciaProveedor: "TRX-123456789",
  transactionId: "external_transaction_id",
  
  // Montos
  monto: 17850,
  metodoPago: "transferencia",
  estado: "confirmado", // "pendiente" | "confirmado" | "fallido" | "revertido"
  
  // Metadata
  metadata: {
    banco: "Banco Estado",
    numeroOperacion: "OP-987654",
    fechaTransferencia: timestamp
  },
  
  creadoEn: timestamp,
  actualizadoEn: timestamp
}
```

---

### 7️⃣ `/configuracion/{settingKey}`
Configuraciones globales del sistema:

```javascript
// Documento: /configuracion/general
{
  nombreTienda: "El Piñón - Hacienda Las Araucarias",
  email: "contacto@elpinon.com",
  telefono: "+56912345678",
  direccion: "Camino Las Araucarias km 15",
  horarioAtencion: {
    lunes: "09:00-18:00",
    martes: "09:00-18:00",
    miercoles: "09:00-18:00",
    jueves: "09:00-18:00",
    viernes: "09:00-18:00",
    sabado: "10:00-14:00",
    domingo: "Cerrado"
  },
  redesSociales: {
    facebook: "https://facebook.com/elpinon",
    instagram: "https://instagram.com/elpinon"
  }
}

// Documento: /configuracion/envios
{
  costoEnvioBase: 2000,
  envioGratisDesde: 30000,
  zonasEntrega: [
    {
      nombre: "Santiago Centro",
      comunas: ["Santiago", "Providencia", "Ñuñoa"],
      costoAdicional: 0
    },
    {
      nombre: "Santiago Oriente",
      comunas: ["Las Condes", "Vitacura", "Lo Barnechea"],
      costoAdicional: 1000
    }
  ]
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
