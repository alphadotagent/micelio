> **Informe anterior al corte.** La producción ya usa Firebase con datos nuevos. El puente autenticado respondió 200 y se emitió una huella sintética en Stellar Testnet. La indicación anterior de importar Blob queda descartada. Consulta el [estado vigente](firebase.md) y la [pauta de aceptación](Prueba-1.0.md).

# Trama y Micelio · evaluación para 1.0

**Decisión · mantener en piloto.** La batería final pasó en local. La integración autenticada falló dos veces en producción. El objetivo 1.0 se refiere al flujo integrado. No se modificaron la versión de Trama 2.0 ni la de Micelio 0.1.0.

## 01 · Evidencia y alcance

| Batería | Pasaron | Qué se comprobó |
|---|---:|---|
| Trama | 55 | Permisos, invitaciones de 48 h, privacidad, visitas, ferias, IA por JSON, libreta, copias y recuperación |
| Trama con Firestore | 4 | Reglas, importación, JPEG fragmentado, QR, noticias, Instagram, personas y eliminación de hub |
| Interfaz móvil | 5 | Búsqueda, marcador, ruleta, memorice, PNG, Reel y recuperación visual de un error de Micelio |
| Micelio | 39 | Roles, medallas, empresas, delegaciones, emisión, revocación, perfiles, solicitudes y aislamiento |
| Micelio con Firestore | 8 | Transacciones, permisos, concurrencia, migración sintética de 1.000 aportes y conexión con Trama |
| Contratos de laboratorio | 2 | EVM local y Soroban local con huellas de constancias ficticias |
| Total | 113 | Sin fallos ni omisiones en las ejecuciones finales locales |

Los 80 casos tipográficos de Reels se ejecutaron aparte. Chrome exportó y decodificó un MP4 vertical de 1080 × 1920 de 6.364.911 bytes. El primer intento sin marcar la autorización no produjo descarga. La prueba final verifica tanto el bloqueo como la exportación con datos ficticios.

**Producción · dos rondas de lectura coincidentes.** Directorio público 200 con siete fichas, libreta del equipo 200, portada de Micelio 200. Sin clave, Trama respondió 401 en /api/micelio y Micelio 403 en /api/requests. Con clave de equipo, GET /api/micelio respondió 503 en ambas rondas. No se escribieron solicitudes reales.

**Límites.** La batería mide casos concretos. Quedan sin comprobar en vivo el envío y la emisión, la geocodificación externa, los servicios de Instagram, WhatsApp y YouTube, las propuestas de una IA externa, Safari en iPhone, la carga sostenida y la recuperación del origen completo de Blob. La prueba de mapa usó coordenadas locales. La de QR verificó el PNG. El test del memorice cubrió inicio, intento y reinicio.

## 02 · UML de clases del dominio

```mermaid
classDiagram
direction TB
class Pista {
  id
  businessId
}
class Negocio {
  id
  nombre
  permisos
  feriaActual
}
class Lugar {
  id
  tipo
  fin
  archivado
}
class Interaccion {
  fecha
  tipo
  miembros
}
class Evento {
  id
  origen
  fecha
}
class Participacion {
  ref
  rol
  confirmada
}
class Constancia {
  folio
  firma
}
Pista "0..*" --> "0..1" Negocio : vincula
Negocio "*" --> "*" Lugar : actual e historial
Interaccion "*" --> "1..*" Negocio : participantes
Negocio "1" ..> "*" Participacion : ref
Evento "1" *-- "*" Participacion
Participacion "1" --> "0..1" Constancia : vigente
```

Modelo conceptual. Trama conserva pistas y directorio por separado. Una pista puede convertirse en borrador privado. Una feria terminada sale de las visitas activas y se conserva su referencia histórica. La publicación del negocio y los permisos de cada canal se revisan por separado.

La integración envía únicamente ref, title, name, date y work. Micelio registra la actividad observada. La constancia acredita una participación según el emisor. La calidad del negocio y su identidad legal quedan fuera del alcance. Los teléfonos y las notas internas no forman parte del intercambio.

## 03 · UML de secuencia de la integración

```mermaid
sequenceDiagram
    actor E as Equipo
    participant T as Trama
    participant P as API Trama
    participant M as Micelio
    participant F as Firestore local
    E->>T: Validar en Micelio
    T->>P: POST /api/micelio
    P->>M: POST /api/requests (5 campos)
    M->>F: Crear o recuperar participación
    F-->>M: Registro
    M-->>P: Pendiente
    P-->>T: Estado
    E->>M: Confirmar y emitir en administración
    M->>F: Guardar constancia firmada
    T->>P: Consultar estado
    P->>M: GET /api/requests
    alt Flujo local verificado
        M-->>P: Emitida y enlace
        P-->>T: Filtrar por referencia
        E->>M: POST /api/verify
        M-->>E: Firma válida y folio vigente
    else Lectura de producción
        M-->>P: Error de servicio
        P-->>T: HTTP 503 observado
    end
```

En local el transporte entre los dos manejadores se sustituyó en memoria. Se ejecutaron el proxy, las rutas de Micelio, Firestore emulado y la firma con claves efímeras. Se probó el reintento sin duplicación, el conflicto por datos diferentes y la denegación de emisión previa a la confirmación. La pantalla de reintento se probó por separado con respuestas simuladas.

## 04 · UML de estados y contratos experimentales

```mermaid
stateDiagram-v2
    [*] --> Pendiente : solicitud
    Pendiente --> Confirmada : asistencia verificada
    Confirmada --> Emitida : firma de Micelio
    Emitida --> Vigente : verificación positiva
    Emitida --> EnRevision : corrección solicitada
    Vigente --> Revocada : retiro
    Vigente --> EnRevision : corrección solicitada
    EnRevision --> Revocada : retirar folio
    Revocada --> [*]
```

Los estados resumen distintas consultas de Micelio. La solicitud de Trama y la verificación pública exponen vocabularios diferentes. Una firma válida con folio desconocido no acredita vigencia. El perfil público y los permisos de Trama son independientes de la constancia.

**Avalanche.** Micelio.sol se compiló con Solidity 0.8.30. EthereumJS ejecutó creación, consulta, emisión, rechazo de otro emisor, duplicado, revocación y bloqueo de reemisión. La EVM usó el identificador 43113 de Fuji. No se ejecutó un nodo AvalancheGo ni se transmitieron transacciones.

**Stellar.** Micelio.wat se compiló a WASM y se ejecutó en soroban-env-host mediante Soroscope. La configuración pública de Testnet corresponde al protocolo 30 y ledger 6527617. Se comprobaron longitud de 32 bytes, autorización solicitada para la cuenta fuente, consulta, emisión, duplicado, retiro y bloqueo de reemisión. El simulador registra la autorización solicitada. Queda pendiente comprobar firmas de cartera, caducidad de entradas y permisos en red.

Ambas pruebas usan huellas SHA-256 de constancias sintéticas generadas con el código de Micelio. Cada ejecución usa claves nuevas. No hay NFT, sincronización automática, fondos ni contratos publicados. El registro de Micelio conserva la autoridad sobre la vigencia. Antes de un piloto público hay que definir qué ocurre ante una corrección, un retiro o una huella vinculable.

## 05 · Condiciones para aprobar la versión

**Bloqueo de producción.** En el proyecto de Micelio se observaron las variables de integración y de Blob. No aparecieron MICELIO_STORAGE, MICELIO_FIREBASE_PROJECT ni MICELIO_DATASET. El código local toma Blob por defecto. El registro disponible solo informa “Micelio Error”. No se puede atribuir la caída con certeza a una suspensión, a credenciales ni a una dependencia concreta.

**Corrección local.** Se difirió la carga de @vercel/blob hasta la apertura del adaptador antiguo. Firestore pudo arrancar en el emulador. El paquete de Blob sigue ausente del manifiesto. El exportador antiguo requiere preparar esa dependencia de forma aislada antes de intentar la lectura. No desplegar este árbol con el modo Blob por defecto.

1. Recuperar y conciliar la copia privada de Micelio, incluidos eventos, operadores, folios y revocaciones. Si el origen falla, detener el corte y conservar los datos. No activar una base vacía como sustituto.
2. En un entorno aislado de Micelio configurar Firestore, identidad, conjunto de datos y reglas. Verificar la compilación de Vercel, el inventario de origen y destino y una restauración independiente.
3. Probar en preproducción una solicitud sintética desde Trama. Confirmar asistencia, emitir, consultar por referencia y verificar el folio. Retirarlo y comprobar el estado de revocación. Mantener la separación de datos con Legacy.
4. Tras un corte autorizado, exigir respuesta 200 autenticada, 401 y 403 sin credenciales, y ausencia de pérdidas. Comprobar desde un teléfono real la experiencia de terreno y los canales externos.
5. Mantener los contratos fuera de la ruta de publicación hasta validar su utilidad. Si se incluyen en el alcance de lanzamiento, añadir pruebas en ambas redes de ensayo con cuentas dedicadas y límites de gasto.

**Referencias técnicas.** [Avalanche C-Chain y Fuji](https://build.avax.network/docs/primary-network) · [ABI del entorno Soroban](https://github.com/stellar/rs-soroban-env/blob/main/soroban-env-common/env.json) · [Código de Micelio](../src/cloud.js) · [Prueba del puente](../lab/trama.integration.js).

## 06 · Reproducción del laboratorio

Se usó Node 24.22.3, Chrome sin sesión, Playwright, Java 25 y el emulador de Firestore 1.23.0. Los repositorios navidad y micelio deben ser hermanos. Instala sus dependencias con los archivos de bloqueo respectivos. Los dos lanzadores aceptan TRAMA_FIRESTORE_JAVA y TRAMA_FIRESTORE_JAR con rutas absolutas. Solo utilizan identificadores demo y loopback.

```sh
cd navidad
node --test lab/*.test.js lab/libreta-browser.cjs tools/legacy-export/export.test.js
node lab/firestore-emulator.cjs
node --test lab/qa-ui.cjs
node lab/reel-browser.cjs

cd ../micelio
node --test lab/*.test.js
node lab/qa-emulator.cjs
cd lab/contracts
pnpm install --frozen-lockfile --ignore-scripts
node --test *.test.js
```

El directorio lab/contracts usa dependencias de desarrollo separadas. testnet.json contiene la configuración pública tomada con getLedgerEntries y getLatestLedger. Las pruebas se repiten sin contactar a ninguna cadena. El motor nativo de Soroscope debe estar disponible para la plataforma.

**Cómo leer los resultados.** El total se obtiene de los contadores de Node, incluidos los subtests de integración. Los 80 diseños tipográficos, las consultas de producción y la inspección de variables se registran por separado. Los logs corresponden a la ejecución final de cada batería. No son una medición porcentual de cobertura de código.
