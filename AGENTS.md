# Instrucciones de trabajo · Entre Clases

## Alcance y decisiones

- Usa el plan definitivo adjunto como especificación del juego. Si Johandry actualiza una decisión, registra qué requisito, tarea y prueba cambian.
- Conserva las reglas del turno oficial. Prueba las variantes de ritmo y «Cerrar pedido» por separado y adopta cambios según los criterios del plan.
- Sigue el orden de los tickets. Prioriza un turno gris completo y comprobable antes de dedicar tiempo al acabado visual.

## Implementación

- Inspecciona el repositorio antes de editar. Preserva el trabajo existente y usa un solo agente escritor a la vez.
- Mantén el dominio separado de la interfaz, del reloj del navegador y del audio. Prueba las fronteras de tiempo con un reloj controlado.
- Usa los controles nativos y el stack acordado. Añade una dependencia solo si resuelve una necesidad concreta del juego. Registra los comandos que funcionen en la nube y conserva el lockfile.
- Haz pushes, publicaciones y escrituras en servicios externos únicamente con autorización explícita de Johandry.

## Verificación y cierre

- Cada ticket debe terminar con su criterio de aceptación verificado, el comando ejecutado y su resultado. Si una prueba falla, diagnostícala antes de dar el ticket por cerrado.
- Registra por separado las pruebas automatizadas, el playtest con personas y el ensayo del ZIP extraído en el equipo de defensa. Indica qué entorno se usó en cada caso.
- Si falta la rúbrica, un participante o acceso al equipo, identifica qué decisión depende de ese dato y continúa con las tareas autorizadas que puedan avanzar.
- Al cerrar un hito, entrega un resumen breve de lo que ya se puede usar, la evidencia, lo pendiente y el próximo ticket.
