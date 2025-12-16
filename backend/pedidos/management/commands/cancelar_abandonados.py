"""
Comando de Django Management para cancelar pedidos abandonados

Uso:
    python manage.py cancelar_abandonados
    python manage.py cancelar_abandonados --horas 2
    python manage.py cancelar_abandonados --dry-run
"""

from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from pedidos.models import PedidoOnline, SeguimientoPedido


class Command(BaseCommand):
    help = 'Cancela pedidos pendientes que no se completaron en el tiempo especificado'

    def add_arguments(self, parser):
        parser.add_argument(
            '--horas',
            type=int,
            default=1,
            help='Número de horas después de las cuales se considera abandonado (default: 1)'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Solo mostrar qué se haría, sin cancelar pedidos'
        )

    def handle(self, *args, **options):
        horas = options['horas']
        dry_run = options['dry_run']
        
        self.stdout.write("=" * 80)
        self.stdout.write(self.style.SUCCESS("🧹 CANCELADOR DE PEDIDOS ABANDONADOS"))
        self.stdout.write("=" * 80)
        
        if dry_run:
            self.stdout.write(self.style.WARNING("⚠️  MODO DRY-RUN: No se realizarán cambios\n"))
        
        # Calcular fecha límite
        fecha_limite = timezone.now() - timedelta(hours=horas)
        
        # Buscar pedidos abandonados
        pedidos_abandonados = PedidoOnline.objects.filter(
            estado_pago='pendiente',
            metodo_pago__in=['flow', 'mercadopago'],
            pagado=False,
            fecha_pedido__lt=fecha_limite
        ).exclude(
            estado='cancelado'
        ).order_by('fecha_pedido')
        
        total = pedidos_abandonados.count()
        
        self.stdout.write(f"📋 Buscando pedidos pendientes de más de {horas} hora(s)...")
        self.stdout.write(f"   Fecha límite: {fecha_limite.strftime('%Y-%m-%d %H:%M:%S')}")
        self.stdout.write(f"   Encontrados: {total} pedidos\n")
        
        if total == 0:
            self.stdout.write(self.style.SUCCESS("✅ No hay pedidos abandonados para cancelar"))
            return
        
        # Estadísticas
        stats = {
            'total': total,
            'cancelados': 0,
            'flow': 0,
            'mercadopago': 0,
            'errores': 0
        }
        
        # Procesar cada pedido
        for pedido in pedidos_abandonados:
            tiempo_transcurrido = timezone.now() - pedido.fecha_pedido
            horas_transcurridas = int(tiempo_transcurrido.total_seconds() / 3600)
            minutos_transcurridos = int((tiempo_transcurrido.total_seconds() % 3600) / 60)
            
            self.stdout.write(f"\n{'─' * 80}")
            self.stdout.write(f"📦 Pedido #{pedido.id} - {pedido.numero_pedido}")
            self.stdout.write(f"   Cliente: {pedido.cliente.nombre} ({pedido.cliente.email})")
            self.stdout.write(f"   Fecha: {pedido.fecha_pedido.strftime('%Y-%m-%d %H:%M:%S')}")
            self.stdout.write(f"   Tiempo: {horas_transcurridas}h {minutos_transcurridos}m")
            self.stdout.write(f"   Total: ${pedido.total}")
            self.stdout.write(f"   Método: {pedido.metodo_pago}")
            
            try:
                if not dry_run:
                    estado_anterior = pedido.estado
                    
                    # Cancelar el pedido
                    pedido.estado = 'cancelado'
                    pedido.estado_pago = 'cancelado'
                    pedido.save()
                    
                    # Crear seguimiento
                    SeguimientoPedido.objects.create(
                        pedido=pedido,
                        estado_anterior=estado_anterior,
                        estado_nuevo='cancelado',
                        notas=f"❌ Pedido cancelado automáticamente por abandono.\n"
                              f"Tiempo sin completar: {horas_transcurridas}h {minutos_transcurridos}m\n"
                              f"Método de pago: {pedido.metodo_pago}\n"
                              f"El usuario inició el proceso de pago pero no lo completó."
                    )
                    
                    self.stdout.write(self.style.ERROR("   ❌ CANCELADO"))
                    stats['cancelados'] += 1
                    
                    if pedido.metodo_pago == 'flow':
                        stats['flow'] += 1
                    elif pedido.metodo_pago == 'mercadopago':
                        stats['mercadopago'] += 1
                else:
                    self.stdout.write(self.style.WARNING("   ⚠️  SERÍA CANCELADO"))
                    stats['cancelados'] += 1
                    
            except Exception as e:
                self.stdout.write(self.style.ERROR(f"   ❌ ERROR: {str(e)}"))
                stats['errores'] += 1
        
        # Resumen
        self.stdout.write(f"\n{'═' * 80}")
        self.stdout.write(self.style.SUCCESS("📊 RESUMEN"))
        self.stdout.write(f"{'═' * 80}")
        self.stdout.write(f"Total encontrados:     {stats['total']}")
        self.stdout.write(f"Cancelados:           {stats['cancelados']} {'(dry-run)' if dry_run else ''}")
        self.stdout.write(f"  • Flow:             {stats['flow']}")
        self.stdout.write(f"  • MercadoPago:      {stats['mercadopago']}")
        self.stdout.write(f"Errores:              {stats['errores']}")
        self.stdout.write(f"{'═' * 80}")
        
        if dry_run and stats['cancelados'] > 0:
            self.stdout.write(self.style.WARNING(
                f"\n💡 Ejecuta sin --dry-run para cancelar los {stats['cancelados']} pedidos"
            ))
        elif stats['cancelados'] > 0:
            self.stdout.write(self.style.SUCCESS(
                f"\n✅ Se cancelaron {stats['cancelados']} pedidos abandonados"
            ))
