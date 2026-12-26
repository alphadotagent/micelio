# Bitácora · Piloto 0

**26 de diciembre de 2026 · Estado propuesto, sin postulación enviada.**

## D01 · Resolver la vuelta a la institución

El [taller de Stellar Chile en Tellus](https://luma.com/ae4id9ch) describe el check-in con Passport y una sesión sobre el camino a Instawards. Nuestro punto de partida es posterior. Una participante que facilitó una actividad necesita poder demostrar su aporte específico al volver a su institución. No asumimos integración con Passport ni que Passport carezca de otras funciones.

Decisión: separar asistencia, contribución y representación. El diploma solo afirma el hecho que el emisor revisó. Revisar si las sesiones de campo identifican otra necesidad principal.

## D02 · Comparar contra una solución que ya funciona

Una firma Ed25519 con clave pública confiable ya detecta alteraciones. El ensayo de Soroban investigaría un registro de emisión consultable por terceros. El identificador del contrato, la red y el emisor deben obtenerse por una vía confiable y fijarse antes de leer. Un enlace creado por el presentador no basta para establecer identidad. La versión inicial contrasta emisor, referencia y versión y no certifica cada byte del PDF.

Decisión: separar la red de pruebas de los registros operacionales. Documentar caducidad del almacenamiento y posibles reinicios de Testnet antes de prometer permanencia. Nunca usar datos reales ni derivados de ellos. Si el ensayo no aporta verificación independiente útil, documentarlo y detener la expansión.

## D03 · Pedir dos revisiones diferentes

[Stellar Barrio, entrevista de Tellus con Joaquín Farfán](https://blog.telluscoop.com/p/stellar-barrio-la-misi-n-de-que-stellar-sea-algo-cotidiano) describe acompañamiento de desarrolladores y problemas cotidianos en Santiago. Proponer una lectura crítica de diez minutos. Preguntar qué parte de la demostración podría repetir alguien sin nuestra aplicación y si conocen una institución dispuesta a probarla. No se presume patrocinio ni atribución de aprobación.

[Raven](https://github.com/stellar-experimental/stellar-raven) es un servidor MCP para consultar documentación y fuentes del ecosistema desde un asistente compatible. Su acceso requiere autenticación. No se conectó para este ensayo. Usarlo si está disponible para contrastar fuentes y versiones. No enviar llaves ni expedientes.

Pregunta reproducible para Raven:

> Quiero contrastar una única constancia ficticia con un contrato Soroban en Testnet. ¿Qué ejemplos oficiales actuales cubren autorización del emisor, lectura independiente, duplicados y expiración del estado? Devuelve enlace, versión, limitación y prueba negativa por caso. Distingue documentación oficial de opiniones comunitarias. No ejecutes ni envíes transacciones.

## D04 · Separar la línea de base del trabajo solicitado

Las [reglas oficiales de Instawards](https://stellar.gitbook.io/scf-handbook/scf-awards/instawards/official-rules) describen participación en el capítulo local y trabajo acotado acordado de antemano. Validar con el Chapter Lead la vía disponible, elegibilidad, entregables y monto antes de fijar fechas. Stellar Barrio y Raven no reemplazan ese proceso. No atribuir financiación a desarrollos previos.

Pregunta para el capítulo: ¿consideran suficiente como hito nuevo un contrato de emisión única en Testnet y su comprobación independiente sin wallet, comparados con la firma local existente? ¿Qué evidencia de uso esperan?

## Plantilla para la próxima decisión

Fecha y responsable · Pregunta · Alternativas · Elección y coste · Prueba realizada · Enlace a commit o evidencia · Limitación · Condición para revisar. Crear una entrada nueva si cambia la decisión y conservar la anterior.
