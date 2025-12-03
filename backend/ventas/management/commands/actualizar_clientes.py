"""
Management command para actualizar los datos de clientes existentes
con la información de sus perfiles de usuario.

Ejecutar con: python manage.py actualizar_clientes
"""

from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from ventas.models import Cliente


class Command(BaseCommand):
    help = 'Actualiza los clientes existentes con datos de sus perfiles de usuario'

    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING('=== Actualizando clientes ==='))
        
        clientes_actualizados = 0
        clientes_sin_usuario = 0
        
        for cliente in Cliente.objects.all():
            if not cliente.email:
                self.stdout.write(f"⚠️ Cliente {cliente.id} sin email, saltando...")
                continue
            
            try:
                user = User.objects.get(email=cliente.email)
                profile = getattr(user, 'profile', None)
                
                updated = False
                cambios = []
                
                # Actualizar nombre y apellido del usuario
                full_name = user.get_full_name()
                if full_name:
                    nombre_parts = full_name.split(' ', 1)
                    
                    # Actualizar nombre si está vacío o es genérico
                    if not cliente.nombre or cliente.nombre == 'Cliente':
                        cliente.nombre = nombre_parts[0]
                        cambios.append(f"nombre={nombre_parts[0]}")
                        updated = True
                    
                    # Actualizar apellido si hay más de una parte y está vacío
                    if len(nombre_parts) > 1 and not cliente.apellido:
                        cliente.apellido = nombre_parts[1]
                        cambios.append(f"apellido={nombre_parts[1]}")
                        updated = True
                
                # Actualizar datos del perfil
                if profile:
                    if not cliente.telefono and profile.telefono:
                        cliente.telefono = profile.telefono
                        cambios.append(f"telefono={profile.telefono}")
                        updated = True
                    
                    if not cliente.ruc and profile.rut:
                        cliente.ruc = profile.rut
                        cambios.append(f"rut={profile.rut}")
                        updated = True
                
                if updated:
                    cliente.save()
                    clientes_actualizados += 1
                    self.stdout.write(
                        self.style.SUCCESS(f"✅ Cliente actualizado: {cliente.email} -> {', '.join(cambios)}")
                    )
                else:
                    self.stdout.write(f"ℹ️ Cliente {cliente.email} ya tiene datos completos")
                    
            except User.DoesNotExist:
                clientes_sin_usuario += 1
                self.stdout.write(
                    self.style.WARNING(f"⚠️ Usuario no encontrado para cliente: {cliente.email}")
                )
            except Exception as e:
                self.stdout.write(
                    self.style.ERROR(f"❌ Error con cliente {cliente.email}: {e}")
                )
        
        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS(f"📊 Total clientes actualizados: {clientes_actualizados}"))
        self.stdout.write(self.style.WARNING(f"⚠️ Clientes sin usuario asociado: {clientes_sin_usuario}"))
        self.stdout.write(self.style.SUCCESS('=== Proceso completado ==='))
