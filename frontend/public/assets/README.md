# Assets - El Piñón Minimarket

Esta carpeta contiene todos los recursos estáticos de la aplicación.

## Estructura

```
assets/
├── logos/           # Logos de la empresa
│   ├── logo-el-pinon-nuevo.png  # Logo principal circular con araucaria
│   ├── logo-el-pinon.jpg        # Logo anterior (backup)
│   └── favicon.ico              # Icono para navegador
├── images/          # Imágenes generales
│   ├── productos/   # Imágenes de productos
│   └── hero/        # Imágenes del hero/banner
└── icons/           # Iconos de la aplicación
    ├── favicon.ico
    └── app-icons/
```

## Logo Principal

El logo actual es **logo-el-pinon-nuevo.png** que incluye:
- Diseño circular con borde dorado
- Texto "HACIENDA LAS ARAUCARIAS QUILLOTA" en el borde superior
- Texto "MINIMARKET" en el borde inferior
- Personaje de araucaria (piñón) en el centro
- Fondo de paisaje chileno
- Texto "El Piñón" prominente

## Uso

Para usar estos recursos en los componentes React:

```jsx
// Logo principal
<img src="/assets/logos/logo-el-pinon-nuevo.png" alt="Logo El Piñón" />

// Imágenes de productos
<img src="/assets/images/productos/producto-1.jpg" alt="Producto" />

// Iconos
<img src="/assets/icons/cart-icon.svg" alt="Carrito" />
```

## Notas

- Todos los archivos en la carpeta `public/` son accesibles directamente desde la URL
- Las rutas comienzan con `/` (no `./` o `../`)
- Optimiza las imágenes antes de subirlas para mejor rendimiento
- El logo principal está configurado como favicon y en el manifest.json