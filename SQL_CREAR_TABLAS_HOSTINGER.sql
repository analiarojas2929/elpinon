# Script SQL para Crear Tablas en Hostinger - El Piñón

## 📋 Instrucciones de Uso

1. **Accede a phpMyAdmin** en Hostinger
2. **Selecciona la base de datos:** `u807527370_elpinon`
3. **Click en la pestaña "SQL"**
4. **Copia y pega** TODO el código SQL de abajo
5. **Click en "Ejecutar" o "Go"**

---

## 🗄️ Script SQL Completo

```sql
-- ============================================
-- BASE DE DATOS: El Piñón Minimarket
-- ============================================

-- 1. Tabla de Categorías (debe crearse primero)
CREATE TABLE IF NOT EXISTS categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    icono VARCHAR(50),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_nombre (nombre),
    INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabla de Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uid VARCHAR(255) UNIQUE NOT NULL COMMENT 'Firebase UID',
    email VARCHAR(255) UNIQUE NOT NULL,
    nombre VARCHAR(255),
    telefono VARCHAR(20),
    rol ENUM('cliente', 'admin', 'vendedor') DEFAULT 'cliente',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    INDEX idx_uid (uid),
    INDEX idx_email (email),
    INDEX idx_rol (rol)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabla de Productos
CREATE TABLE IF NOT EXISTS productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    precio_descuento DECIMAL(10,2) NULL,
    stock INT DEFAULT 0,
    stock_minimo INT DEFAULT 10,
    categoria_id INT,
    imagen_url VARCHAR(500),
    codigo_barras VARCHAR(50),
    sku VARCHAR(50),
    activo BOOLEAN DEFAULT TRUE,
    destacado BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE SET NULL,
    INDEX idx_nombre (nombre),
    INDEX idx_categoria (categoria_id),
    INDEX idx_activo (activo),
    INDEX idx_destacado (destacado),
    INDEX idx_codigo_barras (codigo_barras),
    INDEX idx_sku (sku)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabla de Direcciones
CREATE TABLE IF NOT EXISTS direcciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(255) NOT NULL,
    direccion VARCHAR(500) NOT NULL,
    ciudad VARCHAR(100),
    region VARCHAR(100),
    codigo_postal VARCHAR(20),
    telefono VARCHAR(20),
    instrucciones TEXT,
    es_predeterminada BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_predeterminada (es_predeterminada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabla de Pedidos
CREATE TABLE IF NOT EXISTS pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero_pedido VARCHAR(50) UNIQUE NOT NULL,
    user_id VARCHAR(255) NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    impuestos DECIMAL(10,2) DEFAULT 0,
    descuento DECIMAL(10,2) DEFAULT 0,
    costo_envio DECIMAL(10,2) DEFAULT 0,
    estado ENUM('pendiente', 'procesando', 'enviado', 'entregado', 'cancelado') DEFAULT 'pendiente',
    metodo_pago VARCHAR(50),
    direccion_id INT,
    direccion_completa TEXT,
    notas TEXT,
    fecha_entrega DATE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_numero_pedido (numero_pedido),
    INDEX idx_user_id (user_id),
    INDEX idx_estado (estado),
    INDEX idx_fecha_entrega (fecha_entrega),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabla de Detalle de Pedidos
CREATE TABLE IF NOT EXISTS detalle_pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    producto_id INT NOT NULL,
    nombre_producto VARCHAR(255) NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE RESTRICT,
    INDEX idx_pedido (pedido_id),
    INDEX idx_producto (producto_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabla de Ventas (para reportes)
CREATE TABLE IF NOT EXISTS ventas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT UNIQUE,
    user_id VARCHAR(255),
    total DECIMAL(10,2) NOT NULL,
    metodo_pago VARCHAR(50),
    fecha_venta TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    INDEX idx_fecha_venta (fecha_venta),
    INDEX idx_user_id (user_id),
    INDEX idx_metodo_pago (metodo_pago)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tabla de Inventario (movimientos)
CREATE TABLE IF NOT EXISTS inventario (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    tipo_movimiento ENUM('entrada', 'salida', 'ajuste', 'merma') NOT NULL,
    cantidad INT NOT NULL,
    stock_anterior INT NOT NULL,
    stock_nuevo INT NOT NULL,
    motivo VARCHAR(255),
    referencia VARCHAR(100) COMMENT 'Pedido ID, Proveedor, etc',
    usuario_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE,
    INDEX idx_producto (producto_id),
    INDEX idx_tipo (tipo_movimiento),
    INDEX idx_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Tabla de Carritos
CREATE TABLE IF NOT EXISTS carritos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    producto_id INT NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_producto (user_id, producto_id),
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Tabla de Métodos de Pago (guardados)
CREATE TABLE IF NOT EXISTS metodos_pago (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    tipo ENUM('mercadopago', 'tarjeta', 'efectivo', 'transferencia') NOT NULL,
    nombre VARCHAR(100),
    token VARCHAR(500) COMMENT 'Token de MercadoPago u otro',
    ultimos_digitos VARCHAR(4),
    es_predeterminado BOOLEAN DEFAULT FALSE,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_predeterminado (es_predeterminado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Tabla de Transacciones de Pago
CREATE TABLE IF NOT EXISTS transacciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    tipo_pago VARCHAR(50) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    estado ENUM('pendiente', 'aprobado', 'rechazado', 'reembolsado') DEFAULT 'pendiente',
    referencia_externa VARCHAR(255) COMMENT 'ID de MercadoPago, etc',
    datos_pago JSON COMMENT 'Información adicional del pago',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    INDEX idx_pedido (pedido_id),
    INDEX idx_estado (estado),
    INDEX idx_referencia (referencia_externa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Tabla de Cupones/Descuentos
CREATE TABLE IF NOT EXISTS cupones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(50) UNIQUE NOT NULL,
    descripcion TEXT,
    tipo_descuento ENUM('porcentaje', 'fijo') NOT NULL,
    valor_descuento DECIMAL(10,2) NOT NULL,
    minimo_compra DECIMAL(10,2) DEFAULT 0,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    usos_maximos INT DEFAULT 1,
    usos_actuales INT DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_codigo (codigo),
    INDEX idx_activo (activo),
    INDEX idx_fechas (fecha_inicio, fecha_fin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- DATOS INICIALES
-- ============================================

-- Insertar categorías iniciales
INSERT INTO categorias (nombre, descripcion, icono) VALUES
('Abarrotes', 'Productos de despensa y alimentos básicos', 'shopping_basket'),
('Bebidas', 'Bebidas y líquidos', 'local_drink'),
('Lácteos', 'Productos lácteos y derivados', 'emoji_food_beverage'),
('Panadería', 'Pan y productos de panadería', 'bakery_dining'),
('Frutas y Verduras', 'Productos frescos', 'eco'),
('Carnes y Pescados', 'Productos cárnicos', 'set_meal'),
('Limpieza', 'Productos de limpieza del hogar', 'cleaning_services'),
('Higiene Personal', 'Productos de cuidado personal', 'soap'),
('Snacks', 'Botanas y aperitivos', 'fastfood'),
('Congelados', 'Productos congelados', 'ac_unit');

-- Crear usuario administrador inicial (opcional)
-- Nota: El UID debe ser el de Firebase
-- INSERT INTO usuarios (uid, email, nombre, rol) VALUES
-- ('firebase-admin-uid-aqui', 'admin@elpinon.com', 'Administrador', 'admin');

-- ============================================
-- VISTAS ÚTILES (OPCIONAL)
-- ============================================

-- Vista de productos con stock bajo
CREATE OR REPLACE VIEW productos_stock_bajo AS
SELECT 
    p.id,
    p.nombre,
    p.stock,
    p.stock_minimo,
    c.nombre as categoria
FROM productos p
LEFT JOIN categorias c ON p.categoria_id = c.id
WHERE p.stock <= p.stock_minimo AND p.activo = TRUE;

-- Vista de ventas del día
CREATE OR REPLACE VIEW ventas_hoy AS
SELECT 
    COUNT(*) as total_pedidos,
    SUM(total) as total_ventas,
    AVG(total) as ticket_promedio
FROM pedidos
WHERE DATE(created_at) = CURDATE()
AND estado NOT IN ('cancelado');

-- Vista de productos más vendidos
CREATE OR REPLACE VIEW productos_mas_vendidos AS
SELECT 
    p.id,
    p.nombre,
    SUM(dp.cantidad) as total_vendido,
    SUM(dp.subtotal) as total_ingresos
FROM productos p
INNER JOIN detalle_pedidos dp ON p.id = dp.producto_id
INNER JOIN pedidos ped ON dp.pedido_id = ped.id
WHERE ped.estado NOT IN ('cancelado')
GROUP BY p.id, p.nombre
ORDER BY total_vendido DESC
LIMIT 20;

-- ============================================
-- TRIGGERS AUTOMÁTICOS
-- ============================================

-- Trigger: Actualizar stock al crear pedido
DELIMITER $$
CREATE TRIGGER after_detalle_pedido_insert
AFTER INSERT ON detalle_pedidos
FOR EACH ROW
BEGIN
    DECLARE stock_actual INT;
    
    -- Obtener stock actual
    SELECT stock INTO stock_actual 
    FROM productos 
    WHERE id = NEW.producto_id;
    
    -- Reducir stock
    UPDATE productos 
    SET stock = stock - NEW.cantidad
    WHERE id = NEW.producto_id;
    
    -- Registrar movimiento de inventario
    INSERT INTO inventario (
        producto_id, 
        tipo_movimiento, 
        cantidad, 
        stock_anterior, 
        stock_nuevo,
        motivo,
        referencia
    ) VALUES (
        NEW.producto_id,
        'salida',
        NEW.cantidad,
        stock_actual,
        stock_actual - NEW.cantidad,
        'Venta',
        CONCAT('Pedido #', NEW.pedido_id)
    );
END$$
DELIMITER ;

-- Trigger: Generar número de pedido automático
DELIMITER $$
CREATE TRIGGER before_pedido_insert
BEFORE INSERT ON pedidos
FOR EACH ROW
BEGIN
    IF NEW.numero_pedido IS NULL OR NEW.numero_pedido = '' THEN
        SET NEW.numero_pedido = CONCAT(
            'PED-',
            DATE_FORMAT(NOW(), '%Y%m%d'),
            '-',
            LPAD((SELECT COALESCE(MAX(id), 0) + 1 FROM pedidos), 6, '0')
        );
    END IF;
END$$
DELIMITER ;

-- ============================================
-- ÍNDICES ADICIONALES PARA PERFORMANCE
-- ============================================

-- Índices compuestos para consultas frecuentes
CREATE INDEX idx_productos_categoria_activo ON productos(categoria_id, activo);
CREATE INDEX idx_pedidos_user_estado ON pedidos(user_id, estado);
CREATE INDEX idx_pedidos_fecha_estado ON pedidos(created_at, estado);

-- ============================================
-- FINALIZADO
-- ============================================
SELECT 'Base de datos creada exitosamente' AS mensaje;
```

---

## ✅ Verificación Post-Instalación

Después de ejecutar el script, verifica que se crearon:

### Tablas Principales:
- ✅ categorias (10 categorías predefinidas)
- ✅ usuarios
- ✅ productos
- ✅ direcciones
- ✅ pedidos
- ✅ detalle_pedidos
- ✅ ventas
- ✅ inventario
- ✅ carritos
- ✅ metodos_pago
- ✅ transacciones
- ✅ cupones

### Vistas:
- ✅ productos_stock_bajo
- ✅ ventas_hoy
- ✅ productos_mas_vendidos

### Triggers:
- ✅ after_detalle_pedido_insert (reduce stock automático)
- ✅ before_pedido_insert (genera número de pedido)

---

## 🔧 Próximos Pasos

### 1. Verificar Tablas Creadas
En phpMyAdmin, click en "Estructura" y verás todas las tablas.

### 2. Ver Datos Iniciales
```sql
SELECT * FROM categorias;
```
Deberías ver 10 categorías.

### 3. Crear Usuario Admin (Opcional)
Primero necesitas el UID de Firebase, luego:
```sql
INSERT INTO usuarios (uid, email, nombre, rol) VALUES
('tu-firebase-uid-aqui', 'tu@email.com', 'Tu Nombre', 'admin');
```

### 4. Probar Inserción de Producto
```sql
INSERT INTO productos (nombre, descripcion, precio, stock, categoria_id) VALUES
('Arroz 1kg', 'Arroz grado 1', 2500, 50, 1);

SELECT * FROM productos;
```

---

## ⚠️ IMPORTANTE

### Credenciales de tu Base de Datos:
```
DB_NAME: u807527370_elpinon
DB_USER: u807527370_[usuario]
DB_PASSWORD: [tu contraseña de Hostinger]
DB_HOST: 127.0.0.1 o localhost
DB_PORT: 3306
```

### Para conectar desde tu aplicación, necesitarás:
1. Un backend (Django/Node.js) desplegado
2. Configurar las credenciales en el backend
3. Crear API REST para el frontend

---

## 🎯 Recordatorio

Este script crea la estructura completa de la base de datos, pero:

- ⚠️ Aún necesitas un backend para conectar
- ⚠️ Hostinger compartido NO soporta Python/Django
- ⚠️ Necesitarías VPS o servicio externo para backend

**Alternativa recomendada:**
- Mantén Firebase para datos en tiempo real
- Usa MySQL solo para reportes/analytics
- O migra todo el backend a Railway/Heroku

¿Quieres ayuda con el siguiente paso?
