from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from pedidos.models import Repartidor, ConfiguracionDelivery, DireccionEntrega, PedidoOnline, DetallePedidoOnline
from ventas.models import Cliente
from productos.models import Producto

class Command(BaseCommand):
    help = 'Cargar datos de ejemplo para pedidos online'

    def handle(self, *args, **options):
        self.stdout.write('Cargando datos de ejemplo para pedidos online...')
        
        # Crear usuarios para repartidores
        usuarios_repartidores = [
            {'username': 'repartidor1', 'first_name': 'Juan', 'last_name': 'Pérez'},
            {'username': 'repartidor2', 'first_name': 'María', 'last_name': 'García'},
            {'username': 'repartidor3', 'first_name': 'Carlos', 'last_name': 'López'},
        ]
        
        for user_data in usuarios_repartidores:
            user, created = User.objects.get_or_create(
                username=user_data['username'],
                defaults={
                    'first_name': user_data['first_name'],
                    'last_name': user_data['last_name'],
                    'email': f"{user_data['username']}@delivery.com"
                }
            )
            if created:
                user.set_password('repartidor123')
                user.save()
                self.stdout.write(f'Usuario {user.username} creado')
        
        # Crear repartidores
        repartidores_data = [
            {
                'usuario': User.objects.get(username='repartidor1'),
                'nombre': 'Juan',
                'apellido': 'Pérez',
                'telefono': '987654321',
                'dni': '12345678',
                'vehiculo_tipo': 'moto',
                'placa_vehiculo': 'ABC-123',
                'zona_asignada': 'Lima Centro'
            },
            {
                'usuario': User.objects.get(username='repartidor2'),
                'nombre': 'María',
                'apellido': 'García',
                'telefono': '987654322',
                'dni': '87654321',
                'vehiculo_tipo': 'bicicleta',
                'placa_vehiculo': '',
                'zona_asignada': 'Miraflores'
            },
            {
                'usuario': User.objects.get(username='repartidor3'),
                'nombre': 'Carlos',
                'apellido': 'López',
                'telefono': '987654323',
                'dni': '11223344',
                'vehiculo_tipo': 'auto',
                'placa_vehiculo': 'XYZ-789',
                'zona_asignada': 'San Isidro'
            }
        ]
        
        for rep_data in repartidores_data:
            repartidor, created = Repartidor.objects.get_or_create(
                dni=rep_data['dni'],
                defaults=rep_data
            )
            if created:
                self.stdout.write(f'Repartidor {repartidor.nombre_completo} creado')
        
        # Crear configuración de delivery
        config, created = ConfiguracionDelivery.objects.get_or_create(
            activo=True,
            defaults={
                'radio_cobertura_km': 15.0,
                'costo_delivery_base': 8.00,
                'costo_por_km_adicional': 2.00,
                'tiempo_preparacion_promedio': 25,
                'tiempo_delivery_por_km': 6,
                'pedido_minimo': 25.00,
                'delivery_gratis_desde': 60.00,
                'horario_inicio': '08:00',
                'horario_fin': '23:00'
            }
        )
        if created:
            self.stdout.write('Configuración de delivery creada')
        
        # Crear direcciones de entrega para clientes existentes
        clientes = Cliente.objects.all()[:3]  # Tomar los primeros 3 clientes
        
        direcciones_data = [
            {
                'nombre': 'Casa',
                'direccion_linea1': 'Av. Arequipa 1234',
                'direccion_linea2': 'Dpto 301',
                'distrito': 'Lince',
                'referencia': 'Frente al parque',
                'es_predeterminada': True
            },
            {
                'nombre': 'Oficina',
                'direccion_linea1': 'Jr. de la Unión 567',
                'direccion_linea2': 'Oficina 205',
                'distrito': 'Lima',
                'referencia': 'Edificio azul, segundo piso',
                'es_predeterminada': False
            },
            {
                'nombre': 'Casa de Padres',
                'direccion_linea1': 'Calle Los Tulipanes 890',
                'distrito': 'San Borja',
                'referencia': 'Casa color beige con jardín',
                'es_predeterminada': True
            }
        ]
        
        for i, cliente in enumerate(clientes):
            if i < len(direcciones_data):
                direccion_data = direcciones_data[i].copy()
                direccion_data['cliente'] = cliente
                direccion_data['telefono_contacto'] = cliente.telefono
                
                direccion, created = DireccionEntrega.objects.get_or_create(
                    cliente=cliente,
                    nombre=direccion_data['nombre'],
                    defaults=direccion_data
                )
                if created:
                    self.stdout.write(f'Dirección {direccion.nombre} creada para {cliente.nombre}')
        
        # Crear algunos pedidos de ejemplo
        productos = list(Producto.objects.all()[:5])  # Primeros 5 productos
        clientes_con_direccion = Cliente.objects.filter(direcciones__isnull=False).distinct()
        
        if productos and clientes_con_direccion.exists():
            cliente = clientes_con_direccion.first()
            direccion = cliente.direcciones.first()
            
            pedido_data = {
                'cliente': cliente,
                'direccion_entrega': direccion,
                'metodo_pago': 'efectivo',
                'costo_delivery': 8.00,
                'notas_cliente': 'Por favor tocar el timbre dos veces'
            }
            
            pedido = PedidoOnline.objects.create(**pedido_data)
            
            # Agregar productos al pedido
            for i, producto in enumerate(productos[:3]):
                DetallePedidoOnline.objects.create(
                    pedido=pedido,
                    producto=producto,
                    cantidad=i + 1,
                    precio_unitario=producto.precio_venta
                )
            
            # Recalcular totales
            pedido.calcular_totales()
            pedido.save()
            
            self.stdout.write(f'Pedido {pedido.numero_pedido} creado con {pedido.items.count()} productos')
        
        self.stdout.write(
            self.style.SUCCESS('Datos de ejemplo cargados exitosamente!')
        )