# Proyección de trayectorias

La API de Legacy conserva el secreto de integración en servidor. Su ruta POST /api/perfil solo admite institution, review, publish, view y remove. La petición interna llega a /api/legacy con la cabecera x-portfolio y versión de respuesta 1. Los campos públicos se proyectan por lista explícita. No exponer la clave de servicio al navegador.

La selección contiene identificadores derivados de la prueba emitida y la medalla. El enlace de edición da acceso a una fotografía de los aportes elegibles por 48 horas. El consentimiento registra la selección y la fecha en el almacenamiento privado existente. El enlace público se sustituye al cambiar la selección y se entrega un secreto de retiro independiente. Se almacenan resúmenes de los secretos privados. El perfil no tiene fecha de vencimiento automática. La consulta se invalida si falta un aporte seleccionado.

Cada perfil se ancla a un evento de la trayectoria. El almacenamiento actual requiere recorrer los eventos, adecuado para el piloto. Antes de una apertura masiva revisar identidad, retención, límites de peticiones, persistencia indexada y auditoría del consentimiento. La posesión del enlace no es una firma de identidad.

Ejecutar node --test lab/*.test.js para repetir las pruebas. La suite de portafolio usa almacenamiento temporal y emisión ficticia.
