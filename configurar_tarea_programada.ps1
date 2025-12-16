# Script para Configurar Tarea Programada en Windows
# Cancela pedidos abandonados automáticamente cada hora
#
# INSTRUCCIONES:
# 1. Abre PowerShell como Administrador
# 2. Navega a la carpeta: cd C:\Users\anali\Desktop\elpinon
# 3. Ejecuta: .\configurar_tarea_programada.ps1
#
# Para verificar que se creó:
# - Abre "Programador de tareas" (Task Scheduler)
# - Busca "CancelarPedidosAbandonados"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Configurador de Tarea Programada" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Verificar que se ejecuta como Administrador
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "❌ ERROR: Debes ejecutar PowerShell como Administrador" -ForegroundColor Red
    Write-Host "`nPasos:" -ForegroundColor Yellow
    Write-Host "1. Cierra esta ventana" -ForegroundColor Yellow
    Write-Host "2. Haz clic derecho en PowerShell" -ForegroundColor Yellow
    Write-Host "3. Selecciona 'Ejecutar como administrador'" -ForegroundColor Yellow
    Write-Host "4. Vuelve a ejecutar este script`n" -ForegroundColor Yellow
    pause
    exit
}

# Configuración
$pythonPath = "python"
$workingDir = "C:\Users\anali\Desktop\elpinon\backend"
$taskName = "CancelarPedidosAbandonados"
$description = "Cancela automáticamente pedidos pendientes que no se completaron (cada hora)"

Write-Host "📋 Configuración:" -ForegroundColor Green
Write-Host "   Nombre: $taskName" -ForegroundColor White
Write-Host "   Directorio: $workingDir" -ForegroundColor White
Write-Host "   Frecuencia: Cada 1 hora" -ForegroundColor White
Write-Host "   Comando: python manage.py cancelar_abandonados`n" -ForegroundColor White

# Verificar que el directorio existe
if (-not (Test-Path $workingDir)) {
    Write-Host "❌ ERROR: No se encuentra el directorio:" -ForegroundColor Red
    Write-Host "   $workingDir`n" -ForegroundColor Red
    Write-Host "Por favor edita el script y corrige la ruta en la línea 26`n" -ForegroundColor Yellow
    pause
    exit
}

# Verificar que manage.py existe
$managePath = Join-Path $workingDir "manage.py"
if (-not (Test-Path $managePath)) {
    Write-Host "❌ ERROR: No se encuentra manage.py en:" -ForegroundColor Red
    Write-Host "   $managePath`n" -ForegroundColor Red
    pause
    exit
}

# Verificar que Python está instalado
try {
    $pythonVersion = & $pythonPath --version 2>&1
    Write-Host "✅ Python encontrado: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ ERROR: Python no está instalado o no está en PATH" -ForegroundColor Red
    Write-Host "   Instala Python desde https://www.python.org/downloads/`n" -ForegroundColor Yellow
    pause
    exit
}

Write-Host "`n¿Deseas continuar con la configuración? (S/N): " -ForegroundColor Yellow -NoNewline
$respuesta = Read-Host

if ($respuesta -ne "S" -and $respuesta -ne "s") {
    Write-Host "`nCancelado por el usuario." -ForegroundColor Yellow
    exit
}

Write-Host "`n🔧 Creando tarea programada..." -ForegroundColor Cyan

try {
    # Eliminar tarea si ya existe
    $existingTask = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    if ($existingTask) {
        Write-Host "⚠️  La tarea ya existe. Eliminando versión anterior..." -ForegroundColor Yellow
        Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
    }

    # Crear acción (comando a ejecutar)
    $action = New-ScheduledTaskAction `
        -Execute $pythonPath `
        -Argument "manage.py cancelar_abandonados" `
        -WorkingDirectory $workingDir

    # Crear trigger (cada 1 hora, indefinidamente)
    $trigger = New-ScheduledTaskTrigger `
        -Once `
        -At (Get-Date).AddMinutes(5) `
        -RepetitionInterval (New-TimeSpan -Hours 1) `
        -RepetitionDuration ([TimeSpan]::MaxValue)

    # Configuración adicional
    $settings = New-ScheduledTaskSettingsSet `
        -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries `
        -StartWhenAvailable `
        -RunOnlyIfNetworkAvailable `
        -MultipleInstances IgnoreNew

    # Registrar la tarea
    Register-ScheduledTask `
        -TaskName $taskName `
        -Action $action `
        -Trigger $trigger `
        -Settings $settings `
        -Description $description `
        -User $env:USERNAME `
        -RunLevel Highest

    Write-Host "`n✅ ¡Tarea programada creada exitosamente!" -ForegroundColor Green
    Write-Host "`n📋 Detalles de la tarea:" -ForegroundColor Cyan
    Write-Host "   Nombre: $taskName" -ForegroundColor White
    Write-Host "   Primera ejecución: En 5 minutos" -ForegroundColor White
    Write-Host "   Repetición: Cada 1 hora, indefinidamente" -ForegroundColor White
    Write-Host "   Estado: Habilitada" -ForegroundColor White

    Write-Host "`n💡 Próximos pasos:" -ForegroundColor Yellow
    Write-Host "   1. Abre 'Programador de tareas' (Task Scheduler)" -ForegroundColor White
    Write-Host "   2. Busca 'CancelarPedidosAbandonados'" -ForegroundColor White
    Write-Host "   3. Haz clic derecho → 'Ejecutar' para probar ahora" -ForegroundColor White
    Write-Host "   4. Revisa la pestaña 'Historial' para ver ejecuciones" -ForegroundColor White

    Write-Host "`n📊 Para verificar que funciona:" -ForegroundColor Yellow
    Write-Host "   cd $workingDir" -ForegroundColor White
    Write-Host "   python manage.py cancelar_abandonados --dry-run" -ForegroundColor White

    Write-Host "`n🔄 Para deshabilitar/eliminar:" -ForegroundColor Yellow
    Write-Host "   - Programador de tareas → CancelarPedidosAbandonados → Deshabilitar/Eliminar" -ForegroundColor White
    Write-Host "   O ejecuta: Unregister-ScheduledTask -TaskName '$taskName' -Confirm:`$false" -ForegroundColor White

    Write-Host "`n✅ Configuración completada." -ForegroundColor Green

} catch {
    Write-Host "`n❌ ERROR al crear la tarea:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host "`nIntenta crear la tarea manualmente:" -ForegroundColor Yellow
    Write-Host "1. Abre 'Programador de tareas'" -ForegroundColor White
    Write-Host "2. Crear tarea básica → Nombre: $taskName" -ForegroundColor White
    Write-Host "3. Desencadenador: Diariamente, Repetir cada 1 hora" -ForegroundColor White
    Write-Host "4. Acción: Iniciar programa" -ForegroundColor White
    Write-Host "   - Programa: python" -ForegroundColor White
    Write-Host "   - Argumentos: manage.py cancelar_abandonados" -ForegroundColor White
    Write-Host "   - Iniciar en: $workingDir`n" -ForegroundColor White
}

Write-Host "`nPresiona Enter para salir..." -ForegroundColor Gray
Read-Host
