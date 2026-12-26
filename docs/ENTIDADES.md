# ¿Quién puede dar fe de cada hecho?

**El correo abre la puerta. El mandato determina a quién puede representar la persona. La confirmación se limita al texto que vio.**

## Dos ejemplos hipotéticos

| Solicitud privada | Quién podría responder | Lo que quedaría fuera |
|---|---|---|
| «La delegación participó en la jornada del 18 de mayo» | Coordinación universitaria invitada para esa jornada | No acredita horas ni asistencia individual sin revisar a cada persona |
| «Alpha Docere realizó un recreo entretenido en el colegio el 7 de junio» | Docente anfitrión como testigo o representante habilitado | No certifica aprendizajes ni autoriza publicar imágenes de estudiantes |

Para cada acción separar actividad del organizador, asistencia individual, aporte y representación. El colegio puede confirmar la acción sin conocer el padrón. La universidad puede respaldar una delegación sin avalar toda su trayectoria. La persona invitada puede corregir o rechazar. El silencio queda pendiente.

## Primer modelo de autoridad

1. Alpha Docere emite el diploma desde su propio espacio. Hoy solo hay una clave local **de piloto**. Antes de uso institucional hacen falta custodia, operadores autenticados, aprobación del representante autorizado, rotación y retiro.
2. Crear una solicitud para una afirmación concreta con identificador, versión inmutable, destinatario, ámbito, propósito y vencimiento. Una nueva versión requiere otra respuesta. El operador no contesta en nombre del invitado.
3. Acceso con [código por correo de Privy](https://docs.privy.io/authentication/user-authentication/login-methods/email). [Verificar la sesión en el servidor](https://docs.privy.io/authentication/user-authentication/access-tokens) y comprobar el correo verificado del destinatario mediante datos confiables del proveedor. Asociar la cuenta al ID interno estable. No exigir wallet.
4. Por defecto responde a título personal. Para representar a un tercero, documentar quién autorizó el mandato, cómo se comprobó por otro canal, organización, acciones permitidas, período y revocación. El dominio de correo por sí solo no confiere ese poder.
5. Mostrar el texto exacto, el carácter personal o institucional y quién verá la respuesta. Guardar respuesta y consumir invitación en una transacción que impida reuso. Revisar cualquier conflicto antes de emitir. No incluir datos de alumnos en solicitudes sobre actividad.
6. Publicar solo el alcance autorizado de la corroboración. Si Micelio registra la respuesta y Alpha Docere firma, rotular «corroboración registrada por Alpha Docere». Una cofirma independiente necesita la firma verificable de la otra entidad. No entregar la clave de Alpha Docere a terceros.
7. Si una confirmación se retira o reemplaza, conservar el hecho histórico según la política de retención y comunicar el cambio de estado al verificador. Una firma antigua puede seguir siendo matemáticamente válida.

## Estado

La política pura en src/corroboration.js es un prototipo probado con identidades ficticias. No existe todavía un servicio de invitaciones, panel de terceros, cuenta de Privy conectada, consulta de mandatos ni firma de entidades asociadas. No usar entradas del cliente como prueba de autoridad. Mantener el verificador público sin registro.
