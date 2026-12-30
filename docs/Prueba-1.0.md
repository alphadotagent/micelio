# Micelio · Prueba de aceptación 1.0

El objetivo es que una persona que llega por primera vez sepa qué hacer, que el equipo pueda registrar un aporte y que un tercero sepa cuándo aceptar o consultar una constancia. Reserva unos 20 minutos con un celular y un computador.

## 01 · Comienza sin guardar datos

- [ ] Abre [Micelio](https://micelio-alpha-docere.vercel.app/) desde el celular. Pide a otra persona que te diga quién registra el evento, quién confirma la asistencia y dónde se verifica un diploma. Si necesita tu ayuda, anota en qué paso se perdió.
- [ ] Pulsa «Ver cómo participar». Revisa los tres pasos y abre «¿Cómo hacemos la primera prueba?». Debes poder leer todo sin desplazar la pantalla lateralmente.
- [ ] En [Verificar](https://micelio-alpha-docere.vercel.app/?verificar), pega la palabra «incompleta» y pulsa «Comprobar firma y vigencia». Debe decir «No verificado». Nunca debe aparecer una persona ni una constancia válida.
- [ ] Abre [Administración](https://micelio-alpha-docere.vercel.app/admin) en una ventana privada. Antes de ingresar la clave, nadie debería ver la lista de actividades. La clave del equipo solo se escribe en el acceso oficial.
- [ ] En [Trama](https://alpha-ferias-navidad.vercel.app/?gestionar), busca Di Crème y pulsa «Validar en Micelio». Usa «Consultar estado». Con la base recién creada se espera «Sin solicitudes para esta ficha». No pulses «Solicitar validación» con datos de un negocio real en este ensayo.
- [ ] Abre [Swagger](https://micelio-alpha-docere.vercel.app/swagger). Revisa las rutas de solicitudes y verificación. No necesitas introducir credenciales ni ejecutar operaciones.

**Punto de control.** Hasta aquí no se ha creado ningún evento. Si quieres conservar la base de producción vacía, detente aquí. Las siguientes prácticas requieren un entorno de ensayo o aceptar que queden registros de prueba.

## 02 · Ensaya el trabajo del equipo

Prueba con dos personas. Una opera el panel y otra recibe el enlace. Usa solo datos ficticios. No compartas claves de administración. Una simulación guardada es persistente y no se elimina al cerrar la pestaña.

- [ ] En Administración abre «Crear evento». Escribe «Simulación · Taller de barrio», usa la fecha de hoy, selecciona «Centro cultural» y marca «Simulación sin emisión de constancias». Pulsa «Guardar evento».
- [ ] Registra a «Alex Ficticio» como tallerista. En el aporte escribe «Guio un taller de prototipos de papel». Guarda y recarga. Deben conservarse el evento, la fecha, el rol y el aporte.
- [ ] Vuelve a ingresar a la misma persona en la misma institución. El sistema debe advertir la coincidencia. Comprueba que no haya dos registros.
- [ ] Confirma la participación en la simulación. Debe quedar deshabilitada la emisión. Esta es la respuesta correcta. Revisa que tampoco puedas emitir una constancia general de esa actividad.
- [ ] En el entorno de ensayo separado, usa «Jornada de práctica interna QA» con fecha pasada, datos ficticios y sin marcar simulación. Comprueba que primero se exige confirmar la participación. Después emite el diploma de prueba y vuelve a abrirlo. El folio debe mantenerse.
- [ ] Guarda el PDF y abre el QR desde otro teléfono. Compara el nombre, aporte, fecha y rol. Copia también el enlace en una ventana sin sesión. Debe mostrar el mismo resultado sin pedir acceso de equipo.
- [ ] En un entorno de ensayo con Trama y Micelio conectados, usa una ficha sintética y repite el envío sin cambiar los datos. Se espera una sola solicitud. Comprueba «Pendiente», «Confirmada» y «Emitida» al consultar después de cada paso.

**Cuidado.** Cualquiera con el QR o enlace completo puede leer la constancia. Para informar un fallo usa una captura recortada, sin códigos, nombres reales, contactos ni enlaces privados.

## 03 · Comprueba el resultado y decide

- [ ] Revisa un folio en corrección o retirado en el laboratorio. El verificador debe distinguir «En revisión» y «Revocada». No aceptes una firma válida por sí sola si la vigencia figura sin comprobar.
- [ ] Corta la conexión después de cargar la portada e intenta comprobar un enlace. La aplicación debe avisar que no pudo verificarlo. Vuelve a conectar y repite. Nunca debe conservar el resultado positivo anterior como si fuera una consulta nueva.
- [ ] Pide a quien recibió el PDF que explique en sus palabras qué acredita. Una constancia registra un aporte confirmado por el emisor. No equivale a una recomendación comercial ni acredita representación institucional.
- [ ] Anota el dispositivo, navegador, acción, resultado esperado y resultado observado. Marca como bloqueante una emisión sin asistencia, pérdida de registros, datos privados expuestos, versiones revocadas que sigan vigentes o un error repetido del servicio.

**Prueba inicial de Stellar.** Ya se realizó una emisión sintética en Stellar Testnet. Puedes consultar la [operación registrada](https://stellar.expert/explorer/testnet/tx/50a033a7e938aeea62db5e01dc85f2882ee184ea14ba3a62ea264c765df8ce06). No hace falta crear una cuenta, pagar, conectar una billetera ni emitir otra huella. La red de ensayo puede reiniciarse. La vigencia normal de un diploma se comprueba con Micelio.

**Criterio de salida.** Aprobar cuando el flujo completo se repita desde dos dispositivos, el panel cierre el paso a emisiones indebidas y no haya fallos bloqueantes. Si el entorno de ensayo no está disponible, registra esa parte como pendiente. Los resultados automáticos y una lectura de producción no reemplazan la prueba presencial.

**Registro.** Fecha __________　 Dispositivo __________　 Equipo __________

**Decisión.** □ Aprobado　 □ Repetir　 □ Bloqueado　 Observaciones __________________
