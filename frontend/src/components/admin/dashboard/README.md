# Dashboard de Administrador

Esta carpeta contiene todos los componentes relacionados con el panel de administración del sistema.

## Estructura

- `Layout.tsx` - Layout principal del dashboard de administrador
- `Dashboard.tsx` / `DashboardSimple.tsx` - Página principal del dashboard
- `DashboardPedidos.tsx` - Gestión de pedidos offline
- `DashboardPedidosOnline.tsx` - Gestión de pedidos online
- `DashboardProductos.tsx` / `DashboardProductosBasic.tsx` - Gestión de productos
- `DashboardCategorias.tsx` - Gestión de categorías
- `DashboardProveedores.tsx` - Gestión de proveedores
- `DashboardInventario.tsx` - Gestión de inventario
- `DashboardVentas.tsx` - Gestión de ventas
- `DashboardClientes.tsx` - Gestión de clientes
- `DashboardReportes.tsx` - Reportes y estadísticas
- `DashboardPagos.tsx` - Gestión de pagos

## Uso

Todos los componentes del dashboard de administrador están protegidos por `FirebaseProtectedRoute` y requieren autenticación de administrador.

## Separación de responsabilidades

- **Admin Dashboard**: Componentes de gestión y administración del sistema
- **Customer Dashboard**: Componentes para clientes (en `/components/customer/`)
- **Public Components**: Componentes públicos (en `/components/public/`)