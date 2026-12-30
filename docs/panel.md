# Emisiones y confirmación de hitos

Entra al [panel de Micelio](https://micelio-alpha-docere.vercel.app/admin) con la clave del equipo. Busca por nombre, fecha o actividad y filtra por origen y estado. Actualizar vuelve a consultar los registros. Las claves configuradas de los conectores indican configuración. La disponibilidad del directorio de Trama y los estados de cada red se consultan por separado.

## Piloto de Di Crème

1. En el [perfil de Trama](https://alpha-ferias-navidad.vercel.app/?p=dicreme), abre Trayectoria → Historia y QR. La [constancia](https://micelio-alpha-docere.vercel.app/hito?ref=dicreme&reel=DhiQqdMyJr4) comprueba la firma y consulta Stellar Testnet. Si está activa puedes descargar una historia de 1080 × 1920 y un QR público.
2. Para pedir una respuesta busca Di Crème en el panel y elige **Crear enlace privado**. Copia el enlace antes de cambiar de vista. Compártelo solo con el contacto acordado por un canal conocido. No lo incluyas en historias ni QR.
3. El negocio puede confirmar, solicitar una corrección con nota privada o rechazar. Abrir el enlace no lo consume. Tiene 48 horas de vigencia y una respuesta. Con **Actualizar** puedes consultar la decisión, cancelar un enlace pendiente o reemplazarlo.
4. La confirmación acredita una respuesta de quien tenía el enlace. La representación es declarada, sin verificación independiente de identidad. El registro de Alpha Docere y la respuesta son distintos. La respuesta se guarda en Firestore, fuera de las redes de prueba.
5. Una corrección o rechazo suspende la consulta en Micelio. Revisa la nota con el negocio. Gestiona aparte cualquier retiro en Instagram y Trama. Conserva la versión firmada y acuerda un nuevo hito si corresponde. Una imagen ya descargada no cambia al actualizar el estado.

## Implementación y pruebas

El cliente envía POST JSON a /api/panel. El equipo usa autorización Bearer para list, network, fuji, invite y cancel. Las acciones open y reply reciben un identificador y un secreto de un solo uso desde el fragmento del enlace. La acción qr genera el enlace público. Nunca publiques tokens ni notas.

Firestore conserva la huella del secreto mientras la invitación está vigente. Cada cambio de versión y su registro en decisions se escriben en la misma transacción. La fuente de Trama debe coincidir con la versión firmada en el momento de la consulta.

- Ejecuta `node --test lab/reviews.test.js` para verificar las decisiones, caducidad y reemplazo.
- Ejecuta `node lab/qa-emulator.cjs` para comprobar respuestas simultáneas y el recorrido de Trama con Firestore aislado.
- Para probar como contacto usa un hito ficticio en un entorno de ensayo. Comprueba que abrir dos veces sea posible y que la segunda respuesta falle. Verifica que una corrección suspenda la consulta pública y que la nota solo aparezca en el panel.

## Avalanche Fuji

[Recibo de laboratorio](fuji.json) · [Transacción](https://testnet.snowtrace.io/tx/0xfd84595adcd7222ad0b0429e8496eb81e5354dfd89fc378c694b7449ad7a2faf)

Contrato de prueba independiente con una huella sintética en la cadena 43113. El panel consulta la red, el recibo y el estado del contrato en modo de lectura. Esta emisión no corresponde a un negocio, no acuña NFT y no modifica Stellar. No se necesita una clave privada para consultarla.
