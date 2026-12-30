# Hitos de difusión de Trama

1. En Trama abre Administración, busca el negocio y entra en Trayectoria. También puedes usar Historial del equipo. Pulsa Registrar interacción para crear un hito nuevo. Evita editar el primero para registrar el siguiente.
2. Selecciona Difusión, la fecha de publicación y un negocio. Activa Mostrar como hito, elige el perfil y escribe el título, por ejemplo «Hito 02 · Segunda visita». Pega el enlace HTTPS del nuevo Reel o publicación de Instagram. Confirma el permiso y guarda.
3. En el historial o en el perfil con sesión de equipo, selecciona Registrar hito en Stellar Testnet. Comprueba los permisos para firmar el contenido y confirma una vez.
4. Abre el perfil sin sesión. El distintivo enlaza a la constancia de Micelio. Compara el título, fecha, perfil y enlace. Abre el historial para consultar la operación en el explorador.

La fecha del hito describe la publicación que declara Alpha Docere. La transacción tiene su propia fecha y no demuestra por sí sola que Instagram haya publicado el material ese día. El archivo de video no está firmado. Solo la huella de la constancia firmada se pasa como dato de la llamada al contrato. La red también expone metadatos de la operación, como la cuenta emisora.

## Controles

Trama autentica al equipo en POST /api/micelio con action=hito. Micelio acepta solicitudes de su integración en POST /api/hitos y comprueba que el negocio y el Reel estén publicados en la cronología de Trama. Se firma una versión concreta con folio aleatorio. No se incluyen notas, teléfonos ni parámetros de seguimiento. Una combinación de negocio y código de Instagram identifica una sola constancia.

El verificador consulta GET /api/hitos?ref=ID&reel=CODIGO. Si el contenido público ya no coincide, se interrumpe la verificación. Retirar el hito de Trama desactiva su consulta pública en Micelio. No elimina por sí solo el registro previo de Testnet ni las copias que ya se hayan compartido.

Ante un retraso, usa Comprobar estado. Si el servicio detecta una emisión pendiente, verifica la huella antes de aceptar otra operación. Si permanece pendiente, revisa el hash de transacción en el explorador. No borres el registro de Firestore. Un estado desconocido, parcial o revocado no habilita la renovación.

Si Testnet se reinicia y desaparecen la cuenta, el contrato y la entrada, confirma el reinicio antes de pulsar Volver a registrar en Testnet desde el historial de Trama. Espera un bloque entre comprobaciones. Se registra la misma huella en un nuevo contrato conservando el historial y el enlace. Se usa Friendbot y se requiere que el servicio esté disponible. El control de la portada de administración de Micelio corresponde al piloto sintético independiente.

La renovación se probó con datos simulados. No provocar reinicios ni revocaciones sobre registros reales. No usar esta implementación en Mainnet. La cuenta de laboratorio se configura como secreto de servidor MICELIO_TESTNET_ISSUER y solo se utiliza con la red de pruebas.
