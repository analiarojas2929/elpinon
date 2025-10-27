/**
 * EJEMPLOS DE USO DEL SISTEMA DE VALIDACIONES
 * ==========================================
 * 
 * Este archivo muestra cómo usar las validaciones en diferentes escenarios
 */

import { 
  validateUsername, 
  validateEmail, 
  validatePassword,
  validatePasswordConfirmation,
  validateName,
  validateTelefonoChileno,
  validateRUT,
  validateForm,
  combineValidations,
  formatTelefonoChileno,
  formatRUT
} from '../utils/validations';

// ==========================================
// EJEMPLO 1: FORMULARIO DE REGISTRO
// ==========================================

export const useRegisterValidation = () => {
  const validateRegisterForm = (formData) => {
    const rules = {
      username: [validateUsername],
      email: [validateEmail],
      password: [validatePassword],
      password2: [(value) => validatePasswordConfirmation(formData.password, value)],
      first_name: [(value) => validateName(value, true)],
      last_name: [(value) => validateName(value, false)],
      telefono: [(value) => validateTelefonoChileno(value, false)]
    };

    return validateForm(formData, rules);
  };

  return { validateRegisterForm };
};

// ==========================================
// EJEMPLO 2: FORMULARIO DE PERFIL
// ==========================================

export const useProfileValidation = () => {
  const validateProfileForm = (formData) => {
    const rules = {
      first_name: [(value) => validateName(value, true)],
      last_name: [(value) => validateName(value, false)],
      email: [validateEmail],
      telefono: [(value) => validateTelefonoChileno(value, false)],
      rut: [(value) => validateRUT(value, false)]
    };

    return validateForm(formData, rules);
  };

  return { validateProfileForm };
};

// ==========================================
// EJEMPLO 3: FORMULARIO DE CAMBIO DE CONTRASEÑA
// ==========================================

export const usePasswordChangeValidation = () => {
  const validatePasswordChangeForm = (formData) => {
    const rules = {
      currentPassword: [(value) => !value ? 'La contraseña actual es obligatoria' : ''],
      newPassword: [validatePassword],
      confirmPassword: [(value) => validatePasswordConfirmation(formData.newPassword, value)]
    };

    return validateForm(formData, rules);
  };

  return { validatePasswordChangeForm };
};

// ==========================================
// EJEMPLO 4: VALIDACIÓN CAMPO POR CAMPO
// ==========================================

export const useFieldValidation = () => {
  const validateSingleField = (fieldName, value, extraData = {}) => {
    switch (fieldName) {
      case 'username':
        return validateUsername(value);
      
      case 'email':
        return validateEmail(value);
      
      case 'password':
        return validatePassword(value);
      
      case 'confirmPassword':
        return validatePasswordConfirmation(extraData.originalPassword, value);
      
      case 'firstName':
        return validateName(value, true);
      
      case 'lastName':
        return validateName(value, false);
      
      case 'telefono':
        return validateTelefonoChileno(value, false);
      
      case 'rut':
        return validateRUT(value, false);
      
      default:
        return '';
    }
  };

  return { validateSingleField };
};

// ==========================================
// EJEMPLO 5: VALIDACIONES COMBINADAS
// ==========================================

export const useCombinedValidations = () => {
  // Ejemplo: Campo que debe ser obligatorio Y tener formato específico
  const validateRequiredEmail = (email) => {
    return combineValidations(email, [
      (value) => !value ? 'El email es obligatorio' : '',
      validateEmail
    ]);
  };

  // Ejemplo: Teléfono obligatorio para ciertos roles
  const validateTelefonoByRole = (telefono, role) => {
    const isRequired = ['admin', 'repartidor'].includes(role);
    return validateTelefonoChileno(telefono, isRequired);
  };

  return { 
    validateRequiredEmail, 
    validateTelefonoByRole 
  };
};

// ==========================================
// EJEMPLO 6: FORMATEO AUTOMÁTICO
// ==========================================

export const useFormatting = () => {
  const formatField = (fieldName, value) => {
    switch (fieldName) {
      case 'telefono':
        return formatTelefonoChileno(value);
      
      case 'rut':
        return formatRUT(value);
      
      default:
        return value;
    }
  };

  return { formatField };
};

// ==========================================
// EJEMPLO 7: HOOK PERSONALIZADO PARA FORMULARIOS
// ==========================================

import { useState } from 'react';

export const useFormValidation = (initialData, validationRules) => {
  const [formData, setFormData] = useState(initialData);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateField = (name, value) => {
    const fieldRules = validationRules[name];
    if (!fieldRules) return '';

    for (const rule of fieldRules) {
      const error = rule(value);
      if (error) return error;
    }
    return '';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Formatear campo si es necesario
    const formatting = useFormatting();
    const formattedValue = formatting.formatField(name, value);
    
    setFormData(prev => ({
      ...prev,
      [name]: formattedValue
    }));

    // Validar si el campo ya fue tocado
    if (touched[name]) {
      const error = validateField(name, formattedValue);
      setErrors(prev => ({
        ...prev,
        [name]: error
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    
    setTouched(prev => ({
      ...prev,
      [name]: true
    }));

    const error = validateField(name, value);
    setErrors(prev => ({
      ...prev,
      [name]: error
    }));
  };

  const validateAll = () => {
    const allTouched = Object.keys(formData).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    
    setTouched(allTouched);
    
    const formErrors = validateForm(formData, validationRules);
    setErrors(formErrors);
    
    return Object.keys(formErrors).length === 0;
  };

  const reset = () => {
    setFormData(initialData);
    setErrors({});
    setTouched({});
  };

  return {
    formData,
    errors,
    touched,
    handleChange,
    handleBlur,
    validateAll,
    reset,
    isValid: Object.keys(errors).length === 0,
    hasErrors: Object.keys(errors).length > 0
  };
};

// ==========================================
// EJEMPLO 8: COMPONENTE DE FORMULARIO COMPLETO
// ==========================================

/*
import React from 'react';
import { TextField, Button } from '@mui/material';
import { useFormValidation } from './validationExamples';
import { validateUsername, validateEmail, validatePassword } from '../utils/validations';

const ExampleForm = () => {
  const initialData = {
    username: '',
    email: '',
    password: ''
  };

  const validationRules = {
    username: [validateUsername],
    email: [validateEmail],
    password: [validatePassword]
  };

  const {
    formData,
    errors,
    handleChange,
    handleBlur,
    validateAll,
    isValid
  } = useFormValidation(initialData, validationRules);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (validateAll()) {
      console.log('Formulario válido:', formData);
      // Enviar datos...
    } else {
      console.log('Errores en el formulario:', errors);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <TextField
        name="username"
        value={formData.username}
        onChange={handleChange}
        onBlur={handleBlur}
        error={!!errors.username}
        helperText={errors.username}
        label="Usuario"
        fullWidth
        margin="normal"
      />
      
      <TextField
        name="email"
        value={formData.email}
        onChange={handleChange}
        onBlur={handleBlur}
        error={!!errors.email}
        helperText={errors.email}
        label="Email"
        type="email"
        fullWidth
        margin="normal"
      />
      
      <TextField
        name="password"
        value={formData.password}
        onChange={handleChange}
        onBlur={handleBlur}
        error={!!errors.password}
        helperText={errors.password}
        label="Contraseña"
        type="password"
        fullWidth
        margin="normal"
      />
      
      <Button 
        type="submit" 
        variant="contained" 
        disabled={!isValid}
        fullWidth
        sx={{ mt: 2 }}
      >
        Enviar
      </Button>
    </form>
  );
};

export default ExampleForm;
*/