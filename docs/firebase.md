# Micelio · operación con Firebase

El proyecto micelio-alphadocere usa Firestore en Santiago, base (default), con protección contra eliminación. El documento micelio/piloto-v1 contiene el estado y los contadores. Las colecciones subordinadas separan eventos, asistentes, perfiles, cuentas, catálogos y folios. El conjunto empezó con cero eventos y cero operadores, sin migrar registros antiguos. Los enlaces de la instalación anterior pueden tener una firma válida con vigencia sin comprobar.

El servidor de Vercel usa OIDC y una identidad de Google limitada al proyecto micelio-alpha-docere en producción. Las reglas deniegan a clientes directos. No guardar llaves de servicio en el repositorio. La aplicación ya no depende de Blob ni lee datos históricos. El almacén de origen sigue desconectado y su eliminación física requiere confirmación interactiva del propietario en Vercel.

## Operación

La API de nube usa exclusivamente Firestore. MICELIO_FIREBASE_PROJECT y MICELIO_DATASET toman los valores del proyecto y conjunto anteriores por defecto. MICELIO_WRITES_PAUSED=1 detiene escrituras del servidor. No ejecutar inicialización de nuevo. El comando de inicialización solo acepta empty y demo, y demo solo funciona en el emulador. El servidor SQLite de desarrollo se mantiene separado de la nube.

Antes de publicar, ejecutar node --test lab/*.test.js, node lab/qa-emulator.cjs, node --test lab/landing.cjs y node build.mjs desde el proyecto. El emulador usa Java y el JAR indicados por TRAMA_FIRESTORE_JAVA y TRAMA_FIRESTORE_JAR. Requiere navidad como repositorio hermano. Las pruebas de navegador requieren Playwright y Chrome.

## Evidencia del cambio

La validación posterior al corte dio 39 pruebas de Micelio, ocho con Firestore emulado y una prueba de portada en dos tamaños. Las lecturas de producción devolvieron 200 en portada, panel, Swagger, OpenAPI, eventos, solicitudes directas y solicitudes desde Trama. La integración sin clave respondió 401 en Trama y 403 en Micelio. Un folio inventado devolvió desconocida y una prueba incompleta devolvió valid=false. La lectura de Trama conservó sus siete fichas.

El ensayo de Stellar fue independiente del directorio y los diplomas cotidianos. Se usaron dos cuentas de ensayo, una para cargar el WASM y otra para desplegar y emitir. [Recibo](testnet-pilot.json). Solo se registró una huella sintética en el contrato. Se comprobó active=true en los ledgers 6528030 y 6528071. Para repetir la lectura sin firmar ni emitir, ejecutar node lab/contracts/check-pilot.mjs tras instalar las dependencias de laboratorio. La red puede reiniciarse o caducar sus datos. Avalanche queda en local.

## Próximo control

Ejecutar la [pauta de aceptación](Prueba-1.0.md) antes de declarar 1.0. Validar una emisión completa en un entorno separado, comprobar la recuperación de copias de Firestore, confirmar el alcance de los datos personales y revisar los permisos del equipo. No usar un conjunto vacío para recuperar un incidente después de iniciar la operación.
