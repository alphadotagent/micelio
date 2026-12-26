# Alpha Legacy × Micelio · Piloto 0

**Pregunta para una institución receptora.** Una delegada vuelve a su universidad y presenta una constancia de que facilitó un taller. ¿Puede la coordinación comprobar el aporte exacto que respaldó el emisor, incluso si cambia la web?

**Estado al 26 de diciembre de 2026.** Ensayo técnico reproducido. Pendientes una prueba con personas externas y el acuerdo del sprint. No hay adjudicación confirmada. [Decisiones y fuentes](DECISIONES-PILOTO.md).

## Lo que ya existe y queda fuera de la solicitud

[Legacy](https://github.com/alphadotagent/alpha-legacy-app) y Trama envían solicitudes separadas a Micelio. Un administrador confirma y emite. Existe una [consulta pública](https://micelio-alpha-docere.vercel.app/) para constancias Ed25519 y una [API](https://micelio-alpha-docere.vercel.app/swagger). El sitio entrega la clave pública. Un tercero que obtuvo esa clave por un canal confiable puede comprobar la firma localmente. Todavía debe saber qué clave pertenece a Alpha Docere.

## Repetir el ensayo

En la raíz del repositorio con Node 24, sin instalar dependencias, sin credenciales ni red para las primeras dos órdenes. La tercera consulta exclusivamente el [RPC de Testnet](https://developers.stellar.org/docs/data/apis/rpc/providers).

```sh
node --test lab/*.test.js
node lab/piloto.mjs
node lab/piloto.mjs --testnet
```

El ensayo genera una clave efímera y una actividad ficticia en memoria. Cierra la base antes de verificar. No utiliza las claves del piloto publicado. El lector y el emisor se simulan en el mismo proceso.

| Comprobación | Resultado observado |
|---|---|
| Suite de regresión | 14/14 correctas |
| Emitir antes de confirmar | Rechazado |
| Repetir emisión confirmada | Misma constancia |
| Verificar tras cerrar el registro | Aporte legible y grupo privado excluido |
| Cambiar el aporte o la clave de comprobación | Ambas pruebas rechazadas |
| getNetwork y getLatestLedger | Testnet, protocolo 30, ledger 6448319 |

Observación RPC de 2026-12-26 06:07:38 UTC. Identificador del ledger consultado: `5eb49e3560eb66ab5b1c1567f3f7d021bc696dd990e356325010315f0683f9e7`. Cambiará en cada ejecución. Es evidencia de conectividad, no un ID de emisión. Ninguna transacción enviada.

## Próxima prueba en terreno · 20 minutos

Invitar a una coordinación receptora y a una persona de otra organización. Usar solo el diploma ficticio. Entregar a cada una el original y una copia con otro rol, con el mismo QR. Alternar el orden. Pedir que decidan cuál aceptarían y qué dato les falta. Dejar que comparen los campos sin ayuda. La firma del enlace original seguirá siendo válida incluso si se altera el PDF. Este caso difiere del cambio del contenido firmado ensayado en el script.

| Sesión anónima | ¿Detectó el rol distinto? | Tiempo | ¿Pediría confirmación adicional? | Dato faltante |
|---|---|---|---|---|
| A | Pendiente | — | — | — |
| B | Pendiente | — | — | — |

Si alguna persona acepta la copia cambiada, mejorar primero la comparación visual. Si ambas necesitan un oficio de representación, registrar ese requisito antes de invertir en otra capa de firma. Dos sesiones orientan el diseño y no prueban adopción. No publicar nombres, enlaces privados ni material de participantes.

## Propuesta de sprint de 30 días

Día 1 desde el acuerdo de alcance con el programa. Estimación de 36 horas repartidas en bloques cortos. Un emisor, una referencia ficticia y una página. El [alcance original de Legacy](https://github.com/alphadotagent/alpha-legacy) sigue siendo la referencia del equipo. Este documento no modifica ningún compromiso aprobado.

| Días | Horas | Entrega | Criterio para continuar |
|---|---:|---|---|
| 1–7 | 12 | Fijar herramientas y versión, contrato Soroban mínimo, autorización, despliegue en Testnet | Guardar ID del contrato y transacción de emisión. Rechazar otro emisor y el mismo ID duplicado |
| 8–14 | 7 | Lector de una página sin cuenta ni wallet | Mostrar referencia, emisor y versión. Probar ausencia y discrepancia con datos controlados |
| 15–21 | 9 | Conectar el lector al contrato fijado y consultar por otra vía | Reproducir lectura por CLI o RPC sin usar el backend de Micelio. Ante caída, red errónea o registro ausente, nunca mostrar verificado |
| 22–26 | 5 | Repetir con otro lector y documentar diferencias frente a Ed25519 | Publicar pasos, commit, evidencia ficticia y demo breve. Describir qué confianza sigue siendo necesaria |
| 27–30 | 3 | Margen para incidencias y cierre | Registrar fallos abiertos y contrastar cada entrega con el alcance acordado |

Si falta despliegue al día 7, pedir revisión al capítulo, documentar bloqueo y priorizar contrato y lectura. Una maqueta no cuenta como emisión. No añadir segundo emisor, Mainnet, NFT, Privy, MCP propio, nóminas, interoperabilidad real ni cambios a la API de producción.

**Criterio de valor.** Con una referencia de contrato previamente autenticada, un tercero debe poder contrastar el registro aun sin nuestra página. Medir pasos, tiempo, errores, persistencia y dependencias frente a la firma local. Si el receptor solo necesita verificar un documento y ya confía en la clave, mantener Ed25519 como opción suficiente. Comprobar la emisión no prueba la asistencia o la autoridad institucional del firmante.
