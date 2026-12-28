# Decisión de almacenamiento de Micelio

Para la siguiente etapa se elige Cloud Firestore de Firebase. Mientras el piloto sea ficticio y con pocas ediciones se mantienen los dos objetos privados de Vercel Blob. Hoy se carga el conjunto completo y se usa la versión del objeto al guardar. Dos ediciones independientes del mismo archivo pueden competir. Antes de operar con varios equipos simultáneamente conviene pasar a actualizaciones por documento.

La aplicación cliente seguirá consumiendo la API de Micelio. El ensayo local en lab/firestore-plan.js separa eventos de participaciones y autorizaciones, y cuentas de catálogo, empresas y aportes. Usa identificadores estables y conserva el orden. Ningún documento interno debe servirse directamente desde el navegador. El perfil público se construye únicamente desde los campos autorizados.

## Ensayo

Ejecutar `node --test lab/firestore-plan.test.js`. Se simulan diez jornadas con cien aportes cada una. Se verifican la igualdad de las estructuras reconstruidas, la detección de faltantes y la protección ante identificadores duplicados. No prueba el SDK, permisos de Firebase, capacidad, concurrencia ni costos.

## Antes del cambio

- Vincular un proyecto de pruebas distinto de producción y verificar permisos de servicio y denegación del acceso directo del cliente.
- Probar el adaptador real con el emulador. Separar historiales de crecimiento continuo para mantener documentos bajo el [límite de Firestore](https://firebase.google.com/docs/firestore/quotas). Verificar [transacciones](https://firebase.google.com/docs/firestore/manage-data/transactions) de emisión, revocación y movimientos de ficha.
- Medir lecturas y escrituras de las consultas por evento, trayectoria y folio. Evitar trasladar el recorrido completo de los dos archivos a cada solicitud.
- Antes del corte, pausar escrituras, conservar una copia privada y comparar recuentos, consentimientos y vigencia de folios. Si hay discrepancias mantener Blob activo. Reabrir escrituras solo en el origen validado. No volver a una copia desactualizada una vez aceptadas escrituras nuevas.
- La migración no resuelve las reglas pendientes sobre emisión en prácticas ni solicitudes de corrección.
