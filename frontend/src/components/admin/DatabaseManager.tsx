import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Alert,
  LinearProgress,
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon
} from '@mui/material';
import {
  CloudUpload as CloudUploadIcon,
  Inventory as InventoryIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import { collection, addDoc, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';

// Datos de productos de demostración
const productosDemo = [
  {
    nombre: "Coca Cola 600ml",
    descripcion: "Refresco de cola original",
    precio: 15.50,
    stock: 100,
    categoria: "Bebidas",
    codigo: "CC001",
    imagen: "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400"
  },
  {
    nombre: "Pan Bimbo Integral",
    descripcion: "Pan de caja integral 680g",
    precio: 32.00,
    stock: 25,
    categoria: "Panadería",
    codigo: "PB001",
    imagen: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400"
  },
  {
    nombre: "Leche Lala Entera 1L",
    descripcion: "Leche entera pasteurizada",
    precio: 24.50,
    stock: 50,
    categoria: "Lácteos",
    codigo: "LL001",
    imagen: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400"
  },
  {
    nombre: "Arroz Verde Valle 1kg",
    descripcion: "Arroz blanco premium",
    precio: 28.00,
    stock: 75,
    categoria: "Granos",
    codigo: "VV001",
    imagen: "https://images.unsplash.com/photo-1516684669134-de6f7c473a2a?w=400"
  },
  {
    nombre: "Aceite Capullo 1L",
    descripcion: "Aceite vegetal comestible",
    precio: 45.00,
    stock: 30,
    categoria: "Aceites",
    codigo: "CA001",
    imagen: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400"
  },
  {
    nombre: "Huevos San Juan 12 piezas",
    descripcion: "Huevos frescos de gallina",
    precio: 35.00,
    stock: 60,
    categoria: "Proteínas",
    codigo: "SJ001",
    imagen: "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400"
  },
  {
    nombre: "Jabón Roma Neutro",
    descripcion: "Jabón de tocador neutro 125g",
    precio: 8.50,
    stock: 80,
    categoria: "Higiene",
    codigo: "JR001",
    imagen: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400"
  },
  {
    nombre: "Papel Higiénico Pétalo 4 rollos",
    descripcion: "Papel higiénico suave doble hoja",
    precio: 42.00,
    stock: 40,
    categoria: "Higiene",
    codigo: "PP001",
    imagen: "https://images.unsplash.com/photo-1584556326561-d516859095c2?w=400"
  }
];

const DatabaseManager: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [existingProducts, setExistingProducts] = useState<number>(0);

  const checkExistingProducts = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'productos'));
      setExistingProducts(querySnapshot.size);
      return querySnapshot.size;
    } catch (error) {
      console.error('Error checking existing products:', error);
      return 0;
    }
  };

  const initializeDatabase = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    setProgress(0);

    try {
      // Verificar productos existentes
      setStatus('Verificando base de datos...');
      const existing = await checkExistingProducts();
      
      if (existing > 0) {
        setError(`Ya existen ${existing} productos en la base de datos. Usa "Agregar más productos" para añadir nuevos.`);
        setLoading(false);
        return;
      }

      // Agregar productos
      setStatus('Creando productos de demostración...');
      const total = productosDemo.length;
      
      for (let i = 0; i < productosDemo.length; i++) {
        const producto = productosDemo[i];
        setStatus(`Agregando: ${producto.nombre}...`);
        
        await addDoc(collection(db, 'productos'), {
          ...producto,
          fechaCreacion: new Date(),
          fechaActualizacion: new Date(),
          activo: true
        });
        
        setProgress(((i + 1) / total) * 100);
      }

      setSuccess(`¡Base de datos inicializada correctamente! Se agregaron ${productosDemo.length} productos.`);
      await checkExistingProducts();
      
    } catch (error: any) {
      console.error('Error initializing database:', error);
      setError(`Error: ${error.message || 'No se pudo inicializar la base de datos'}`);
    } finally {
      setLoading(false);
      setStatus('');
      setProgress(0);
    }
  };

  const addMoreProducts = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    setProgress(0);

    try {
      setStatus('Agregando productos adicionales...');
      const total = productosDemo.length;
      let added = 0;
      
      for (let i = 0; i < productosDemo.length; i++) {
        const producto = productosDemo[i];
        setStatus(`Agregando: ${producto.nombre}...`);
        
        // Agregar con código único para evitar duplicados
        await addDoc(collection(db, 'productos'), {
          ...producto,
          codigo: `${producto.codigo}_${Date.now()}_${i}`,
          fechaCreacion: new Date(),
          fechaActualizacion: new Date(),
          activo: true
        });
        
        added++;
        setProgress(((i + 1) / total) * 100);
      }

      setSuccess(`¡Se agregaron ${added} productos adicionales!`);
      await checkExistingProducts();
      
    } catch (error: any) {
      console.error('Error adding products:', error);
      setError(`Error: ${error.message || 'No se pudieron agregar los productos'}`);
    } finally {
      setLoading(false);
      setStatus('');
      setProgress(0);
    }
  };

  React.useEffect(() => {
    checkExistingProducts();
  }, []);

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 2,
          color: 'primary.main'
        }}>
          <InventoryIcon fontSize="large" />
          Administrador de Base de Datos
        </Typography>
        
        <Typography variant="body1" color="text.secondary" paragraph>
          Herramienta para inicializar y gestionar los productos en Firebase Firestore.
        </Typography>

        <Divider sx={{ my: 3 }} />

        {/* Estado actual */}
        <Card sx={{ mb: 3, bgcolor: 'info.light', color: 'info.contrastText' }}>
          <CardContent>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <InfoIcon />
              Estado Actual
            </Typography>
            <Typography>
              Productos en base de datos: <strong>{existingProducts}</strong>
            </Typography>
          </CardContent>
        </Card>

        {/* Alertas */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} icon={<ErrorIcon />}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} icon={<CheckCircleIcon />}>
            {success}
          </Alert>
        )}

        {/* Progreso */}
        {loading && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {status}
            </Typography>
            <LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: 4 }} />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              {Math.round(progress)}%
            </Typography>
          </Box>
        )}

        {/* Botones de acción */}
        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<CloudUploadIcon />}
            onClick={initializeDatabase}
            disabled={loading}
            size="large"
          >
            Inicializar Base de Datos
          </Button>

          <Button
            variant="outlined"
            color="secondary"
            startIcon={<InventoryIcon />}
            onClick={addMoreProducts}
            disabled={loading}
            size="large"
          >
            Agregar Más Productos
          </Button>
        </Box>

        {/* Lista de productos que se van a agregar */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Productos de Demostración ({productosDemo.length})
            </Typography>
            <List dense>
              {productosDemo.slice(0, 4).map((producto, index) => (
                <ListItem key={index}>
                  <ListItemIcon>
                    <InventoryIcon color="primary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={producto.nombre}
                    secondary={`${producto.categoria} - $${producto.precio} - Stock: ${producto.stock}`}
                  />
                </ListItem>
              ))}
              {productosDemo.length > 4 && (
                <ListItem>
                  <ListItemText
                    primary={`... y ${productosDemo.length - 4} productos más`}
                    sx={{ fontStyle: 'italic', color: 'text.secondary' }}
                  />
                </ListItem>
              )}
            </List>
          </CardContent>
        </Card>

        {/* Instrucciones */}
        <Alert severity="info" sx={{ mt: 3 }}>
          <Typography variant="body2">
            <strong>Instrucciones:</strong>
            <br />
            1. Si es la primera vez, usa "Inicializar Base de Datos"
            <br />
            2. Si ya tienes productos, usa "Agregar Más Productos"
            <br />
            3. Verifica que Firebase Firestore esté habilitado con facturación
          </Typography>
        </Alert>
      </Paper>
    </Box>
  );
};

export default DatabaseManager;