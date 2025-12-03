"""
Script para actualizar los datos de clientes existentes 
con la información de sus perfiles de usuario.
Ejecutar con: python manage.py shell < update_clientes.py
"""

from django.contrib.auth.models import User
from ventas.models import Cliente
from auth_app.models import UserProfile

def actualizar_clientes():
    """Actualiza los clientes existentes con datos de sus perfiles de usuario"""
    clientes_actualizados = 0
    
    for cliente in Cliente.objects.all():
        if not cliente.email:
            continue
            
        try:
            user = User.objects.get(email=cliente.email)
            profile = getattr(user, 'profile', None)
            
            updated = False
            
            # Actualizar nombre y apellido del usuario
            full_name = user.get_full_name()
            if full_name:
                nombre_parts = full_name.split(' ', 1)
                if not cliente.nombre or cliente.nombre == 'Cliente':
                    cliente.nombre = nombre_parts[0]
                    updated = True
                if len(nombre_parts) > 1 and not cliente.apellido:
                    cliente.apellido = nombre_parts[1]
                    updated = True
            
            # Actualizar datos del perfil
            if profile:
                if not cliente.telefono and profile.telefono:
                    cliente.telefono = profile.telefono
                    updated = True
                if not cliente.ruc and profile.rut:
                    cliente.ruc = profile.rut
                    updated = True
            
            if updated:
                cliente.save()
                clientes_actualizados += 1
                print(f"✅ Cliente actualizado: {cliente.nombre} {cliente.apellido or ''} - {cliente.email}")
                
        except User.DoesNotExist:
            print(f"⚠️ Usuario no encontrado para cliente: {cliente.email}")
        except Exception as e:
            print(f"❌ Error con cliente {cliente.email}: {e}")
    
    print(f"\n📊 Total clientes actualizados: {clientes_actualizados}")

if __name__ == "__main__":
    actualizar_clientes()
