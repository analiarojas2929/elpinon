# El Piñón - Hacienda Las Araucarias 🌲

Sistema completo de e-commerce para tienda de abarrotes y menestras artesanales, desarrollado con Django (backend), React con TypeScript (frontend) y Firebase para autenticación y hosting.

## 🚀 Características Principales

### 🛍️ **E-commerce Completo**
- **Catálogo de Productos**: Navegación intuitiva con categorías y filtros
- **Carrito de Compras**: Gestión de productos con drawer lateral responsivo
- **Sistema de Checkout**: Proceso de compra completo y seguro
- **Autenticación**: Login/Register con Firebase Authentication (Google, Email)

### 📱 **Experiencia de Usuario**
- **Diseño Responsivo**: Navegación hamburguesa en móviles
- **Interfaz Moderna**: Material-UI v7 con tema personalizado
- **Modales Interactivos**: Login y registro sin redireccionamiento
- **Animaciones**: Transiciones suaves y microinteracciones

### 👨‍💼 **Panel de Administrador**
- **Dashboard Administrativo**: Estadísticas de ventas y inventario
- **Gestión de Productos**: CRUD completo con carga de imágenes
- **Control de Inventario**: Seguimiento de stock y alertas
- **Reportes**: Analytics de ventas y productos más vendidos
- **Gestión de Usuarios**: Administración de clientes y roles

## 📁 Estructura del Proyecto

```
el-pinon/
├── backend/              # Django REST API
│   ├── abarrotes_api/    # Configuración principal
│   ├── auth_app/         # Autenticación y usuarios
│   ├── productos/        # Gestión de productos
│   ├── inventario/       # Control de stock
│   ├── ventas/           # Sistema de ventas
│   ├── pedidos/          # Gestión de pedidos
│   ├── db.sqlite3        # Base de datos
│   └── manage.py
├── frontend/             # React + TypeScript
│   ├── src/
│   │   ├── components/   # Componentes organizados
│   │   │   ├── admin/    # Panel administrativo
│   │   │   ├── auth/     # Login/Register modals
│   │   │   ├── customer/ # Dashboard cliente
│   │   │   ├── navigation/ # Navegación unificada
│   │   │   └── pages/    # Páginas públicas
│   │   ├── context/      # Context providers
│   │   ├── services/     # APIs y servicios
│   │   └── types/        # TypeScript definitions
│   ├── public/           # Assets estáticos
│   ├── firebase.json     # Configuración Firebase
│   └── package.json
└── README.md
```

## 🛠️ Instalación y Configuración

### 📋 Prerrequisitos
- Node.js 18+ 
- Python 3.8+
- Git

### 🔧 Backend (Django)
```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic
python manage.py runserver 8001
```

### ⚡ Frontend (React + TypeScript)
```bash
cd frontend
npm install
npm start              # Desarrollo
npm run build          # Producción
```

### 🔥 Firebase Setup
```bash
# Instalar Firebase CLI
npm install -g firebase-tools

# Inicializar proyecto
firebase login
firebase init

# Deploy
firebase deploy
```

### 🌐 Variables de Entorno
Crear `.env` en `/frontend`:
```env
REACT_APP_API_URL=http://localhost:8001/api
REACT_APP_FIREBASE_API_KEY=tu_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
```

## 💻 Stack Tecnológico

### 🔙 Backend
- **Django 4.2** - Framework web robusto
- **Django REST Framework** - APIs RESTful
- **SQLite** (desarrollo) / **PostgreSQL** (producción)
- **Django CORS Headers** - Manejo de CORS
- **Pillow** - Procesamiento de imágenes

### 🎨 Frontend
- **React 19.2** - Biblioteca de UI
- **TypeScript** - Tipado estático
- **Material-UI v7** - Componentes de diseño
- **React Router DOM** - Enrutamiento
- **Axios** - Cliente HTTP
- **Firebase** - Autenticación y hosting

### 🔥 Firebase Services
- **Authentication** - Google, Email/Password
- **Hosting** - Deploy automático
- **Firestore** - Base de datos NoSQL (opcional)
- **Storage** - Almacenamiento de archivos

### 🎯 Herramientas de Desarrollo
- **Vite** - Build tool rápido
- **ESLint** - Linting de código
- **Prettier** - Formateo de código
- **Git** - Control de versiones

## 🔌 API Endpoints

### 🔐 Autenticación
- `POST /api/auth/register/` - Registro de usuarios
- `POST /api/auth/login/` - Inicio de sesión
- `POST /api/auth/logout/` - Cerrar sesión
- `GET /api/auth/user/` - Perfil del usuario

### 📦 Productos
- `GET /api/productos/` - Lista de productos
- `POST /api/productos/` - Crear producto (admin)
- `PUT /api/productos/{id}/` - Actualizar producto (admin)
- `DELETE /api/productos/{id}/` - Eliminar producto (admin)
- `GET /api/productos/categorias/` - Lista de categorías

### 📊 Inventario
- `GET /api/inventario/` - Estado del inventario
- `POST /api/inventario/` - Actualizar stock (admin)
- `GET /api/inventario/alertas/` - Productos con stock bajo

### 💰 Ventas y Pedidos
- `POST /api/ventas/` - Registrar venta
- `GET /api/pedidos/` - Lista de pedidos
- `PUT /api/pedidos/{id}/status/` - Actualizar estado (admin)

### 📈 Reportes (Admin)
- `GET /api/reportes/dashboard/` - Estadísticas generales
- `GET /api/reportes/ventas/` - Reportes de ventas
- `GET /api/reportes/productos-populares/` - Productos más vendidos

## 👨‍💼 Panel de Administrador

### 🔑 Acceso Administrativo
- **URL**: `/admin/dashboard`
- **Credenciales**: Crear superusuario con Django
- **Permisos**: Solo usuarios con `is_staff=True`

### 📊 Dashboard Principal
- **Métricas en Tiempo Real**: Ventas del día, productos, usuarios
- **Gráficos Interactivos**: Tendencias de ventas, productos populares
- **Alertas**: Stock bajo, pedidos pendientes
- **Accesos Rápidos**: Gestión de productos, inventario, pedidos

### 🛠️ Funcionalidades Administrativas

#### 📦 Gestión de Productos
- ✅ CRUD completo de productos
- ✅ Carga y gestión de imágenes
- ✅ Organización por categorías
- ✅ Control de precios y ofertas
- ✅ Estados (activo/inactivo)

#### 📋 Control de Inventario
- ✅ Seguimiento de stock en tiempo real
- ✅ Alertas de productos agotados
- ✅ Historial de movimientos
- ✅ Actualización masiva de inventario

#### 👥 Gestión de Usuarios
- ✅ Lista de clientes registrados
- ✅ Gestión de roles y permisos
- ✅ Estadísticas de actividad
- ✅ Soporte al cliente

#### 🛒 Gestión de Pedidos
- ✅ Vista de pedidos en tiempo real
- ✅ Cambio de estados (pendiente, procesando, enviado)
- ✅ Seguimiento de envíos
- ✅ Generación de facturas

### 📱 Responsive Admin Panel
- ✅ Diseño adaptable para tablets y móviles
- ✅ Navegación lateral colapsible
- ✅ Interfaz optimizada para gestión rápida

## 🚀 Deploy y Producción

### 🌐 Firebase Hosting
```bash
# Build y deploy
npm run build
firebase deploy
```

### 🔧 Configuración de Producción
- **Frontend**: Firebase Hosting
- **Backend**: Railway/Heroku/DigitalOcean
- **Base de datos**: PostgreSQL
- **CDN**: Firebase Storage para imágenes

## 🎯 Roadmap

### 🔜 Próximas Funcionalidades
- [ ] Sistema de cupones y descuentos
- [ ] Programa de fidelización de clientes
- [ ] Notificaciones push
- [ ] Chat de soporte en vivo
- [ ] Integración con sistemas de pago (WebPay, PayPal)
- [ ] API móvil para app nativa
- [ ] Sistema de reviews y calificaciones
- [ ] Multi-tienda y franquicias

## 🤝 Contribución

### 📝 Guía de Contribución
1. **Fork** el proyecto
2. **Crea una rama** para tu feature:
   ```bash
   git checkout -b feature/nueva-funcionalidad
   ```
3. **Commit** tus cambios:
   ```bash
   git commit -m "feat: agregar nueva funcionalidad"
   ```
4. **Push** a la rama:
   ```bash
   git push origin feature/nueva-funcionalidad
   ```
5. **Crea un Pull Request**

### 🏷️ Convención de Commits
- `feat:` Nueva funcionalidad
- `fix:` Corrección de errores
- `docs:` Documentación
- `style:` Cambios de formato
- `refactor:` Refactorización de código
- `test:` Agregar tests

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver `LICENSE` para más detalles.

## 📞 Contacto

- **Proyecto**: El Piñón - Hacienda Las Araucarias
- **Desarrolladora**: Analía Rojas
- **GitHub**: [@analiarojas2929](https://github.com/analiarojas2929)
- **Repositorio**: [elpinon](https://github.com/analiarojas2929/elpinon)

---

⭐ **¡Si te gusta este proyecto, dale una estrella en GitHub!** ⭐