# Micelio · Alpha Docere
**Piloto 0.2 · Memoria de actividades y diplomas verificables**

[Manifiesto](MANIFIESTO.md) · [Benchmark](docs/BENCHMARK.md) · [Ruta](docs/RUTA.md) · [Autoridad y entidades](docs/ENTIDADES.md)

[Administración](https://micelio-alpha-docere.vercel.app/admin) · [Verificador](https://micelio-alpha-docere.vercel.app/) · [Swagger UI](https://micelio-alpha-docere.vercel.app/swagger) · [OpenAPI](public/openapi.json)

[Piloto Instawards y resultados](docs/PILOTO.md) · [Decisiones y fuentes](docs/DECISIONES-PILOTO.md)

## Primera prueba

Solo datos ficticios. Abre Administración con la clave privada del piloto. Selecciona Jornada de innovación o crea una actividad, indica tipo de espacio, anfitrión y fecha. Agrega participantes, institución de origen, delegación, rol y aporte. Confirma individualmente solo después de revisar. Descarga el diploma desde Imprimir → Guardar PDF. La medalla es otra presentación de la misma participación. La constancia de actividad registra lo que realizó el equipo sin incluir la nómina.

Para verificar, abre el QR o enlace en el dominio oficial. Compara todos los datos con el PDF. Se firma la declaración y no el archivo PDF. El enlace contiene información legible codificada en su fragmento. Cualquiera con una copia puede consultarla. La vista pública procesa el fragmento en el navegador y descarga las claves públicas y envía el folio para consultar el estado. El endpoint de verificación sí recibe el contenido si la aplicación se lo envía. No hay búsqueda por nombre ni folio. El resultado no demuestra identidad física, vigencia o representación de un tercero.

## Trama como primer consumidor

Trama consume /api/requests. [Alpha Legacy](https://github.com/alphadotagent/alpha-legacy-app) utiliza /api/legacy para la revisión interna. Cada uno solo consulta sus propias solicitudes. El operador revisa, confirma y emite en Micelio. El enlace vuelve al cliente al actualizar. El alcance es una participación concreta, sin certificar calidad comercial ni representación institucional. Los formularios públicos nunca reciben secretos. Solo el servidor de Trama enviaría Authorization Bearer con MICELIO_TRAMA mediante HTTPS. En Swagger se pega la clave sin prefijo. Nunca compartir la de administración con otros servicios. Cada llamada de escritura modifica el piloto. Los identificadores de ejemplo se sustituyen por los devueltos al crear recursos.

| Operación bajo /api | Permisos | Resultado |
|---|---|---|
| POST /events | Integración o equipo | ID de evento privado |
| POST /participants | Integración en sus eventos o equipo | ID de participación |
| GET /events | Equipo | Historial privado con listas |
| POST /confirm | Equipo | Confirma una participación |
| POST /diplomas | Equipo | Registro firmado, enlace y QR para participación confirmada |
| POST /activities | Equipo | Constancia de actividad sin nómina |
| POST /verify | Público | Firma válida y datos o valid=false |

La solicitud combina actividad y participación. La referencia, fecha y título permiten reintentar el mismo envío sin duplicar. Antes de agregar clientes separar sus credenciales, ámbitos, cuotas e identificadores idempotentes. No reintentar altas a ciegas. Si hay conflicto revisar el estado antes de reenviar.

## Diseño y reproducción

- **Responsabilidad única.** src/core.js gestiona eventos y participación. sign.js firma, store.js persiste localmente, cloud.js adapta HTTP y firestore.js gestiona la persistencia en Firebase. verificador/check.mjs comprueba la firma con Web Crypto.
- **Extensión y sustitución.** registry recibe almacén, emisor y reloj. Los adaptadores comparten get, list y save. En nube se abre una instantánea por solicitud y se confirma con control de versión.
- **Interfaces pequeñas e inversión de dependencias.** El núcleo depende de capacidades inyectadas. El verificador funciona sin acceso de escritura ni clave privada. La política de entidades se prueba aparte.
- **Entornos independientes.** Node 24, npm ci y npm test. El entorno local usa npm start con archivo SQLite y clave local originales en private/. Un clon no puede emitir como el piloto. Para un emisor nuevo se requiere su propia pareja de claves, dominio verificador y configuración de enlaces. Fijar primero ese dominio en los adaptadores. Nunca sobrescribir claves públicas que respalden diplomas existentes.
- **Vercel.** Ejecutar node build.mjs desde la raíz. Publica solo public/ y funciones api/. Usar Firestore e identidad federada de producción. Conservar las variables sensibles MICELIO_ADMIN, MICELIO_TRAMA, MICELIO_LEGACY y MICELIO_CLOUD (clave Ed25519 PKCS8 DER en base64 correspondiente a verificador/cloud.json). verificador/key.json es la clave pública del piloto local. No desplegar por separado la subcarpeta verificador.
- **Límites.** La nube usa un único JSON privado para este volumen de prueba. La instancia local solo debe ejecutarse en un equipo de confianza. Falta gestión real de operadores, revocaciones, correcciones, recuperación de claves, protección contra abuso y validación institucional. Sin Privy, NFT ni contratos Stellar activos.

## Pruebas

18 pruebas del núcleo y mandatos. Piloto en producción probado con un evento y una facilitadora ficticios. Se comprobaron los permisos por perfil, la emisión condicionada, el QR mediante su enlace, las dos claves públicas, la interfaz móvil y las siete operaciones en Swagger. Pendiente prueba del QR impreso en terreno.

## Investigación Stellar

Repositorio público con código y ejemplos de prueba. Esta versión compara firmas Ed25519 fuera de cadena. No hay transacciones en Stellar ni contrato Soroban desplegado. El piloto permite probar el flujo de emisores y consumidores antes de evaluar Testnet.

## Revisión interna de Legacy

GET /api/legacy y POST /api/legacy usan el secreto dedicado LEGACY_REVIEW en ambos servidores. Acciones create, edit, confirm, issue y sent. Solo opera sobre participaciones de Legacy. En modificaciones enviar title, date, ref y version tomada de internal.version. La revisión requiere reviewer y basis. La emisión requiere approved=true y participación confirmada. El registro manual de envío requiere channel (WhatsApp, Correo u Otro). Al cambiar la versión hay que actualizar la ficha. No usar esa credencial en Swagger ni en el navegador. El endpoint general /api/requests mantiene los permisos de ingreso y lectura por integración.

## Piloto interno actualizado

[Guía del equipo](https://github.com/alphadotagent/alpha-legacy-app/blob/main/PILOTO-INTERNO.md). La ruta privada de Legacy distingue administración, operadores y respuestas por enlace. Los registros de operadores se mantienen en una colección privada separada. Se agregaron eventos, importación, asociación explícita de trayectorias, retiro y nueva emisión, impresión y corroboración personal. La representación institucional verificada sigue pendiente.

POST /api/verify admite proof o folio. Con folio solo devuelve status (vigente, revocada o desconocida). Con proof devuelve signatureValid, status, valid y record. Exigir signatureValid y estado vigente antes de aceptar un registro de nube. valid por compatibilidad también puede ser verdadero para una firma sin estado conocido. El enlace público distingue ambos estados. Sin conexión al registro no asumir vigencia.


## Pruebas actuales

[Pauta manual](docs/Prueba-1.0.md) · [Firebase](docs/firebase.md) · [Prueba única de Stellar Testnet](docs/testnet-pilot.json)
