# 🚀 Guía de Migración SQL a Firestore

## El Piñón - Hacienda Las Araucarias

Esta guía te ayudará a integrar el esquema SQL de Oracle en Firebase Firestore paso a paso.

---

## 📋 Pre-requisitos

✅ Proyecto de Firebase creado
✅ Firebase configurado en el proyecto (`frontend/src/config/firebase.ts`)
✅ Firestore Database habilitado en Firebase Console
✅ Firebase CLI instalado (`npm install -g firebase-tools`)

---

## 🔄 Diferencias Clave: SQL vs Firestore

| Concepto SQL | Equivalente Firestore |
|--------------|----------------------|
| Tabla | Colección |
| Fila | Documento |
| Columna | Campo |
| Foreign Key | Referencia o dato embebido |
| JOIN | Subconsulta o desnormalización |
| INDEX | Índice compuesto |

---

## 📁 Paso 1: Estructura de Archivos

```
frontend/
├── src/
│   ├── services/
│   │   └── firestore-migration.ts      ← Script de migración
│   ├── components/
│   │   └── admin/
│   │       └── DatabaseMigrationPage.tsx  ← Panel de admin
│   └── config/
│       └── firebase.ts                 ← Configuración Firebase
├── firestore.rules                     ← Reglas de seguridad actuales
├── firestore.rules.new                 ← Reglas de seguridad nuevas
└── firestore.indexes.json              ← Índices compuestos
```

---

## 🛠️ Paso 2: Actualizar Reglas de Seguridad

### Opción A: Firebase Console (Recomendado)

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto: `abarrote-1b0ce`
3. Ve a **Firestore Database** → **Reglas**
4. Copia el contenido de `firestore.rules.new`
5. Pega en el editor y haz clic en **Publicar**

### Opción B: Firebase CLI

```bash
cd frontend
cp firestore.rules.new firestore.rules
firebase deploy --only firestore:rules
```

---

## 🗄️ Paso 3: Ejecutar Migración

### Método 1: Panel de Administración (Interfaz Gráfica)

1. Inicia el proyecto:
   ```bash
   cd frontend
   npm start
   ```

2. Accede al panel de migración:
   ```
   http://localhost:3000/admin/database-migration
   ```

3. Haz clic en **"Ejecutar Migración"**

4. Espera a que todos los pasos se completen ✅

5. Haz clic en **"Verificar Estado"** para confirmar

### Método 2: Consola del Navegador (Manual)

1. Abre la consola del navegador (F12)

2. Ejecuta:
   ```javascript
   import('./services/firestore-migration')
     .then(module => module.runFullMigration())
     .then(result => console.log('Migración completada:', result))
     .catch(error => console.error('Error:', error));
   ```

---

## 📊 Paso 4: Crear Índices Compuestos

Algunos de estos índices se crearán automáticamente cuando hagas consultas, pero puedes pre-crearlos:

1. Ve a **Firebase Console** → **Firestore** → **Índices**

2. Crea estos índices compuestos:

```
Colección: productos
Campos: categoriaId (Asc), estaActivo (Asc), createdAt (Desc)

Colección: pedidos
Campos: usuarioId (Asc), estado (Asc), createdAt (Desc)

Colección: pedidos
Campos: estado (Asc), createdAt (Desc)

Colección: boletas
Campos: usuarioId (Asc), fechaEmision (Desc)
```

O actualiza `firestore.indexes.json`:

```json
{
  "indexes": [
    {
      "collectionGroup": "productos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "categoriaId", "order": "ASCENDING" },
        { "fieldPath": "estaActivo", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "pedidos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "usuarioId", "order": "ASCENDING" },
        { "fieldPath": "estado", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    }
  ]
}
```

Luego despliega:
```bash
firebase deploy --only firestore:indexes
```

---

## ✅ Paso 5: Verificar Migración

### En Firebase Console:

1. Ve a **Firestore Database** → **Datos**
2. Verifica que existan estas colecciones:
   - ✅ `roles_usuario` (3 documentos)
   - ✅ `estados_pedido` (6 documentos)
   - ✅ `metodos_entrega` (2 documentos)
   - ✅ `estados_boleta` (3 documentos)
   - ✅ `metodos_pago` (4 documentos)
   - ✅ `estados_pago` (4 documentos)
   - ✅ `categorias` (4 documentos)
   - ✅ `configuracion` (2 documentos)

### En tu aplicación:

```javascript
import { verificarMigracion } from './services/firestore-migration';

verificarMigracion().then(resultado => {
  console.log('Verificación:', resultado ? 'OK' : 'ERROR');
});
```

---

## 🏗️ Paso 6: Crear Productos (Post-Migración)

Los productos NO se migran automáticamente. Usa una de estas opciones:

### Opción A: Panel de Administración

1. Ve a `http://localhost:3000/admin/productos`
2. Haz clic en **"Agregar Producto"**
3. Llena el formulario y guarda

### Opción B: Script de Importación Masiva

```typescript
import { collection, addDoc } from 'firebase/firestore';
import { db } from './config/firebase';

const productos = [
  {
    nombreProducto: 'Porotos Negros 1kg',
    descripcion: 'Porotos negros orgánicos...',
    precio: 3500,
    stockDisponible: 100,
    codigoSku: 'PON-1KG-001',
    categoriaId: 'id_categoria_menestras',
    categoriaNombre: 'Menestras',
    estaActivo: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  // ... más productos
];

for (const producto of productos) {
  await addDoc(collection(db, 'productos'), producto);
}
```

---

## 👥 Paso 7: Gestión de Usuarios

Los usuarios se crean automáticamente con Firebase Authentication:

### Cuando un usuario se registra:

1. Firebase Auth crea la cuenta
2. Se crea automáticamente el documento en `/users/{uid}`
3. Los datos incluyen:
   - `uid`: ID de Firebase Auth
   - `email`: Email del usuario
   - `rol`: Por defecto `'cliente'`
   - `createdAt`: Timestamp actual

### Crear un Administrador:

```javascript
// En Firebase Console → Firestore → users → {userId}
// Edita el documento y cambia:
{
  rol: 'admin',
  isStaff: true,
  isSuperuser: true
}
```

---

## 🔐 Paso 8: Seguridad y Permisos

### Niveles de Acceso:

| Rol | Permisos |
|-----|----------|
| **cliente** | - Ver productos<br>- Crear pedidos<br>- Ver sus pedidos<br>- Actualizar perfil |
| **repartidor** | - Ver pedidos asignados<br>- Actualizar estado de entrega<br>- Ver productos |
| **admin** | - Acceso total<br>- Crear/editar/eliminar productos<br>- Gestionar usuarios<br>- Ver todas las boletas |

### Proteger Rutas de Admin:

```tsx
import { useFirebaseAuth } from '../context/FirebaseAuthContext';

const AdminRoute = ({ children }) => {
  const { user } = useFirebaseAuth();
  
  if (!user || user.rol !== 'admin') {
    return <Navigate to="/" />;
  }
  
  return children;
};
```

---

## 🧪 Paso 9: Testing

### Pruebas básicas:

```javascript
// 1. Leer categorías (público)
const categoriasRef = collection(db, 'categorias');
const snapshot = await getDocs(categoriasRef);
console.log('Categorías:', snapshot.size);

// 2. Crear pedido (autenticado)
const pedido = {
  usuarioId: user.uid,
  montoTotal: 15000,
  estado: 'recibido',
  items: [
    {
      productoId: 'prod_123',
      nombreProducto: 'Porotos Negros',
      cantidad: 2,
      precioUnitario: 3500,
      subtotal: 7000
    }
  ],
  createdAt: new Date()
};
await addDoc(collection(db, 'pedidos'), pedido);

// 3. Verificar permisos
// Intenta crear un producto sin ser admin (debería fallar)
```

---

## 🐛 Troubleshooting

### Error: "Missing or insufficient permissions"

**Causa**: Las reglas de seguridad no están actualizadas

**Solución**:
```bash
firebase deploy --only firestore:rules
```

### Error: "The query requires an index"

**Causa**: Falta crear un índice compuesto

**Solución**:
1. Firebase te dará un link en el error
2. Haz clic y crea el índice automáticamente
3. O créalo manualmente en Firebase Console

### Error: "Cannot read property 'rol' of undefined"

**Causa**: El documento del usuario no existe en Firestore

**Solución**:
```javascript
// Crear documento de usuario al registrarse
await setDoc(doc(db, 'users', user.uid), {
  email: user.email,
  rol: 'cliente',
  createdAt: new Date()
});
```

---

## 📈 Próximos Pasos

Una vez completada la migración:

1. ✅ **Crear productos** desde el panel de administración
2. ✅ **Configurar pagos** (Webpay, Mercadopago, etc.)
3. ✅ **Configurar envíos** (zonas y costos)
4. ✅ **Crear usuarios de prueba** para testing
5. ✅ **Probar flujo completo** de compra
6. ✅ **Configurar notificaciones** por email
7. ✅ **Deploy a producción**

---

## 📞 Soporte

Si tienes problemas:

1. Revisa la consola del navegador (F12)
2. Revisa los logs de Firebase Console
3. Verifica las reglas de seguridad
4. Consulta la [documentación de Firestore](https://firebase.google.com/docs/firestore)

---

## 🎉 ¡Migración Completada!

Tu base de datos SQL ahora está en Firestore y lista para escalar! 🚀
