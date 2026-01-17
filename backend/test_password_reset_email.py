"""
Script para probar el envío de emails de recuperación de contraseña
"""
import os
import sys
import django

# Configurar Django
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'abarrotes_api.settings')
django.setup()

from django.contrib.auth.models import User
from auth_app.emails import send_password_reset_email

def test_password_reset_email():
    """Probar envío de email de recuperación"""
    
    print("\n" + "="*60)
    print("🧪 PRUEBA DE EMAIL DE RECUPERACIÓN DE CONTRASEÑA")
    print("="*60 + "\n")
    
    # Pedir email
    email = input("Ingresa el email a probar (debe estar registrado): ").strip()
    
    if not email:
        print("❌ Email requerido")
        return
    
    # Verificar que el usuario existe
    if not User.objects.filter(email=email).exists():
        print(f"❌ No existe usuario con email: {email}")
        print("\nUsuarios registrados:")
        for user in User.objects.all()[:5]:
            print(f"  - {user.email}")
        return
    
    # Generar código de prueba
    codigo = "123456"
    
    print(f"\n📧 Enviando código de prueba: {codigo}")
    print(f"📬 Destinatario: {email}\n")
    
    try:
        # Intentar enviar email
        send_password_reset_email(email, codigo)
        print("\n✅ Email enviado exitosamente!")
        print(f"🔢 Código de prueba: {codigo}")
        print(f"\n💡 Revisa tu bandeja de entrada en: {email}")
        
    except Exception as e:
        print(f"\n❌ Error al enviar email: {str(e)}")
        import traceback
        print("\n📋 Traceback completo:")
        print(traceback.format_exc())
    
    print("\n" + "="*60 + "\n")

if __name__ == '__main__':
    test_password_reset_email()
