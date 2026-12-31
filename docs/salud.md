# Salud de Alpha Docere

Abre [Administración](https://micelio-alpha-docere.vercel.app/admin) con la clave habitual. En Salud del ecosistema, **Comprobar** revisa los servicios. El panel se actualiza cada dos minutos mientras la pestaña está visible. Las consultas pueden reutilizar resultados de los últimos 30 segundos en la misma instancia.

## Qué comprueba

- Trama consulta el directorio visible. El total incluye los distintos tipos de registros públicos.
- Micelio cuenta los hitos de Firestore. Es una consulta de disponibilidad y volumen.
- Alpha Legacy consulta la cartelera pública mediante su conexión a Micelio.
- Stellar Testnet comprueba el piloto de Micelio en modo de lectura. Avalanche Fuji consulta el contrato independiente y su recibo. Ninguna prueba renueva contratos ni emite credenciales.

Una respuesta sobre cinco segundos marca lentitud. La falta de respuesta dentro de 12,5 segundos o un estado de red inactivo merece revisión. Un límite HTTP 429 se identifica por separado. Los tiempos corresponden a la consulta desde Micelio.

## Alertas

La aplicación informa al alcanzar el 80 % del límite por origen o por instancia, al recibir solicitudes demasiado grandes, al saturarse o al registrar fallos repetidos. Las señales se agrupan por tipo durante cinco minutos por instancia. La última señal de cada aplicación se muestra durante una hora. Cada aviso guarda en Firestore el tipo y la hora. Si una aplicación está totalmente caída puede no enviar señal. Las comprobaciones activas se ejecutan al consultar el panel. No hay avisos externos ni un monitor independiente que pueda detectar una caída total de Micelio.

## Tráfico y consumo

El panel lee un corte del equipo Hobby, con cupos de los últimos 30 días. Avisa sobre el 80 % y cuando la lectura lleva más de 24 horas sin renovarse. La muestra de tráfico toma hasta cien registros por proyecto de la hora anterior. Resume contadores parciales de traffic_guard, sin guardar textos de solicitudes, secretos, direcciones IP o identificadores de visitantes.

Para renovar el corte, desde la raíz del repositorio con la CLI del equipo ya conectada y la clave local en private/admin.txt, ejecutar en PowerShell

```powershell
./lab/usage.ps1
```

La clave administrativa se envía solo al dominio fijo de Micelio. Las credenciales de la CLI permanecen en el equipo. Las lecturas y escrituras facturables de Firestore se revisan desde los enlaces de Firebase en el panel. Los totales de registros de aplicación no indican el costo.
