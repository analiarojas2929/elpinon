# 🚨 PROBLEMA: No Llegan los Emails

## ¿Por qué no llegan los emails?

En **modo desarrollo** (DEBUG=True), Django está configurado para **mostrar los emails en la consola** del servidor backend en lugar de enviarlos realmente. Esto es normal y evita enviar emails de prueba accidentalmente.

---

## 🔍 Solución 1: Ver el Código en la Consola (MÁS RÁPIDO)

**No necesitas configurar nada de email**. Solo revisa la terminal donde corre el backend:

```bash
cd backend
python manage.py runserver
```

Cuando solicites un código de recuperación, verás algo como:

```
📧 Intentando enviar código a usuario@ejemplo.com
✅ Código 123456 enviado exitosamente a usuario@ejemplo.com

Content-Type: text/plain; charset="utf-8"
MIME-Version: 1.0
Content-Transfer-Encoding: 7bit
Subject: Recuperación de contraseña - El Piñón
From: El Piñón <admin@elpinon.almacenlocal.com>
To: usuario@ejemplo.com

Tu código es: 123456
```

**Copia el código de 6 dígitos** de la consola e ingrésalo en el frontend.

---

## 📧 Solución 2: Enviar Emails Reales (Requiere Configuración)

### Opción A: SendGrid (GRATIS - 100 emails/día)

1. **Crear cuenta**: Ve a https://sendgrid.com/ y regístrate
2. **Obtener API Key**:
   - Settings → API Keys → Create API Key
   - Nombre: "El Pinon Development"
   - Permisos: Full Access
   - **Copia la API Key** (aparece solo una vez)

3. **Configurar**:
   Edita `backend/.env`:
   ```env
   SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxx
   FORCE_REAL_EMAILS=True
   ```

4. **Reiniciar servidor**:
   ```bash
   # Detén el servidor (Ctrl+C) y vuelve a iniciarlo
   python manage.py runserver
   ```

---

### Opción B: SMTP de Hostinger (Si tienes email)

1. **Obtener credenciales** de tu hosting (Hostinger, cPanel, etc.)

2. **Configurar**:
   Edita `backend/.env`:
   ```env
   EMAIL_HOST=smtp.hostinger.com
   EMAIL_PORT=587
   EMAIL_USE_TLS=True
   EMAIL_HOST_USER=admin@elpinon.almacenlocal.com
   EMAIL_HOST_PASSWORD=tu_contraseña_real
   FORCE_REAL_EMAILS=True
   ```

3. **Reiniciar servidor**

---

### Opción C: Gmail (Requiere App Password)

1. **Activar 2FA** en tu cuenta de Gmail
2. **Crear App Password**:
   - Google Account → Security → 2-Step Verification → App Passwords
   - Genera una contraseña de aplicación

3. **Configurar**:
   ```env
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USE_TLS=True
   EMAIL_HOST_USER=tucorreo@gmail.com
   EMAIL_HOST_PASSWORD=xxxx xxxx xxxx xxxx
   FORCE_REAL_EMAILS=True
   ```

---

## ✅ Verificar Configuración

Después de configurar, verás en la consola:

```
📧 Email Backend: SENDGRID
```
o
```
📧 Email Backend: SMTP (smtp.hostinger.com)
```

En lugar de:
```
📧 Email Backend: CONSOLE (desarrollo)
```

---

## 🧪 Probar el Sistema

### Desde el Frontend:
1. Abre el modal de login
2. Click en "¿Olvidaste tu contraseña?"
3. Ingresa un email **que esté registrado**
4. **Revisa**:
   - **Sin config email**: Mira la consola del backend
   - **Con config email**: Revisa tu bandeja de entrada

### Desde Postman/curl:

```bash
# 1. Solicitar código
curl -X POST http://localhost:8000/api/auth/send-reset-code/ \
  -H "Content-Type: application/json" \
  -d '{"email": "tu_email_registrado@ejemplo.com"}'

# Respuesta en modo DEBUG incluye el código:
{
  "message": "Código de recuperación enviado correctamente",
  "email": "tu_email@ejemplo.com",
  "debug_code": "123456"  ← ÚSALO DIRECTAMENTE
}

# 2. Verificar código
curl -X POST http://localhost:8000/api/auth/verify-reset-code/ \
  -H "Content-Type: application/json" \
  -d '{"email": "tu_email@ejemplo.com", "code": "123456"}'

# 3. Cambiar contraseña
curl -X POST http://localhost:8000/api/auth/reset-password/ \
  -H "Content-Type: application/json" \
  -d '{"email": "tu_email@ejemplo.com", "code": "123456", "new_password": "nuevaPass123"}'
```

---

## 🎯 Respuesta Rápida

**Para desarrollo rápido**: Usa la consola del backend (Solución 1)
**Para pruebas reales**: Configura SendGrid gratis (Solución 2A)

---

## 📌 Notas Importantes

- ⚠️ El email **debe estar registrado** en el sistema
- ⏱️ Los códigos expiran en **15 minutos**
- 🔢 Máximo **5 intentos** por código
- 🐛 En modo DEBUG, el código aparece en la respuesta JSON como `debug_code`

---

## 🔧 Troubleshooting

### Error: "No existe una cuenta con este email"
→ Primero registra un usuario con ese email

### Los emails van a spam
→ Usa SendGrid (mejor reputación que SMTP genérico)

### "SMTPAuthenticationError"
→ Verifica EMAIL_HOST_USER y EMAIL_HOST_PASSWORD

### No veo nada en la consola
→ Asegúrate de estar viendo la terminal donde corre `python manage.py runserver`

---

¡Listo! El sistema está completamente funcional. 🎉
