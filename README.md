# Sistema de Gestión de Abarrotes y Menestras

Este es un sistema completo de gestión para tiendas de abarrotes y menestras, desarrollado con Django (backend) y React (frontend).

## Características

- **Gestión de Productos**: Registro y administración de productos, categorías y precios
- **Control de Inventario**: Seguimiento de stock, alertas de productos agotados
- **Punto de Venta**: Sistema de ventas con cálculo automático y recibos
- **Reportes**: Dashboard con estadísticas de ventas y productos más vendidos
- **Gestión de Proveedores**: Administración de proveedores y compras

## Estructura del Proyecto

```
abarrotes-proyecto/
├── backend/          # Django REST API
│   ├── abarrotes_api/
│   ├── productos/
│   ├── inventario/
│   ├── ventas/
│   └── manage.py
├── frontend/         # React Application
│   ├── src/
│   ├── public/
│   └── package.json
└── README.md
```

## Instalación

### Backend (Django)
```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 8001
```

### Frontend (React)
```bash
cd frontend
npm install
npm start
```

## Tecnologías Utilizadas

### Backend
- Django 4.2
- Django REST Framework
- SQLite (desarrollo) / PostgreSQL (producción)
- Django CORS Headers

### Frontend
- React 18
- React Router DOM
- Axios
- Bootstrap / Material-UI
- Chart.js para gráficos

## API Endpoints

- `/api/productos/` - CRUD de productos
- `/api/categorias/` - Gestión de categorías
- `/api/inventario/` - Control de stock
- `/api/ventas/` - Registro de ventas
- `/api/proveedores/` - Gestión de proveedores
- `/api/reportes/` - Estadísticas y reportes

## Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crea un Pull Request