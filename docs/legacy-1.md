# Alpha Legacy · Ensayo de la versión 1.0

El [laboratorio de diplomas](https://micelio-alpha-docere.vercel.app/ensayo#yungay) reúne tres casos con participantes ficticios. El servidor consulta un registro cerrado de muestras en src/legacy-samples.json. La firma y el folio proceden de una ejecución aislada con un par de claves efímero, Firestore emulado y las rutas de Alpha Legacy y Micelio. Solo se conserva la clave pública de práctica. No hay datos de personas reales en ese archivo.

El verificador de práctica usa POST /api/verify con action igual a practice y ref igual a yungay, bulnes o jaibot. Acepta opcionalmente proof para cotejar la muestra. Una firma de práctica correcta devuelve signatureValid igual a true, status igual a simulacion y valid igual a false. No concede vigencia oficial, no representa un aval institucional y no escribe en Stellar o Avalanche. El QR identifica el caso. Compara el nombre, la actividad, la fecha, el rol, el aporte y el folio del papel con la consulta. No acredita por sí solo que un PDF permanezca intacto.

## Reproducción local

Con los repositorios micelio y alpha-legacy-app como carpetas hermanas, sus dependencias instaladas y el [emulador configurado](firebase.md), ejecuta en Micelio

```sh
node lab/qa-emulator.cjs --legacy-pilot
node --test lab/practice.test.js
```

La prueba sustituye el transporte entre ambas API por una llamada entre los mismos controladores dentro del proceso. La clave de emisión y las de acceso se generan al iniciar. El conjunto se crea bajo demo-micelio. La prueba comprueba el alta, el rechazo de la emisión prematura, la confirmación, el rechazo sin autorización, la emisión, la verificación, el rechazo de un rol alterado y la relectura. El resultado de repetir la prueba queda en private/practica y no reemplaza las muestras publicadas.

## Fuentes y límites

- AI Day Barrio Yungay, 11 de diciembre de 2026. [Reseña posterior de ChileDAO](https://es.linkedin.com/posts/chiledao_dao-organizaci%C3%B3n-aut%C3%B3noma-descentralizada-activity-7537503324258992128-FBFt). La nómina nominal es de uso interno y debe revisarse con el equipo antes de confirmar, autorizar o publicar.
- [Registro de Trama en Paseo Bulnes y recreo con Jaibot](../PILOTO-DICIEMBRE.md). El 22 de diciembre es fecha de registro de la campaña. El antecedente del recreo corresponde al 23 de diciembre. Ninguna muestra acredita asistencia individual.
- [Arranque con Firestore](firebase.md). El conjunto inicial se creó vacío sin migrar las fichas históricas del piloto. El hito de Trama está en otra colección.

Para una emisión real, la persona responsable debe validar la identidad, el rol y la contribución, comprobar la autorización y usar el flujo ordinario de Legacy. Publicar el perfil o incluir el evento en la cartelera constituye una decisión separada.
