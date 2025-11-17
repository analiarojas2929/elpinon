/**
 * Componente temporal para inicializar datos en Firestore
 * Usar solo una vez para crear productos de demostración
 */

import React, { useState } from 'react';
import { Box, Button, Alert, Typography, CircularProgress, Paper } from '@mui/material';
import { CloudUpload as CloudUploadIcon, CheckCircle } from '@mui/icons-material';
import { collection, addDoc, Timestamp, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../config/firebase';

// Función inline para inicializar productos
const initTodoConMenestras = async () => {
  try {
    console.log('🔍 Buscando categoría "Menestras"...');
    
    const q = query(
      collection(db, 'categorias'),
      where('nombre_categoria', '==', 'Menestras')
    );
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      console.error('❌ No se encontró la categoría "Menestras"');
      throw new Error('Categoría "Menestras" no encontrada. Crea la categoría primero.');
    }
    
    const categoriaId = snapshot.docs[0].id;
    console.log(`✅ Categoría "Menestras" encontrada: ${categoriaId}`);
    
    const productos = [
      {
        nombre_producto: 'Lentejas Premium 500g',
        descripcion: 'Lentejas de primera calidad, ideales para guisos y sopas',
        id_categoria: categoriaId,
        precio: 1500,
        stock_disponible: 50,
        codigo_sku: 'LEN-500',
        url_imagen: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
      {
        nombre_producto: 'Porotos Negros 1kg',
        descripcion: 'Porotos negros seleccionados, ricos en proteínas',
        id_categoria: categoriaId,
        precio: 2200,
        stock_disponible: 40,
        codigo_sku: 'POR-NEG-1K',
        url_imagen: 'https://images.unsplash.com/photo-1584270354949-c26b0d5b4a0c?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
      {
        nombre_producto: 'Garbanzos 500g',
        descripcion: 'Garbanzos grandes y tiernos para sus mejores recetas',
        id_categoria: categoriaId,
        precio: 1800,
        stock_disponible: 35,
        codigo_sku: 'GAR-500',
        url_imagen: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
      {
        nombre_producto: 'Arroz Grado 2 - 1kg',
        descripcion: 'Arroz grado 2 de excelente calidad para el consumo diario',
        id_categoria: categoriaId,
        precio: 1200,
        stock_disponible: 100,
        codigo_sku: 'ARR-G2-1K',
        url_imagen: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
      {
        nombre_producto: 'Arvejas Partidas 500g',
        descripcion: 'Arvejas partidas ideales para sopas y purés',
        id_categoria: categoriaId,
        precio: 1400,
        stock_disponible: 45,
        codigo_sku: 'ARV-500',
        url_imagen: 'https://images.unsplash.com/photo-1590165482129-1b8b27698780?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
    ];
    
    for (const producto of productos) {
      await addDoc(collection(db, 'productos'), producto);
      console.log(`✅ Creado: ${producto.nombre_producto}`);
    }
    
    console.log(`🎉 ¡Listo! Se crearon ${productos.length} productos`);
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
};

const InitDataButton: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInit = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await initTodoConMenestras();
      setSuccess(true);
      setTimeout(() => {
        window.location.reload(); // Recargar para ver los productos
      }, 2000);
    } catch (err) {
      console.error('Error:', err);
      setError('Error al crear productos. Ver consola para detalles.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 3, maxWidth: 600, mx: 'auto', my: 4 }}>
      <Typography variant="h5" gutterBottom>
        🎯 Inicializar Datos de Demostración
      </Typography>
      
      <Typography variant="body2" color="textSecondary" paragraph>
        Este botón creará 5 productos de demostración en la categoría "Menestras".
        Solo debes usarlo <strong>una vez</strong>.
      </Typography>

      <Box display="flex" flexDirection="column" gap={2}>
        <Button
          variant="contained"
          color="primary"
          size="large"
          startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <CloudUploadIcon />}
          onClick={handleInit}
          disabled={loading || success}
          fullWidth
        >
          {loading ? 'Creando productos...' : success ? '✅ Productos Creados' : 'Crear Productos de Demo'}
        </Button>

        {success && (
          <Alert severity="success" icon={<CheckCircle />}>
            ¡Productos creados exitosamente! La página se recargará en 2 segundos...
          </Alert>
        )}

        {error && (
          <Alert severity="error">
            {error}
          </Alert>
        )}
      </Box>

      <Typography variant="caption" color="textSecondary" display="block" sx={{ mt: 2 }}>
        💡 Asegúrate de tener la categoría "Menestras" creada antes de usar este botón.
      </Typography>
    </Paper>
  );
};

export default InitDataButton;
