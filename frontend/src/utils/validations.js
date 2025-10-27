/**
 * Utilidades de validación para formularios
 * Conjunto completo de validaciones reutilizables
 */

// ===============================
// VALIDACIONES DE TEXTO
// ===============================

/**
 * Valida que un campo sea obligatorio (no esté vacío)
 * @param {string} value - Valor a validar
 * @param {string} fieldName - Nombre del campo para el mensaje de error
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateRequired = (value, fieldName = 'Este campo') => {
  if (!value || value.toString().trim() === '') {
    return `${fieldName} es obligatorio`;
  }
  return '';
};

/**
 * Valida la longitud mínima de un texto
 * @param {string} value - Valor a validar
 * @param {number} minLength - Longitud mínima requerida
 * @param {string} fieldName - Nombre del campo para el mensaje de error
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateMinLength = (value, minLength, fieldName = 'Este campo') => {
  if (value && value.length < minLength) {
    return `${fieldName} debe tener al menos ${minLength} caracteres`;
  }
  return '';
};

/**
 * Valida la longitud máxima de un texto
 * @param {string} value - Valor a validar
 * @param {number} maxLength - Longitud máxima permitida
 * @param {string} fieldName - Nombre del campo para el mensaje de error
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateMaxLength = (value, maxLength, fieldName = 'Este campo') => {
  if (value && value.length > maxLength) {
    return `${fieldName} no puede tener más de ${maxLength} caracteres`;
  }
  return '';
};

// ===============================
// VALIDACIONES DE USUARIO
// ===============================

/**
 * Valida un nombre de usuario
 * @param {string} username - Nombre de usuario a validar
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateUsername = (username) => {
  if (!username) return 'El nombre de usuario es obligatorio';
  if (username.length < 3) return 'El nombre de usuario debe tener al menos 3 caracteres';
  if (username.length > 30) return 'El nombre de usuario no puede tener más de 30 caracteres';
  if (!/^[a-zA-Z0-9_]+$/.test(username)) return 'Solo se permiten letras, números y guiones bajos';
  return '';
};

/**
 * Valida un nombre (solo letras y espacios)
 * @param {string} name - Nombre a validar
 * @param {boolean} required - Si el campo es obligatorio
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateName = (name, required = true) => {
  if (required && !name) return 'El nombre es obligatorio';
  if (name && name.length < 2) return 'El nombre debe tener al menos 2 caracteres';
  if (name && !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(name)) return 'Solo se permiten letras y espacios';
  return '';
};

// ===============================
// VALIDACIONES DE EMAIL
// ===============================

/**
 * Valida un email
 * @param {string} email - Email a validar
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateEmail = (email) => {
  if (!email) return 'El email es obligatorio';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return 'Ingresa un email válido';
  return '';
};

/**
 * Valida que un email tenga un dominio específico
 * @param {string} email - Email a validar
 * @param {string} domain - Dominio requerido (ej: 'gmail.com')
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateEmailDomain = (email, domain) => {
  const basicValidation = validateEmail(email);
  if (basicValidation) return basicValidation;
  
  if (!email.toLowerCase().endsWith(`@${domain.toLowerCase()}`)) {
    return `El email debe ser de ${domain}`;
  }
  return '';
};

// ===============================
// VALIDACIONES DE CONTRASEÑA
// ===============================

/**
 * Valida una contraseña con reglas de seguridad
 * @param {string} password - Contraseña a validar
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validatePassword = (password) => {
  if (!password) return 'La contraseña es obligatoria';
  if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres';
  if (!/(?=.*[a-z])/.test(password)) return 'La contraseña debe tener al menos una letra minúscula';
  if (!/(?=.*[A-Z])/.test(password)) return 'La contraseña debe tener al menos una letra mayúscula';
  if (!/(?=.*\d)/.test(password)) return 'La contraseña debe tener al menos un número';
  return '';
};

/**
 * Valida una contraseña simple (solo longitud mínima)
 * @param {string} password - Contraseña a validar
 * @param {number} minLength - Longitud mínima (default: 6)
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateSimplePassword = (password, minLength = 6) => {
  if (!password) return 'La contraseña es obligatoria';
  if (password.length < minLength) return `La contraseña debe tener al menos ${minLength} caracteres`;
  return '';
};

/**
 * Valida que dos contraseñas coincidan
 * @param {string} password - Contraseña original
 * @param {string} confirmPassword - Contraseña de confirmación
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validatePasswordConfirmation = (password, confirmPassword) => {
  if (!confirmPassword) return 'Confirma tu contraseña';
  if (confirmPassword !== password) return 'Las contraseñas no coinciden';
  return '';
};

// ===============================
// VALIDACIONES DE TELÉFONO
// ===============================

/**
 * Valida un teléfono chileno
 * @param {string} telefono - Teléfono a validar
 * @param {boolean} required - Si el campo es obligatorio
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateTelefonoChileno = (telefono, required = false) => {
  if (!telefono) {
    return required ? 'El teléfono es obligatorio' : '';
  }
  
  // Limpiar el teléfono de espacios, guiones y paréntesis
  const cleanPhone = telefono.replace(/[\s\-\(\)\+]/g, '');
  
  // Verificar si empieza con 56 (código de Chile)
  if (cleanPhone.startsWith('56')) {
    // Debe tener 56 + 9 dígitos (total 11)
    if (!/^56[1-9]\d{8}$/.test(cleanPhone)) {
      return 'Teléfono chileno inválido. Formato: +56 9 1234 5678';
    }
  } else {
    // Número nacional chileno (9 dígitos, empezando con 9)
    if (!/^[1-9]\d{8}$/.test(cleanPhone)) {
      return 'Teléfono chileno inválido. Formato: 9 1234 5678';
    }
  }
  
  return '';
};

/**
 * Valida un teléfono genérico (solo números)
 * @param {string} telefono - Teléfono a validar
 * @param {number} minDigits - Mínimo de dígitos (default: 7)
 * @param {number} maxDigits - Máximo de dígitos (default: 15)
 * @param {boolean} required - Si el campo es obligatorio
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateTelefono = (telefono, minDigits = 7, maxDigits = 15, required = false) => {
  if (!telefono) {
    return required ? 'El teléfono es obligatorio' : '';
  }
  
  const cleanPhone = telefono.replace(/\D/g, '');
  
  if (cleanPhone.length < minDigits) {
    return `El teléfono debe tener al menos ${minDigits} dígitos`;
  }
  
  if (cleanPhone.length > maxDigits) {
    return `El teléfono no puede tener más de ${maxDigits} dígitos`;
  }
  
  return '';
};

// ===============================
// VALIDACIONES NUMÉRICAS
// ===============================

/**
 * Valida que un valor sea un número
 * @param {any} value - Valor a validar
 * @param {string} fieldName - Nombre del campo para el mensaje de error
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateNumber = (value, fieldName = 'Este campo') => {
  if (value !== '' && value !== null && value !== undefined) {
    if (isNaN(Number(value))) {
      return `${fieldName} debe ser un número válido`;
    }
  }
  return '';
};

/**
 * Valida que un número esté en un rango específico
 * @param {number} value - Valor a validar
 * @param {number} min - Valor mínimo
 * @param {number} max - Valor máximo
 * @param {string} fieldName - Nombre del campo para el mensaje de error
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateNumberRange = (value, min, max, fieldName = 'Este campo') => {
  const numberValidation = validateNumber(value, fieldName);
  if (numberValidation) return numberValidation;
  
  const num = Number(value);
  if (num < min || num > max) {
    return `${fieldName} debe estar entre ${min} y ${max}`;
  }
  return '';
};

/**
 * Valida que un número sea positivo
 * @param {number} value - Valor a validar
 * @param {string} fieldName - Nombre del campo para el mensaje de error
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validatePositiveNumber = (value, fieldName = 'Este campo') => {
  const numberValidation = validateNumber(value, fieldName);
  if (numberValidation) return numberValidation;
  
  if (Number(value) <= 0) {
    return `${fieldName} debe ser un número positivo`;
  }
  return '';
};

// ===============================
// VALIDACIONES DE FECHA
// ===============================

/**
 * Valida una fecha
 * @param {string} date - Fecha a validar (formato YYYY-MM-DD)
 * @param {boolean} required - Si el campo es obligatorio
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateDate = (date, required = false) => {
  if (!date) {
    return required ? 'La fecha es obligatoria' : '';
  }
  
  const dateObj = new Date(date);
  if (isNaN(dateObj.getTime())) {
    return 'Ingresa una fecha válida';
  }
  return '';
};

/**
 * Valida que una fecha sea mayor a la fecha actual
 * @param {string} date - Fecha a validar
 * @param {boolean} required - Si el campo es obligatorio
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateFutureDate = (date, required = false) => {
  const basicValidation = validateDate(date, required);
  if (basicValidation) return basicValidation;
  
  if (date) {
    const dateObj = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (dateObj <= today) {
      return 'La fecha debe ser posterior a hoy';
    }
  }
  return '';
};

/**
 * Valida edad mínima basada en fecha de nacimiento
 * @param {string} birthDate - Fecha de nacimiento (formato YYYY-MM-DD)
 * @param {number} minAge - Edad mínima requerida
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateMinAge = (birthDate, minAge = 18) => {
  const dateValidation = validateDate(birthDate, true);
  if (dateValidation) return dateValidation;
  
  const birth = new Date(birthDate);
  const today = new Date();
  const age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  if (age < minAge) {
    return `Debes tener al menos ${minAge} años`;
  }
  return '';
};

// ===============================
// VALIDACIONES ESPECÍFICAS DE CHILE
// ===============================

/**
 * Valida un RUT chileno
 * @param {string} rut - RUT a validar (formato: 12345678-9 o 12.345.678-9)
 * @param {boolean} required - Si el campo es obligatorio
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
export const validateRUT = (rut, required = false) => {
  if (!rut) {
    return required ? 'El RUT es obligatorio' : '';
  }
  
  // Limpiar RUT
  const cleanRUT = rut.replace(/[^0-9kK]/g, '');
  
  if (cleanRUT.length < 8 || cleanRUT.length > 9) {
    return 'RUT debe tener entre 8 y 9 caracteres';
  }
  
  const body = cleanRUT.slice(0, -1);
  const dv = cleanRUT.slice(-1).toLowerCase();
  
  // Calcular dígito verificador
  let suma = 0;
  let multiplo = 2;
  
  for (let i = body.length - 1; i >= 0; i--) {
    suma += parseInt(body[i]) * multiplo;
    multiplo = multiplo === 7 ? 2 : multiplo + 1;
  }
  
  const resto = suma % 11;
  const dvCalculado = resto === 0 ? '0' : resto === 1 ? 'k' : (11 - resto).toString();
  
  if (dv !== dvCalculado) {
    return 'RUT inválido';
  }
  
  return '';
};

// ===============================
// UTILIDADES DE FORMATO
// ===============================

/**
 * Formatea un teléfono chileno automáticamente
 * @param {string} value - Valor del teléfono
 * @returns {string} Teléfono formateado
 */
export const formatTelefonoChileno = (value) => {
  // Remover todo excepto números
  const numbers = value.replace(/\D/g, '');
  
  // Si empieza con 56, formatear como +56 9 1234 5678
  if (numbers.startsWith('56') && numbers.length >= 3) {
    const formatted = numbers.replace(/^56(\d{1})(\d{4})(\d{4})/, '+56 $1 $2 $3');
    return formatted;
  }
  // Si es número nacional (9 dígitos)
  else if (numbers.length <= 9 && numbers.startsWith('9')) {
    const formatted = numbers.replace(/(\d{1})(\d{4})(\d{4})/, '$1 $2 $3');
    return formatted;
  }
  // Para otros casos, mantener los números sin formato especial
  else if (numbers.length > 0) {
    return numbers;
  }
  
  return value;
};

/**
 * Formatea un RUT chileno automáticamente
 * @param {string} value - Valor del RUT
 * @returns {string} RUT formateado
 */
export const formatRUT = (value) => {
  // Limpiar y mantener solo números y k/K
  const clean = value.replace(/[^0-9kK]/g, '');
  
  if (clean.length <= 1) return clean;
  
  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  
  // Formatear con puntos y guión
  let formatted = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  formatted += '-' + dv;
  
  return formatted;
};

// ===============================
// COMBINADOR DE VALIDACIONES
// ===============================

/**
 * Combina múltiples validaciones para un campo
 * @param {string} value - Valor a validar
 * @param {Array} validations - Array de funciones de validación
 * @returns {string} Primer mensaje de error encontrado o cadena vacía si es válido
 */
export const combineValidations = (value, validations) => {
  for (const validation of validations) {
    const error = validation(value);
    if (error) return error;
  }
  return '';
};

// ===============================
// VALIDADOR DE FORMULARIOS
// ===============================

/**
 * Valida un objeto completo basado en reglas definidas
 * @param {Object} data - Datos del formulario
 * @param {Object} rules - Reglas de validación
 * @returns {Object} Objeto con errores (campo: mensaje) o vacío si no hay errores
 */
export const validateForm = (data, rules) => {
  const errors = {};
  
  Object.keys(rules).forEach(field => {
    const fieldRules = rules[field];
    const value = data[field];
    
    for (const rule of fieldRules) {
      const error = rule(value);
      if (error) {
        errors[field] = error;
        break; // Solo mostrar el primer error por campo
      }
    }
  });
  
  return errors;
};

// ===============================
// EJEMPLOS DE USO
// ===============================

/*
// Ejemplo 1: Validación simple
const usernameError = validateUsername('mi_usuario123');

// Ejemplo 2: Combinación de validaciones
const nameError = combineValidations('Juan', [
  (value) => validateRequired(value, 'El nombre'),
  (value) => validateMinLength(value, 2, 'El nombre'),
  (value) => validateName(value)
]);

// Ejemplo 3: Validación de formulario completo
const formData = {
  username: 'usuario123',
  email: 'test@email.com',
  password: 'MiPassword123',
  telefono: '+56912345678'
};

const formRules = {
  username: [validateUsername],
  email: [validateEmail],
  password: [validatePassword],
  telefono: [(value) => validateTelefonoChileno(value, false)]
};

const formErrors = validateForm(formData, formRules);
*/