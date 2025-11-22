import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Chip,
  Alert,
  Snackbar,
  Grid,
  CircularProgress,
  MenuItem,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import StarIcon from '@mui/icons-material/Star';
import SecurityIcon from '@mui/icons-material/Security';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import PaymentIcon from '@mui/icons-material/Payment';
import { db } from '../../config/firebase';
import { collection, query, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, where, orderBy } from 'firebase/firestore';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import PaymentMethodForm from './PaymentMethodForm';
import {
  getPaymentMethods,
  deletePaymentMethod,
  updatePaymentMethod,
  linkWalletAccount,
  getPaymentMethodLabel,
  PaymentMethod as PaymentMethodType,
} from '../../services/payment-methods-service';
import { 
  checkGooglePayAvailability,
  createPaymentsClient,
  getPaymentDataRequest,
} from '../../services/googlepay-service';
import { 
  createMercadoPagoPreference,
  createMercadoPagoTransaction 
} from '../../services/mercadopago-service';

const PaymentCard = styled(Card)({
  borderRadius: '15px',
  boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s ease',
  cursor: 'pointer',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
  },
});

const AddPaymentCard = styled(Card)({
  borderRadius: '15px',
  border: '2px dashed #2e5a33',
  backgroundColor: 'rgba(46, 90, 51, 0.02)',
  cursor: 'pointer',
  transition: 'all 0.3s ease',
  '&:hover': {
    backgroundColor: 'rgba(46, 90, 51, 0.05)',
    borderColor: '#1a3d1e',
  },
});

const PaymentOptionButton = styled(Box)<{ bgcolor: string }>(({ bgcolor }) => ({
  padding: '16px 24px',
  borderRadius: '8px',
  backgroundColor: bgcolor,
  cursor: 'pointer',
  transition: 'all 0.3s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '12px',
  color: 'white',
  fontWeight: 'bold',
  fontSize: '16px',
  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
  },
}));

interface PaymentMethod {
  id: string;
  tipo: 'tarjeta_credito' | 'tarjeta_debito' | 'google_pay' | 'mercado_pago';
  banco?: string;
  ultimos_digitos?: string; // Solo últimos 4 dígitos (para tarjetas)
  nombre_titular?: string;
  mes_expiracion?: string;
  anio_expiracion?: string;
  es_principal?: boolean;
  predeterminado?: boolean; // Compatibilidad con nuevo formato
  activo?: boolean;
  nombre?: string;
  detalles?: string;
  apodo?: string; // "Mi tarjeta principal", "Tarjeta de trabajo", etc.
  // Campos específicos para wallets digitales
  email_wallet?: string; // Email de Google Pay o Mercado Pago
  verificado?: boolean;
  // Datos completos de tarjeta del nuevo servicio
  cardData?: PaymentMethodType;
}

const emptyPaymentMethod: Omit<PaymentMethod, 'id'> = {
  tipo: 'tarjeta_credito',
  banco: '',
  ultimos_digitos: '',
  nombre_titular: '',
  mes_expiracion: '',
  anio_expiracion: '',
  es_principal: false,
  apodo: '',
  email_wallet: '',
  verificado: false,
};

// Funciones auxiliares (movidas fuera del componente)
const getPaymentIcon = (tipo: PaymentMethod['tipo']) => {
  switch (tipo) {
    case 'google_pay':
      return <PaymentIcon sx={{ fontSize: 40 }} />;
    case 'mercado_pago':
      return <AccountBalanceWalletIcon sx={{ fontSize: 40 }} />;
    default:
      return <CreditCardIcon sx={{ fontSize: 40 }} />;
  }
};

const getPaymentColor = (tipo: PaymentMethod['tipo']) => {
  switch (tipo) {
    case 'google_pay':
      return '#4285f4';
    case 'mercado_pago':
      return '#00a8ff';
    default:
      return '#2e5a33';
  }
};

const getPaymentLabel = (tipo: PaymentMethod['tipo']) => {
  switch (tipo) {
    case 'google_pay':
      return 'Google Pay';
    case 'mercado_pago':
      return 'Mercado Pago';
    case 'tarjeta_credito':
      return 'Tarjeta de Crédito';
    case 'tarjeta_debito':
      return 'Tarjeta de Débito';
    default:
      return tipo;
  }
};

const CustomerPayments: React.FC = () => {
  const { user } = useFirebaseAuth();
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [bancos, setBancos] = useState<string[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [optionsDialogOpen, setOptionsDialogOpen] = useState(false);
  const [cardFormOpen, setCardFormOpen] = useState(false);  // Nuevo estado para formulario de tarjeta
  const [loading, setLoading] = useState(true);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [formData, setFormData] = useState(emptyPaymentMethod);
  const [cardNumber, setCardNumber] = useState(''); // Número completo temporal para validación
  const [cvv, setCvv] = useState(''); // CVV temporal (nunca se guarda)
  const [showMPHelp, setShowMPHelp] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  // Cargar bancos desde Firestore
  useEffect(() => {
    const loadBancos = async () => {
      try {
        const bancosRef = collection(db, 'bancos');
        const q = query(bancosRef, where('activo', '==', true));
        const snapshot = await getDocs(q);
        
        // Ordenar en memoria por el campo 'orden'
        const bancosData = snapshot.docs.map(doc => ({
          nombre: doc.data().nombre as string,
          orden: doc.data().orden || 999
        }));
        
        bancosData.sort((a, b) => a.orden - b.orden);
        const bancosList = bancosData.map(b => b.nombre);
        
        setBancos(bancosList);
      } catch (error) {
        console.error('Error al cargar bancos:', error);
        // Fallback a lista por defecto en caso de error
        setBancos([
          'Banco de Chile',
          'Banco Estado',
          'Banco Santander',
          'Banco BCI',
          'Banco Scotiabank',
          'Banco Itaú',
          'Banco Security',
          'Banco Falabella',
          'Banco Ripley',
          'Coopeuch',
          'Otro'
        ]);
      }
    };

    loadBancos();
  }, []);

  useEffect(() => {
    const fetchPaymentMethods = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        console.log('📥 [MÉTODOS PAGO] Cargando desde Firebase...', user.uid);
        
        // Cargar métodos de pago tradicionales (transferencia, efectivo, etc.)
        const methodsRef = collection(db, 'usuarios', user.uid, 'metodos_pago');
        const querySnapshot = await getDocs(methodsRef);
        
        const fetchedMethods: PaymentMethod[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          // Solo agregar métodos que NO sean tarjetas (las tarjetas se manejan aparte)
          if (data.tipo !== 'tarjeta_credito' && data.tipo !== 'tarjeta_debito') {
            fetchedMethods.push({
              id: doc.id,
              ...data
            } as PaymentMethod);
          }
        });

        // Cargar tarjetas guardadas usando el nuevo servicio
        const savedCards = await getPaymentMethods(user.uid);
        console.log('💳 [TARJETAS] Cargadas:', savedCards.length);
        
        // Convertir tarjetas al formato local PaymentMethod para compatibilidad
        const cardMethods: PaymentMethod[] = savedCards.map(card => ({
          id: card.id || '',
          tipo: card.tipo as 'tarjeta_credito' | 'tarjeta_debito',
          nombre: card.titular || card.apodo,
          detalles: `${card.banco?.toUpperCase() || 'Tarjeta'} •••• ${card.ultimos_digitos}`,
          predeterminado: card.es_principal || false,
          activo: true,
          // Datos específicos de tarjeta
          cardData: card
        }));

        const allMethods = [...fetchedMethods, ...cardMethods];
        console.log('✅ [MÉTODOS PAGO] Total cargados:', allMethods.length);
        setPaymentMethods(allMethods);
        
        // Verificar si debe mostrar mensaje de ayuda de MercadoPago
        const mpHelpStr = localStorage.getItem('mp_help_message');
        if (mpHelpStr) {
          const mpHelp = JSON.parse(mpHelpStr);
          // Mostrar solo si es reciente (últimos 5 minutos)
          const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
          if (mpHelp.timestamp > fiveMinutesAgo) {
            setShowMPHelp(true);
            localStorage.removeItem('mp_help_message');
          }
        }
      } catch (error) {
        console.error('❌ [MÉTODOS PAGO] Error al cargar:', error);
        setSnackbar({
          open: true,
          message: 'Error al cargar métodos de pago',
          severity: 'error'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentMethods();
  }, [user]);

  // Detectar retorno de Mercado Pago después de vinculación
  useEffect(() => {
    const checkMercadoPagoReturn = async () => {
      if (!user) return;
      
      const urlParams = new URLSearchParams(window.location.search);
      const mpStatus = urlParams.get('mp_status');
      const paymentId = urlParams.get('payment_id');
      const preferenceId = urlParams.get('preference_id') || urlParams.get('preference-id'); // Mercado Pago usa 'preference-id' con guión
      const externalReference = urlParams.get('external_reference');
      const collectionId = urlParams.get('collection_id');
      const collectionStatus = urlParams.get('collection_status');
      const status = urlParams.get('status');
      
      console.log('🔍 [MERCADO PAGO] Verificando retorno...', { 
        mpStatus, 
        paymentId, 
        preferenceId, 
        externalReference,
        collectionId,
        collectionStatus,
        status,
        fullUrl: window.location.href 
      });
      
      // Verificar si hay datos de verificación pendientes
      const mpDataStr = localStorage.getItem('mp_verification_pending');
      
      if (!mpDataStr) {
        console.log('ℹ️ [MERCADO PAGO] No hay verificación pendiente');
        return;
      }
      
      console.log('📦 [MERCADO PAGO] Datos en localStorage:', mpDataStr);
      const mpData = JSON.parse(mpDataStr);
      
      // Verificar que coincida con el usuario actual
      if (mpData.userId !== user.uid) {
        console.log('⚠️ [MERCADO PAGO] Usuario no coincide');
        return;
      }
      
      console.log('✅ [MERCADO PAGO] Usuario verificado');
      
      // Detectar retorno desde la URL de MercadoPago (pueden venir diferentes parámetros)
      const hasReturnParams = mpStatus || collectionStatus || preferenceId || status || paymentId;
      
      if (hasReturnParams) {
        console.log('✅ [MERCADO PAGO] Parámetros de retorno detectados, procesando...');
        
        // Determinar el estado del pago
        const paymentStatus = mpStatus || collectionStatus || status;
        const isSuccess = paymentStatus === 'approved' || paymentStatus === 'pending' || collectionStatus === 'approved';
        
        console.log('📊 [MERCADO PAGO] Estado del pago:', { paymentStatus, isSuccess });
        
        if (isSuccess) {
            // Crear el método de pago automáticamente
            try {
              console.log('💾 [MERCADO PAGO] Guardando método de pago...');
              
              // Verificar si ya existe un método de Mercado Pago
              const existingMethods = paymentMethods.filter(m => m.tipo === 'mercado_pago');
              if (existingMethods.length > 0) {
                console.log('⚠️ [MERCADO PAGO] Ya existe un método de Mercado Pago, omitiendo creación');
                setSnackbar({
                  open: true,
                  message: 'ℹ️ Ya tienes una cuenta de Mercado Pago vinculada',
                  severity: 'info'
                });
                localStorage.removeItem('mp_verification_pending');
                const cleanUrl = `${window.location.origin}${window.location.pathname}?tab=payments`;
                window.history.replaceState({}, document.title, cleanUrl);
                return;
              }
              
              // Usar la función linkWalletAccount del servicio
              const newMethod = await linkWalletAccount(
                user.uid,
                'mercado_pago',
                mpData.email || user.email || '',
                'Mercado Pago'
              );
              
              console.log('✅ [MERCADO PAGO] Método guardado exitosamente:', newMethod);
              
              // Agregar a la lista local
              setPaymentMethods(prev => [...prev, {
                id: newMethod.id,
                tipo: 'mercado_pago',
                nombre: newMethod.apodo || 'Mercado Pago',
                detalles: newMethod.email_wallet,
                predeterminado: newMethod.es_principal,
                activo: true,
                cardData: newMethod
              }]);
              
              setSnackbar({
                open: true,
                message: '✅ Cuenta de Mercado Pago vinculada exitosamente',
                severity: 'success'
              });
              
              // Limpiar localStorage
              localStorage.removeItem('mp_verification_pending');
              console.log('🗑️ [MERCADO PAGO] localStorage limpiado');
              
              // Limpiar URL (mantener solo tab=payments)
              const cleanUrl = `${window.location.origin}${window.location.pathname}?tab=payments`;
              window.history.replaceState({}, document.title, cleanUrl);
              console.log('🧹 [MERCADO PAGO] URL limpiada');
              
            } catch (error) {
              console.error('❌ [MERCADO PAGO] Error al guardar método:', error);
              setSnackbar({
                open: true,
                message: '❌ Error al guardar el método de pago',
                severity: 'error'
              });
            }
          } else {
            console.log('⚠️ [MERCADO PAGO] Verificación rechazada o cancelada');
            
            // Determinar mensaje específico según el estado
            let errorMessage = '❌ Verificación de Mercado Pago ';
            if (paymentStatus === 'rejected') {
              errorMessage += 'rechazada. Intenta con otra forma de pago o verifica tu cuenta de Mercado Pago.';
            } else if (paymentStatus === 'cancelled') {
              errorMessage += 'cancelada. Puedes intentar nuevamente cuando quieras.';
            } else {
              errorMessage += 'no completada. Puedes intentar nuevamente.';
            }
            
            setSnackbar({
              open: true,
              message: errorMessage,
              severity: 'warning'
            });
            localStorage.removeItem('mp_verification_pending');
            const cleanUrl = `${window.location.origin}${window.location.pathname}?tab=payments`;
            window.history.replaceState({}, document.title, cleanUrl);
          }
      } else {
        console.log('ℹ️ [MERCADO PAGO] No hay parámetros de retorno en la URL');
      }
    };
    
    checkMercadoPagoReturn();
  }, [user, paymentMethods.length]);

  const handleAddNew = () => {
    setOptionsDialogOpen(true);
  };

  const handleSelectPaymentType = (tipo: PaymentMethod['tipo']) => {
    setEditingMethod(null);
    setFormData({ ...emptyPaymentMethod, tipo });
    setCardNumber('');
    setCvv('');
    setOptionsDialogOpen(false);
    
    // Si es Google Pay, verificar disponibilidad y vincular
    if (tipo === 'google_pay') {
      handleGooglePaySetup();
    } 
    // Si es Mercado Pago, configurar y abrir formulario
    else if (tipo === 'mercado_pago') {
      handleMercadoPagoSetup();
    }
    // Para tarjetas de crédito/débito, usar el nuevo formulario
    else if (tipo === 'tarjeta_credito' || tipo === 'tarjeta_debito') {
      setCardFormOpen(true);
    }
    // Para otros métodos, usar el formulario tradicional
    else {
      setDialogOpen(true);
    }
  };

  const handleGooglePaySetup = async () => {
    try {
      console.log('🔍 Verificando disponibilidad de Google Pay...');
      
      const isAvailable = await checkGooglePayAvailability();
      
      if (!isAvailable) {
        setSnackbar({
          open: true,
          message: '❌ Google Pay no está disponible en este dispositivo',
          severity: 'error'
        });
        return;
      }

      console.log('✅ Google Pay disponible');
      
      // Crear cliente de Google Pay
      const paymentsClient = createPaymentsClient();
      
      // Solicitar tokenización (solo para vincular, monto mínimo)
      const paymentDataRequest = getPaymentDataRequest(1); // $1 para verificación
      
      console.log('📱 Mostrando diálogo de Google Pay para vincular cuenta...');
      
      const paymentData = await paymentsClient.loadPaymentData(paymentDataRequest);
      
      console.log('✅ Cuenta de Google Pay vinculada:', paymentData);
      
      // Extraer información del pago
      const paymentToken = paymentData.paymentMethodData.tokenizationData.token;
      const cardInfo = paymentData.paymentMethodData.info;
      
      // Auto-completar formulario con datos de Google Pay
      setFormData({
        ...emptyPaymentMethod,
        tipo: 'google_pay',
        email_wallet: user?.email || '',
        ultimos_digitos: cardInfo.cardDetails || '****', // Últimos 4 dígitos
        apodo: `Google Pay - ${cardInfo.cardNetwork || 'Tarjeta'}`,
        verificado: true,
      });
      
      setDialogOpen(true);
      
      setSnackbar({
        open: true,
        message: '✅ Cuenta de Google Pay vinculada exitosamente',
        severity: 'success'
      });
      
    } catch (error: any) {
      console.error('❌ Error al vincular Google Pay:', error);
      
      // Si el usuario cancela, no mostrar error
      if (error.statusCode === 'CANCELED') {
        console.log('Usuario canceló la vinculación de Google Pay');
        return;
      }
      
      setSnackbar({
        open: true,
        message: `❌ Error al vincular Google Pay: ${error.message || 'Error desconocido'}`,
        severity: 'error'
      });
    }
  };

  const handleMercadoPagoSetup = async () => {
    if (!user) {
      setSnackbar({
        open: true,
        message: '❌ Debes iniciar sesión para vincular Mercado Pago',
        severity: 'error'
      });
      return;
    }

    try {
      console.log('🔍 [MERCADO PAGO] Iniciando vinculación...');
      console.log('👤 [MERCADO PAGO] Usuario:', user.uid, user.email);
      
      setLoading(true);
      
      // Crear transacción de verificación (monto mínimo 1 peso)
      console.log('📝 [MERCADO PAGO] Creando transacción de verificación...');
      const transaccionId = await createMercadoPagoTransaction({
        orden_id: `verificacion_mp_${Date.now()}`,
        monto: 1, // Monto mínimo de 1 peso (MercadoPago no acepta 0)
        productos: [
          {
            nombre: 'Verificación de cuenta Mercado Pago',
            cantidad: 1,
            precio: 1,
            total: 1,
            imagen_url: ''
          }
        ],
        usuario_id: user.uid,
        usuario_email: user.email || ''
      });
      
      console.log('✅ [MERCADO PAGO] Transacción creada:', transaccionId);
      
      // Definir URLs de retorno
      const accountUrl = `${window.location.origin}/mi-cuenta`;
      const returnUrls = {
        success: `${accountUrl}?tab=payments&mp_status=approved`,
        failure: `${accountUrl}?tab=payments&mp_status=rejected`,
        pending: `${accountUrl}?tab=payments&mp_status=pending`,
      };
      
      console.log('🔗 [MERCADO PAGO] URLs de retorno:', returnUrls);
      
      // Crear preferencia de pago
      console.log('🔧 [MERCADO PAGO] Creando preferencia de pago...');
      const { initPoint, preferenceId } = await createMercadoPagoPreference(
        transaccionId,
        [
          {
            title: 'Verificación de cuenta Mercado Pago',
            quantity: 1,
            unit_price: 1, // Monto mínimo de 1 peso
          }
        ],
        {
          email: user.email || '',
          name: user.displayName || undefined,
        },
        returnUrls
      );
      
      console.log('✅ [MERCADO PAGO] Preferencia creada:', preferenceId);
      console.log('🔗 [MERCADO PAGO] URL de pago:', initPoint);
      
      // Guardar estado en localStorage para recuperar después del redirect
      const mpData = {
        transaccionId,
        preferenceId,
        userId: user.uid,
        email: user.email,
        timestamp: Date.now()
      };
      localStorage.setItem('mp_verification_pending', JSON.stringify(mpData));
      console.log('💾 [MERCADO PAGO] Estado guardado en localStorage:', mpData);
      
      // Mostrar alerta antes de redirigir
      setSnackbar({
        open: true,
        message: '🔄 Redirigiendo a Mercado Pago...',
        severity: 'info'
      });
      
      // Pequeño delay para que el usuario vea el mensaje
      setTimeout(() => {
        console.log('🚀 [MERCADO PAGO] Redirigiendo a:', initPoint);
        console.log('ℹ️ [MERCADO PAGO] Después de pagar, haz clic en "Volver al sitio" en la página de MercadoPago');
        console.log('⚠️ [MERCADO PAGO] Si tienes bloqueador de anuncios, desactívalo temporalmente');
        
        // Guardar mensaje de ayuda para mostrar cuando vuelva
        localStorage.setItem('mp_help_message', JSON.stringify({
          show: true,
          timestamp: Date.now()
        }));
        
        window.location.href = initPoint;
      }, 1000);
      
    } catch (error: any) {
      console.error('❌ [MERCADO PAGO] Error al vincular:', error);
      console.error('❌ [MERCADO PAGO] Stack trace:', error.stack);
      setLoading(false);
      setSnackbar({
        open: true,
        message: `❌ Error al vincular Mercado Pago automáticamente. Puedes agregarlo manualmente ingresando tu email.`,
        severity: 'warning'
      });
      
      // Abrir el diálogo manual como fallback
      console.log('ℹ️ [MERCADO PAGO] Abriendo formulario manual como fallback');
      setFormData({
        ...emptyPaymentMethod,
        tipo: 'mercado_pago',
        email_wallet: user?.email || '',
        apodo: 'Mercado Pago',
        verificado: false, // Marcado como no verificado hasta que se use
      });
      setDialogOpen(true);
    }
  };

  const handleEdit = (method: PaymentMethod) => {
    setEditingMethod(method);
    setFormData(method);
    setCardNumber('**** **** **** ' + method.ultimos_digitos);
    setCvv('');
    setDialogOpen(true);
  };

  const handleDelete = async (methodId: string) => {
    if (!user) return;
    
    if (window.confirm('¿Estás seguro de que quieres eliminar este método de pago?')) {
      try {
        console.log('🗑️ [MÉTODOS PAGO] Eliminando:', methodId);
        await deleteDoc(doc(db, 'usuarios', user.uid, 'metodos_pago', methodId));
        setPaymentMethods(prev => prev.filter(method => method.id !== methodId));
        console.log('✅ [MÉTODOS PAGO] Eliminado exitosamente');
        setSnackbar({
          open: true,
          message: '✅ Método de pago eliminado exitosamente',
          severity: 'success'
        });
      } catch (error) {
        console.error('❌ [MÉTODOS PAGO] Error al eliminar:', error);
        setSnackbar({
          open: true,
          message: '❌ Error al eliminar el método de pago',
          severity: 'error'
        });
      }
    }
  };

  const handleSetDefault = async (methodId: string) => {
    if (!user) return;

    try {
      console.log('⭐ [MÉTODOS PAGO] Estableciendo predeterminado:', methodId);
      
      const updatePromises = paymentMethods.map(async (method) => {
        const methodRef = doc(db, 'usuarios', user.uid, 'metodos_pago', method.id);
        await updateDoc(methodRef, {
          es_principal: method.id === methodId
        });
      });

      await Promise.all(updatePromises);

      setPaymentMethods(prev => prev.map(method => ({
        ...method,
        es_principal: method.id === methodId
      })));
      
      console.log('✅ [MÉTODOS PAGO] Predeterminado actualizado');
      setSnackbar({
        open: true,
        message: '✅ Método de pago predeterminado actualizado',
        severity: 'success'
      });
    } catch (error) {
      console.error('❌ [MÉTODOS PAGO] Error al actualizar predeterminado:', error);
      setSnackbar({
        open: true,
        message: '❌ Error al actualizar el método predeterminado',
        severity: 'error'
      });
    }
  };

  const validateCardNumber = (number: string): boolean => {
    // Eliminar espacios y guiones
    const cleanNumber = number.replace(/[\s-]/g, '');
    
    // Verificar que solo contenga números
    if (!/^\d+$/.test(cleanNumber)) return false;
    
    // Verificar longitud (13-19 dígitos para tarjetas válidas)
    if (cleanNumber.length < 13 || cleanNumber.length > 19) return false;
    
    // Algoritmo de Luhn
    let sum = 0;
    let isEven = false;
    
    for (let i = cleanNumber.length - 1; i >= 0; i--) {
      let digit = parseInt(cleanNumber[i]);
      
      if (isEven) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      
      sum += digit;
      isEven = !isEven;
    }
    
    return sum % 10 === 0;
  };

  // Callback cuando se agrega una tarjeta exitosamente desde PaymentMethodForm
  const handleCardAdded = async (newCard: PaymentMethodType) => {
    if (!user) return;
    
    try {
      // Convertir al formato local PaymentMethod y agregar a la lista
      const cardMethod: PaymentMethod = {
        id: newCard.id || '',
        tipo: (newCard.tipo === 'tarjeta_credito' ? 'tarjeta_credito' : 'tarjeta_debito') as 'tarjeta_credito' | 'tarjeta_debito',
        nombre: newCard.titular || newCard.apodo,
        detalles: `${newCard.banco?.toUpperCase() || 'Tarjeta'} •••• ${newCard.ultimos_digitos}`,
        predeterminado: newCard.es_principal || false,
        activo: true,
        // Datos específicos de tarjeta
        cardData: newCard
      };

      setPaymentMethods(prev => [...prev, cardMethod]);
      setCardFormOpen(false);
      
      setSnackbar({
        open: true,
        message: '✅ Tarjeta agregada exitosamente',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error al agregar tarjeta:', error);
      setSnackbar({
        open: true,
        message: '❌ Error al agregar tarjeta',
        severity: 'error'
      });
    }
  };

  // Eliminar una tarjeta
  const handleDeleteCard = async (cardId: string) => {
    if (!user) return;
    
    if (!window.confirm('¿Estás seguro de eliminar esta tarjeta?')) {
      return;
    }

    try {
      await deletePaymentMethod(user.uid, cardId);
      setPaymentMethods(prev => prev.filter(m => m.id !== cardId));
      
      setSnackbar({
        open: true,
        message: '✅ Tarjeta eliminada',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error al eliminar tarjeta:', error);
      setSnackbar({
        open: true,
        message: '❌ Error al eliminar tarjeta',
        severity: 'error'
      });
    }
  };

  // Establecer tarjeta como predeterminada
  const handleSetDefaultCard = async (cardId: string) => {
    if (!user) return;

    try {
      // Primero, quitar el predeterminado de todas las tarjetas
      const cardUpdates = paymentMethods
        .filter(m => m.cardData)
        .map(async (method) => {
          if (method.id === cardId && method.cardData) {
            // Actualizar la tarjeta seleccionada
            await updatePaymentMethod(user.uid, cardId, { es_principal: true });
          } else if (method.cardData && method.cardData.es_principal) {
            // Quitar predeterminado de otras tarjetas
            await updatePaymentMethod(user.uid, method.id, { es_principal: false });
          }
        });

      await Promise.all(cardUpdates);

      // Actualizar el estado local
      setPaymentMethods(prev => prev.map(m => ({
        ...m,
        predeterminado: m.id === cardId,
        cardData: m.cardData ? {
          ...m.cardData,
          es_principal: m.id === cardId
        } : undefined
      })));

      setSnackbar({
        open: true,
        message: '✅ Tarjeta predeterminada actualizada',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error al establecer tarjeta predeterminada:', error);
      setSnackbar({
        open: true,
        message: '❌ Error al actualizar tarjeta',
        severity: 'error'
      });
    }
  };

  const handleSave = async () => {
    if (!user) return;

    // Validaciones según tipo
    const isWallet = formData.tipo === 'google_pay' || formData.tipo === 'mercado_pago';
    
    if (isWallet) {
      // Validación para wallets digitales
      if (!formData.email_wallet) {
        setSnackbar({
          open: true,
          message: '⚠️ Por favor ingresa el email de tu cuenta',
          severity: 'error'
        });
        return;
      }

      // Validar formato de email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email_wallet)) {
        setSnackbar({
          open: true,
          message: '⚠️ Email inválido',
          severity: 'error'
        });
        return;
      }
    } else {
      // Validación para tarjetas
      if (!formData.nombre_titular || !formData.banco || !formData.mes_expiracion || !formData.anio_expiracion) {
        setSnackbar({
          open: true,
          message: '⚠️ Por favor completa todos los campos obligatorios',
          severity: 'error'
        });
        return;
      }

      // Validar número de tarjeta solo para nuevas tarjetas
      if (!editingMethod) {
        const cleanCardNumber = cardNumber.replace(/[\s-]/g, '');
        
        if (!validateCardNumber(cleanCardNumber)) {
          setSnackbar({
            open: true,
            message: '⚠️ Número de tarjeta inválido',
            severity: 'error'
          });
          return;
        }

        if (!cvv || cvv.length < 3 || cvv.length > 4) {
          setSnackbar({
            open: true,
            message: '⚠️ CVV inválido (3 o 4 dígitos)',
            severity: 'error'
          });
          return;
        }

        // Guardar solo últimos 4 dígitos
        formData.ultimos_digitos = cleanCardNumber.slice(-4);
      }

      // Validar fecha de expiración
      const currentYear = new Date().getFullYear() % 100;
      const currentMonth = new Date().getMonth() + 1;
      const expYear = parseInt(formData.anio_expiracion!);
      const expMonth = parseInt(formData.mes_expiracion!);

      if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
        setSnackbar({
          open: true,
          message: '⚠️ La tarjeta está vencida',
          severity: 'error'
        });
        return;
      }
    }

    try {
      console.log('💾 [MÉTODOS PAGO] Guardando...', formData);
      const methodsRef = collection(db, 'usuarios', user.uid, 'metodos_pago');

      if (editingMethod) {
        // Editar método existente
        console.log('📝 [MÉTODOS PAGO] Actualizando:', editingMethod.id);
        const methodRef = doc(db, 'usuarios', user.uid, 'metodos_pago', editingMethod.id);
        await updateDoc(methodRef, {
          ...formData,
          fecha_actualizacion: serverTimestamp(),
        });

        setPaymentMethods(prev => prev.map(method => 
          method.id === editingMethod.id ? { ...formData, id: editingMethod.id } : method
        ));
        
        console.log('✅ [MÉTODOS PAGO] Actualizado exitosamente');
        setSnackbar({
          open: true,
          message: '✅ Método de pago actualizado exitosamente',
          severity: 'success'
        });
      } else {
        // Agregar nuevo método
        console.log('➕ [MÉTODOS PAGO] Agregando nuevo método');
        const newMethod = {
          ...formData,
          es_principal: paymentMethods.length === 0,
          verificado: isWallet ? true : false, // Wallets se marcan como verificados automáticamente
          fecha_creacion: serverTimestamp(),
        };

        const docRef = await addDoc(methodsRef, newMethod);
        
        setPaymentMethods(prev => [...prev, { 
          ...formData, 
          id: docRef.id, 
          es_principal: paymentMethods.length === 0,
          verificado: isWallet ? true : false
        }]);
        
        console.log('✅ [MÉTODOS PAGO] Agregado exitosamente, ID:', docRef.id);
        
        const mensajeExito = isWallet 
          ? `✅ ${getPaymentLabel(formData.tipo)} vinculado exitosamente`
          : '✅ Nueva tarjeta agregada exitosamente';
          
        setSnackbar({
          open: true,
          message: mensajeExito,
          severity: 'success'
        });
      }

      setDialogOpen(false);
      setCardNumber('');
      setCvv('');
    } catch (error) {
      console.error('❌ [MÉTODOS PAGO] Error al guardar:', error);
      setSnackbar({
        open: true,
        message: `❌ Error: ${error instanceof Error ? error.message : 'Error al guardar'}`,
        severity: 'error'
      });
    }
  };

  const handleChange = (field: keyof typeof formData) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  };

  const handleCardNumberChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    let value = event.target.value.replace(/\s/g, '');
    
    // Solo permitir números
    if (!/^\d*$/.test(value)) return;
    
    // Limitar a 16 dígitos
    if (value.length > 16) return;
    
    // Formatear con espacios cada 4 dígitos
    const formatted = value.replace(/(\d{4})/g, '$1 ').trim();
    setCardNumber(formatted);
  };

  const handleCvvChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    let value = event.target.value;
    
    // Solo permitir números
    if (!/^\d*$/.test(value)) return;
    
    // Limitar a 4 dígitos
    if (value.length > 4) return;
    
    setCvv(value);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress sx={{ color: '#2e5a33' }} />
      </Box>
    );
  }

  return (
    <Box>
      {/* Alerta si hay pago pendiente de MercadoPago */}
      {localStorage.getItem('mp_verification_pending') && (
        <Alert 
          severity="warning" 
          sx={{ mb: 3, borderRadius: '15px' }}
          action={
            <Button 
              color="inherit" 
              size="small"
              onClick={() => {
                const mpData = JSON.parse(localStorage.getItem('mp_verification_pending') || '{}');
                if (mpData.email) {
                  // Crear método manualmente
                  handleSelectPaymentType('mercado_pago');
                  localStorage.removeItem('mp_verification_pending');
                }
              }}
            >
              Completar Vinculación
            </Button>
          }
        >
          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
            ¡Tu pago de MercadoPago fue exitoso!
          </Typography>
          <Typography variant="body2">
            Haz clic en "Completar Vinculación" para terminar de agregar tu cuenta de MercadoPago.
          </Typography>
        </Alert>
      )}
      
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#2e5a33' }}>
          Métodos de Pago
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddNew}
          sx={{
            background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
            '&:hover': {
              background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
            },
          }}
        >
          Agregar Método de Pago
        </Button>
      </Box>

      <Grid container spacing={3}>
        {paymentMethods.map((method) => (
          <Grid size={{ xs: 12, md: 6 }} key={method.id}>
            <PaymentCard>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ color: getPaymentColor(method.tipo) }}>
                      {getPaymentIcon(method.tipo)}
                    </Box>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        {method.apodo || getPaymentLabel(method.tipo)}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {method.tipo === 'google_pay' || method.tipo === 'mercado_pago' 
                          ? method.email_wallet 
                          : method.banco}
                      </Typography>
                    </Box>
                    {method.es_principal && (
                      <Chip
                        icon={<StarIcon />}
                        label="Predeterminada"
                        size="small"
                        sx={{ bgcolor: '#2e5a33', color: 'white', ml: 1 }}
                      />
                    )}
                  </Box>
                  <Box>
                    <IconButton
                      size="small"
                      onClick={() => handleEdit(method)}
                      sx={{ color: '#2e5a33' }}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(method.id)}
                      sx={{ color: '#f44336' }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                </Box>

                {(method.tipo === 'tarjeta_credito' || method.tipo === 'tarjeta_debito') && (
                  <>
                    <Box sx={{ 
                      mt: 2, 
                      p: 2, 
                      bgcolor: '#f5f5f5', 
                      borderRadius: '10px',
                      fontFamily: 'monospace'
                    }}>
                      <Typography variant="h6" sx={{ letterSpacing: 2 }}>
                        •••• •••• •••• {method.ultimos_digitos}
                      </Typography>
                    </Box>

                    <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
                      <Box>
                        <Typography variant="caption" color="textSecondary">
                          TITULAR
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {method.nombre_titular}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="textSecondary">
                          VENCE
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {method.mes_expiracion}/{method.anio_expiracion}
                        </Typography>
                      </Box>
                    </Box>
                  </>
                )}

                {(method.tipo === 'google_pay' || method.tipo === 'mercado_pago') && (
                  <Box sx={{ 
                    mt: 2, 
                    p: 2, 
                    bgcolor: getPaymentColor(method.tipo) + '15', 
                    borderRadius: '10px',
                    border: `2px solid ${getPaymentColor(method.tipo)}40`
                  }}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Cuenta vinculada
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 'bold', color: getPaymentColor(method.tipo) }}>
                      {method.email_wallet}
                    </Typography>
                  </Box>
                )}

                <Box sx={{ mt: 2, display: 'flex', gap: 1, alignItems: 'center' }}>
                  <Chip
                    label={getPaymentLabel(method.tipo)}
                    size="small"
                    sx={{ 
                      bgcolor: getPaymentColor(method.tipo) + '20', 
                      color: getPaymentColor(method.tipo),
                      fontWeight: 'bold'
                    }}
                  />
                  {method.verificado && (
                    <Chip
                      label="Verificado"
                      size="small"
                      icon={<SecurityIcon />}
                      sx={{ bgcolor: '#e8f5e8', color: '#2e7d32' }}
                    />
                  )}
                </Box>

                {!method.es_principal && (
                  <Button
                    size="small"
                    onClick={() => handleSetDefault(method.id)}
                    sx={{ mt: 2, color: '#2e5a33' }}
                  >
                    Establecer como predeterminada
                  </Button>
                )}
              </CardContent>
            </PaymentCard>
          </Grid>
        ))}

        {/* Card para agregar nueva tarjeta */}
        <Grid size={{ xs: 12, sm: 12, md: 6 }}>
          <AddPaymentCard onClick={handleAddNew}>
            <CardContent sx={{ 
              p: { xs: 3, sm: 4 }, 
              textAlign: 'center',
              minHeight: { xs: '160px', sm: '200px' },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              <AddIcon sx={{ fontSize: { xs: 36, sm: 48 }, color: '#2e5a33', mb: 2 }} />
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 'bold', 
                  color: '#2e5a33', 
                  mb: 1,
                  fontSize: { xs: '1rem', sm: '1.25rem' }
                }}
              >
                Agregar Método de Pago
              </Typography>
              <Typography 
                variant="body2" 
                color="textSecondary" 
                sx={{ 
                  mb: 2,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Tarjeta, Google Pay o Mercado Pago
              </Typography>
              
              {/* Mini iconos de métodos */}
              <Box sx={{ display: 'flex', gap: { xs: 0.5, sm: 1 }, mt: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Box sx={{ 
                  bgcolor: '#f5f5f5', 
                  borderRadius: '8px', 
                  p: { xs: 0.75, sm: 1 },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: { xs: '32px', sm: '40px' },
                  minHeight: { xs: '32px', sm: '40px' }
                }}>
                  <CreditCardIcon sx={{ fontSize: { xs: 16, sm: 20 }, color: '#666' }} />
                </Box>
                <Box sx={{ 
                  bgcolor: '#000', 
                  borderRadius: '8px', 
                  p: { xs: 0.75, sm: 1 },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: { xs: '32px', sm: '40px' },
                  minHeight: { xs: '32px', sm: '40px' }
                }}>
                  <PaymentIcon sx={{ fontSize: { xs: 16, sm: 20 }, color: '#fff' }} />
                </Box>
                <Box sx={{ 
                  bgcolor: '#00a8ff', 
                  borderRadius: '8px', 
                  p: { xs: 0.75, sm: 1 },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: { xs: '32px', sm: '40px' },
                  minHeight: { xs: '32px', sm: '40px' }
                }}>
                  <AccountBalanceWalletIcon sx={{ fontSize: { xs: 16, sm: 20 }, color: '#fff' }} />
                </Box>
              </Box>
            </CardContent>
          </AddPaymentCard>
        </Grid>
      </Grid>

      {/* Dialog de opciones de método de pago */}
      <Dialog
        open={optionsDialogOpen}
        onClose={() => setOptionsDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            m: { xs: 2, sm: 3 },
            maxWidth: { xs: 'calc(100% - 32px)', sm: '600px' }
          }
        }}
      >
        <DialogTitle sx={{ textAlign: 'center', pb: 1, px: { xs: 2, sm: 3 } }}>
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 'bold', 
              color: '#2e5a33',
              fontSize: { xs: '1.25rem', sm: '1.5rem' }
            }}
          >
            Selecciona un método de pago
          </Typography>
          <Typography 
            variant="body2" 
            color="textSecondary" 
            sx={{ 
              mt: 1,
              fontSize: { xs: '0.75rem', sm: '0.875rem' }
            }}
          >
            Elige cómo quieres pagar tus compras
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ pt: { xs: 2, sm: 3 }, pb: { xs: 3, sm: 4 }, px: { xs: 2, sm: 3 } }}>
          <Grid container spacing={{ xs: 1.5, sm: 2 }}>
            {/* Botón Google Pay */}
            <Grid size={{ xs: 12 }}>
              <PaymentOptionButton 
                bgcolor="#000000"
                onClick={() => handleSelectPaymentType('google_pay')}
                sx={{
                  padding: { xs: '12px 16px', sm: '16px 24px' },
                  fontSize: { xs: '14px', sm: '16px' },
                  gap: { xs: '8px', sm: '12px' }
                }}
              >
                <PaymentIcon sx={{ fontSize: { xs: 22, sm: 28 } }} />
                <Typography sx={{ fontWeight: 'bold', fontSize: { xs: '14px', sm: '18px' } }}>
                  Pagar con Google Pay
                </Typography>
              </PaymentOptionButton>
            </Grid>

            {/* Botón Mercado Pago */}
            <Grid size={{ xs: 12 }}>
              <PaymentOptionButton 
                bgcolor="#00a8ff"
                onClick={() => handleSelectPaymentType('mercado_pago')}
                sx={{
                  padding: { xs: '12px 16px', sm: '16px 24px' },
                  fontSize: { xs: '14px', sm: '16px' },
                  gap: { xs: '8px', sm: '12px' }
                }}
              >
                <AccountBalanceWalletIcon sx={{ fontSize: { xs: 22, sm: 28 } }} />
                <Typography sx={{ fontWeight: 'bold', fontSize: { xs: '14px', sm: '18px' } }}>
                  Pagar con Mercado Pago
                </Typography>
              </PaymentOptionButton>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <Box sx={{ 
                textAlign: 'center', 
                py: { xs: 1.5, sm: 2 },
                borderTop: '1px solid #e0e0e0',
                borderBottom: '1px solid #e0e0e0',
                my: { xs: 1.5, sm: 2 }
              }}>
                <Typography 
                  variant="body2" 
                  color="textSecondary"
                  sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
                >
                  O paga con tarjeta
                </Typography>
              </Box>
            </Grid>

            {/* Botón Tarjeta de Crédito */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <PaymentOptionButton 
                bgcolor="#2e5a33"
                sx={{
                  padding: { xs: '12px 16px', sm: '16px 24px' },
                  fontSize: { xs: '14px', sm: '16px' },
                  gap: { xs: '6px', sm: '8px' }
                }}
                onClick={() => handleSelectPaymentType('tarjeta_credito')}
              >
                <CreditCardIcon sx={{ fontSize: { xs: 20, sm: 24 } }} />
                <Typography sx={{ 
                  fontWeight: 'bold', 
                  fontSize: { xs: '12px', sm: '14px' }
                }}>
                  Tarjeta de Crédito
                </Typography>
              </PaymentOptionButton>
            </Grid>

            {/* Botón Tarjeta de Débito */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <PaymentOptionButton 
                bgcolor="#4a7c59"
                onClick={() => handleSelectPaymentType('tarjeta_debito')}
                sx={{
                  padding: { xs: '12px 16px', sm: '16px 24px' },
                  fontSize: { xs: '14px', sm: '16px' },
                  gap: { xs: '6px', sm: '8px' }
                }}
              >
                <CreditCardIcon sx={{ fontSize: { xs: 20, sm: 24 } }} />
                <Typography sx={{ 
                  fontWeight: 'bold', 
                  fontSize: { xs: '12px', sm: '14px' }
                }}>
                  Tarjeta de Débito
                </Typography>
              </PaymentOptionButton>
            </Grid>
          </Grid>

          <Alert severity="info" sx={{ 
            mt: { xs: 2, sm: 3 },
            fontSize: { xs: '0.75rem', sm: '0.875rem' }
          }}>
            <Typography 
              variant="body2"
              sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
            >
              🔒 Todos los métodos de pago son seguros y están protegidos
            </Typography>
          </Alert>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: { xs: 2, sm: 2 } }}>
          <Button 
            onClick={() => setOptionsDialogOpen(false)}
            sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}
          >
            Cancelar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog para agregar/editar tarjeta */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            m: { xs: 2, sm: 3 },
            maxWidth: { xs: 'calc(100% - 32px)', sm: '600px' },
            borderRadius: { xs: '16px', sm: '20px' },
            boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
          }
        }}
      >
        <DialogTitle sx={{ 
          pb: 2, 
          pt: 3,
          px: { xs: 2, sm: 3 },
          background: 'linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%)',
          color: 'white',
          borderTopLeftRadius: { xs: '16px', sm: '20px' },
          borderTopRightRadius: { xs: '16px', sm: '20px' },
        }}>
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 'bold',
              fontSize: { xs: '1.25rem', sm: '1.5rem' }
            }}
          >
            {editingMethod ? 'Editar Método de Pago' : `Agregar ${getPaymentLabel(formData.tipo)}`}
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ pt: { xs: 2, sm: 3 }, pb: 2, px: { xs: 2, sm: 3 } }}>
          <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mt: 0.5 }}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Apodo (opcional)"
                value={formData.apodo}
                onChange={handleChange('apodo')}
                placeholder="Mi tarjeta principal"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: { xs: '10px', sm: '12px' },
                    backgroundColor: '#f8f9fa',
                    fontSize: { xs: '0.875rem', sm: '1rem' },
                    '&:hover': {
                      backgroundColor: '#ffffff',
                    },
                    '&.Mui-focused': {
                      backgroundColor: '#ffffff',
                    }
                  },
                  '& .MuiInputLabel-root': {
                    fontSize: { xs: '0.875rem', sm: '1rem' }
                  }
                }}
              />
            </Grid>
            
            {/* Mostrar tipo seleccionado */}
            {!editingMethod && (
              <Grid size={{ xs: 12 }}>
                <Alert 
                  severity="success"
                  sx={{ 
                    borderRadius: { xs: '10px', sm: '12px' },
                    border: '2px solid #4caf50',
                    backgroundColor: '#f1f8f4',
                    fontSize: { xs: '0.75rem', sm: '0.875rem' }
                  }}
                >
                  <Typography sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    Has seleccionado: <strong>{getPaymentLabel(formData.tipo)}</strong>
                  </Typography>
                </Alert>
              </Grid>
            )}

            {/* Campos para wallets digitales */}
            {(formData.tipo === 'google_pay' || formData.tipo === 'mercado_pago') && (
              <>
                {formData.tipo === 'google_pay' && formData.verificado ? (
                  <Grid size={{ xs: 12 }}>
                    <Alert 
                      severity="success" 
                      sx={{ 
                        mb: { xs: 1.5, sm: 2 },
                        borderRadius: { xs: '10px', sm: '12px' },
                        border: '2px solid #4caf50',
                        backgroundColor: '#f1f8f4',
                        fontSize: { xs: '0.75rem', sm: '0.875rem' }
                      }}
                    >
                      <Typography sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        ✅ Cuenta de Google Pay vinculada exitosamente
                      </Typography>
                    </Alert>
                  </Grid>
                ) : (
                  <Grid size={{ xs: 12 }}>
                    <Alert 
                      severity="info" 
                      sx={{ 
                        mb: { xs: 1.5, sm: 2 },
                        borderRadius: { xs: '10px', sm: '12px' },
                        border: '2px solid #2196f3',
                        backgroundColor: '#e3f2fd',
                        fontSize: { xs: '0.75rem', sm: '0.875rem' }
                      }}
                    >
                      <Typography sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        Vincula tu cuenta de {formData.tipo === 'google_pay' ? 'Google Pay' : 'Mercado Pago'} ingresando el email asociado
                      </Typography>
                    </Alert>
                  </Grid>
                )}
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label={`Email de ${formData.tipo === 'google_pay' ? 'Google Pay' : 'Mercado Pago'} *`}
                    type="email"
                    value={formData.email_wallet}
                    onChange={handleChange('email_wallet')}
                    placeholder="tucorreo@gmail.com"
                    disabled={formData.tipo === 'google_pay' && formData.verificado}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: { xs: '10px', sm: '12px' },
                        backgroundColor: formData.tipo === 'google_pay' && formData.verificado ? '#f5f5f5' : '#f8f9fa',
                        fontSize: { xs: '0.875rem', sm: '1rem' },
                        '&:hover': {
                          backgroundColor: '#ffffff',
                        },
                        '&.Mui-focused': {
                          backgroundColor: '#ffffff',
                        }
                      },
                      '& .MuiInputLabel-root': {
                        fontSize: { xs: '0.875rem', sm: '1rem' }
                      }
                    }}
                  />
                </Grid>
              </>
            )}

            {/* Campos para tarjetas físicas */}
            {(formData.tipo === 'tarjeta_credito' || formData.tipo === 'tarjeta_debito') && (
              <>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    select
                    label="Banco *"
                    value={formData.banco}
                    onChange={handleChange('banco')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: { xs: '10px', sm: '12px' },
                        backgroundColor: '#f8f9fa',
                        fontSize: { xs: '0.875rem', sm: '1rem' },
                        '&:hover': {
                          backgroundColor: '#ffffff',
                        },
                        '&.Mui-focused': {
                          backgroundColor: '#ffffff',
                        }
                      },
                      '& .MuiInputLabel-root': {
                        fontSize: { xs: '0.875rem', sm: '1rem' }
                      }
                    }}
                  >
                    {bancos.map((banco) => (
                      <MenuItem key={banco} value={banco}>
                        {banco}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                {!editingMethod && (
                  <>
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        fullWidth
                        label="Número de tarjeta *"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        placeholder="1234 5678 9012 3456"
                        inputProps={{ maxLength: 19 }}
                        helperText="Solo se guardarán los últimos 4 dígitos"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: { xs: '10px', sm: '12px' },
                            backgroundColor: '#f8f9fa',
                            fontSize: { xs: '0.875rem', sm: '1rem' },
                            '&:hover': {
                              backgroundColor: '#ffffff',
                            },
                            '&.Mui-focused': {
                              backgroundColor: '#ffffff',
                            }
                          },
                          '& .MuiInputLabel-root': {
                            fontSize: { xs: '0.875rem', sm: '1rem' }
                          },
                          '& .MuiFormHelperText-root': {
                            fontSize: { xs: '0.65rem', sm: '0.75rem' }
                          }
                        }}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        fullWidth
                        label="CVV *"
                        value={cvv}
                        onChange={handleCvvChange}
                        type="password"
                        placeholder="123"
                        inputProps={{ maxLength: 4 }}
                        helperText="No se guarda, solo para validación"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: { xs: '10px', sm: '12px' },
                            backgroundColor: '#f8f9fa',
                            fontSize: { xs: '0.875rem', sm: '1rem' },
                            '&:hover': {
                              backgroundColor: '#ffffff',
                            },
                            '&.Mui-focused': {
                              backgroundColor: '#ffffff',
                            }
                          },
                          '& .MuiInputLabel-root': {
                            fontSize: { xs: '0.875rem', sm: '1rem' }
                          },
                          '& .MuiFormHelperText-root': {
                            fontSize: { xs: '0.65rem', sm: '0.75rem' }
                          }
                        }}
                      />
                    </Grid>
                  </>
                )}

                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Nombre del titular *"
                    value={formData.nombre_titular}
                    onChange={handleChange('nombre_titular')}
                    placeholder="JUAN PÉREZ"
                    inputProps={{ style: { textTransform: 'uppercase' } }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: { xs: '10px', sm: '12px' },
                        backgroundColor: '#f8f9fa',
                        fontSize: { xs: '0.875rem', sm: '1rem' },
                        '&:hover': {
                          backgroundColor: '#ffffff',
                        },
                        '&.Mui-focused': {
                          backgroundColor: '#ffffff',
                        }
                      },
                      '& .MuiInputLabel-root': {
                        fontSize: { xs: '0.875rem', sm: '1rem' }
                      }
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    select
                    label="Mes expiración *"
                    value={formData.mes_expiracion}
                    onChange={handleChange('mes_expiracion')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: { xs: '10px', sm: '12px' },
                        backgroundColor: '#f8f9fa',
                        fontSize: { xs: '0.875rem', sm: '1rem' },
                        '&:hover': {
                          backgroundColor: '#ffffff',
                        },
                        '&.Mui-focused': {
                          backgroundColor: '#ffffff',
                        }
                      },
                      '& .MuiInputLabel-root': {
                        fontSize: { xs: '0.875rem', sm: '1rem' }
                      }
                    }}
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                      <MenuItem key={month} value={month.toString().padStart(2, '0')}>
                        {month.toString().padStart(2, '0')}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    select
                    label="Año expiración *"
                    value={formData.anio_expiracion}
                    onChange={handleChange('anio_expiracion')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: { xs: '10px', sm: '12px' },
                        backgroundColor: '#f8f9fa',
                        fontSize: { xs: '0.875rem', sm: '1rem' },
                        '&:hover': {
                          backgroundColor: '#ffffff',
                        },
                        '&.Mui-focused': {
                          backgroundColor: '#ffffff',
                        }
                      },
                      '& .MuiInputLabel-root': {
                        fontSize: { xs: '0.875rem', sm: '1rem' }
                      }
                    }}
                  >
                    {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() % 100 + i).map((year) => (
                      <MenuItem key={year} value={year.toString()}>
                        {year}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </>
            )}
          </Grid>

          <Alert 
            severity="info" 
            sx={{ 
              mt: { xs: 2, sm: 3 },
              borderRadius: { xs: '10px', sm: '12px' },
              border: '2px solid #2196f3',
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              backgroundColor: '#e3f2fd',
            }}
          >
            <Typography 
              variant="body2"
              sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
            >
              🔒 <strong>Seguridad:</strong> {
                formData.tipo === 'google_pay' || formData.tipo === 'mercado_pago'
                  ? 'Tu información de pago está protegida por ' + (formData.tipo === 'google_pay' ? 'Google' : 'Mercado Pago') + '. Solo vinculamos tu cuenta mediante el email.'
                  : 'Solo almacenamos los últimos 4 dígitos de tu tarjeta. El número completo y CVV nunca se guardan en nuestros servidores.'
              }
            </Typography>
          </Alert>
        </DialogContent>
        <DialogActions sx={{ 
          px: { xs: 2, sm: 3 }, 
          py: { xs: 1.5, sm: 2 }, 
          backgroundColor: '#f8f9fa',
          gap: { xs: 1, sm: 1.5 },
          flexDirection: { xs: 'column', sm: 'row' }
        }}>
          <Button 
            onClick={() => setDialogOpen(false)}
            fullWidth={true}
            sx={{
              borderRadius: { xs: '10px', sm: '10px' },
              px: { xs: 2, sm: 3 },
              py: { xs: 1, sm: 1 },
              fontSize: { xs: '0.875rem', sm: '1rem' },
              color: '#666',
              width: { xs: '100%', sm: 'auto' },
              '&:hover': {
                backgroundColor: '#e0e0e0',
              }
            }}
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleSave}
            variant="contained"
            fullWidth={true}
            sx={{
              borderRadius: { xs: '10px', sm: '10px' },
              px: { xs: 2, sm: 3 },
              py: { xs: 1, sm: 1 },
              fontSize: { xs: '0.875rem', sm: '1rem' },
              width: { xs: '100%', sm: 'auto' },
              background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
              boxShadow: '0 4px 12px rgba(46, 90, 51, 0.3)',
              '&:hover': {
                background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
                boxShadow: '0 6px 16px rgba(46, 90, 51, 0.4)',
              },
            }}
          >
            {editingMethod ? 'Actualizar' : 'Agregar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ 
            width: '100%',
            fontSize: { xs: '0.75rem', sm: '0.875rem' }
          }}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      <Alert 
        severity="warning" 
        sx={{ 
          mt: { xs: 2, sm: 3 }, 
          borderRadius: { xs: '12px', sm: '15px' },
          p: { xs: 2, sm: 2 }
        }}
      >
        <Typography 
          variant="body2" 
          sx={{ 
            fontWeight: 'bold', 
            mb: 1,
            fontSize: { xs: '0.875rem', sm: '1rem' }
          }}
        >
          🔒 Pagos seguros
        </Typography>
        <Typography 
          variant="body2"
          sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
        >
          Todas las transacciones son procesadas de forma segura. 
          Solo guardamos los últimos 4 dígitos de tu tarjeta para identificación.
          La información completa nunca se almacena en nuestros servidores.
        </Typography>
      </Alert>

      {/* Formulario para agregar nueva tarjeta */}
      {user && (
        <PaymentMethodForm
          open={cardFormOpen}
          onClose={() => setCardFormOpen(false)}
          userId={user.uid}
          onSuccess={handleCardAdded}
        />
      )}
    </Box>
  );
};

export default CustomerPayments;
