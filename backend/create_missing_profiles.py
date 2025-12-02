"""
Script para crear perfiles de usuario faltantes en producción.
Ejecutar con: python manage.py shell < create_missing_profiles.py
"""

from django.contrib.auth.models import User
from auth_app.models import UserProfile

def create_missing_profiles():
    users = User.objects.all()
    created_count = 0
    
    for user in users:
        profile, created = UserProfile.objects.get_or_create(
            user=user,
            defaults={
                'es_cliente': True,
                'es_admin': user.is_superuser or user.is_staff,
                'es_repartidor': False,
            }
        )
        if created:
            created_count += 1
            print(f"✅ Perfil creado para usuario: {user.username} (Admin: {profile.es_admin})")
        else:
            print(f"ℹ️  Perfil ya existe para usuario: {user.username}")
    
    print(f"\n📊 Total de perfiles creados: {created_count}")
    print(f"📊 Total de usuarios: {users.count()}")

if __name__ == "__main__":
    print("🔧 Creando perfiles de usuario faltantes...\n")
    create_missing_profiles()
    print("\n✅ Proceso completado")
