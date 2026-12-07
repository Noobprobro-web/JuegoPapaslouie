# PROD-01 · Plan de cortes

**PROD-01 cerrado el 28 de noviembre de 2026.** Johandry es el responsable y confirmó `/workspace/JuegoPapaslouie` como ruta de implementación. El plan adjunto sigue como especificación del juego, con el alcance personal registrado en la [matriz](matriz-requisitos.md). El [ADR-001](adr-001-stack-y-tad.md) fija la ruta web para el prototipo.

## Entradas y responsables

| Entrada | Estado | Quién la confirma | Próxima comprobación |
|---|---|---|---|
| Horas efectivas por semana y plazo personal, si se fija | Por definir para estimar producción. | Johandry | Antes de la decisión posterior a R1. |
| Captación y ventanas de R0/R1 | Participantes y fechas por confirmar. | Johandry puede organizar las sesiones o asignar titular y suplente. | Reservar ventanas antes de cada ronda. |
| Entorno de prueba del ZIP | La nube sirve como entorno inicial. Registrar el equipo disponible para el ensayo final. | Johandry | Primer ensayo en ENG-01 y validación del paquete en REL-01. |

## Orden y evidencia

| Corte | Entrada | Salida que permite avanzar |
|---|---|---|
| PROD-01 | Plan y confirmación de arranque | Alcance personal registrado, ADR adoptado, ruta y responsable confirmados. |
| ENG-01 y preparación de UX-01 | Ruta confirmada y stack elegido. Preparación de UX en papel. | Versiones y lockfile fijados, tipos y humo en verde y build mínimo abierto desde una extracción por HTTP local. R0 completa el ciclo en fichas con al menos dos personas. |
| DOM-01 y cierre de UX-01 | ENG-01 para DOM-01. Captación y prototipo operable para R0. | Oráculos de cola, estación y reloj ejecutados. R0 con observaciones registradas. Ambos tickets habilitan SLICE-01. |
| SLICE-01 | DOM-01 y UX-01 cerrados | Fixture y turno oficial gris en la misma vista, R1 con al menos dos personas, esfuerzo medido y decisión registrada antes del acabado. |
| GAME-01, ART-01, QA-01, QA-02, REL-01, DEMO-01 | Continuidad aprobada y dependencias del §8 | Turno oficial consolidado, accesibilidad y regresión probadas, ZIP oficial extraído y demostración técnica si Johandry la pide. |

## Ventanas de observación y capacidad

- **R0.** Fecha por acordar antes de SLICE-01. Fichas de próxima comanda, calentador y bandeja. Primera ficha O1, pastelito y café. Pedir tomar, preparar, recoger, probar cómo corregir una bebida distinta y entregar. Observar dónde se detiene cada persona y actualizar etiquetas o ubicación antes del slice.
- **R1.** Fecha por acordar tras el primer turno gris de seis pedidos y antes de decidir continuidad. Buscar al menos dos personas en condiciones representativas. Registrar exposición previa, dispositivo, primera acción, correcciones, esperas, ayuda y resultado. Usar el turno oficial en esta ronda.
- Registrar cada sesión con ID anónimo, revisión, perfil, modalidad, fecha y resultados observados. Titular y suplente pendientes. Actualmente hay cero sesiones realizadas.
- El plan estima 29–45 h hasta cerrar SLICE-01. Después restan 36–57 h más la reserva que quede. Al confirmar fecha y horas efectivas, calcular el último día de decisión restando del plazo el calendario del P0 restante, la reserva y las ventanas de acceso y validación. Reestimar tras R0 y el primer corte de R1.

## Estado al cerrar el ticket

Separar tres registros al incorporar resultados. Automatización con revisión, comando, entorno y salida. Observación humana con ID anónimo y condiciones. ZIP con hash, equipo, red externa, recorrido y resultado. Por ahora las pruebas EC, el playtest y el ensayo del ZIP del juego están pendientes.

ENG-01 se cerró el 28 de noviembre de 2026. La página mínima pasó tipos, prueba unitaria, build y arranque por HTTP local desde una extracción limpia en Codex Cloud. Los comandos, resultados e identificador del build están en el [README](../README.md).

## Evidencia de DOM-01 · 28 de noviembre de 2026

DOM-01 se cerró en Codex Cloud (Debian 13, Node 24.22.3). El dominio valida configuraciones y el perfil oficial, procesa el calendario, aplica comandos de estación y genera los desenlaces. El reloj activo usa una lectura inyectada y acumula la fracción entre pausas antes de tomar el milisegundo entero. Conserva la precisión de números binarios descrita en el §5 del plan.

La cola enlazada tiene frente, fondo y tamaño. Insertar, extraer y consultar la cabeza cuestan O(1) sobre la cola. El estado guarda una instantánea ordenada para que las transiciones no modifiquen estados anteriores. Copiar esa instantánea y rotarla para eliminar vencidos cuesta O(N) por marca de tiempo. La acción de tomar incluye esa copia y también cuesta O(N) en el motor.

| Comando | Resultado |
|---|---|
| `npm run typecheck` | Tipos estrictos correctos. |
| `npm run test:unit` | 16 aprobadas, 15 de DOM-01 y la prueba de humo de ENG-01. |
| `npm run build` | Build de la página mínima correcto. |

Los casos de dominio comprobaron la tabla oficial, la recogida y entrega en sus fronteras, el orden de llegadas y vencimientos simultáneos, la corrección por ranura, las órdenes obsoletas y los desenlaces de 0, 4, 5 y 6 entregas. Las 2.048 particiones del avance sin juego preservaron la traza y el estado. Las trayectorias con comandos también coincidieron al partir sus avances.

El siguiente ticket es UX-01. Preparar las fichas operables y observar R0 con al menos dos personas. La publicación del estado en el navegador, los gestos, la visibilidad y el turno gris corresponden a SLICE-01. El playtest y el ensayo del ZIP final siguen pendientes. El paso a producción depende de la decisión posterior a R1 y de la capacidad disponible.

## UX-01 · R0 en papel

La revisión R0-v1 incluye [tablero, fichas, guion y hoja de registro](ux-01-r0.md). Conserva las parejas y marcas de los dos primeros pedidos con un reloj simulado para que la persona facilitadora pueda operar las fichas. La segunda pasada preparada permite observar la corrección aunque en el recorrido libre no surja un error.

**Comprobación técnica en Codex Cloud.** `vitest run` sobre un caso temporal de R0-v1 verificó las marcas de las fichas contra el calendario y ejecutó la secuencia con el motor. Pasó un caso, con el diagnóstico esperado para el jugo, entrega tras corregirlo y resultado de dos entregas sin abandonos. `git diff --check` terminó correctamente.

Las sesiones siguen pendientes. Al recibir dos fichas de observación, registrar los ajustes de lectura y recuperación antes de cerrar UX-01. Johandry autorizó avanzar con la integración gris mientras tanto.

### Opción digital y preparación de SLICE-01

El [tablero digital de R0](ux-01-tablero.html) permite operar las mismas fichas en dos ventanas, con reloj y estado bajo control de la persona facilitadora. La revisión del guion confirmó que conviene guardar la pasada preparada por separado y mostrar el diagnóstico de la pareja después de intentar entregar.

**Comprobación técnica en Codex Cloud.** El comando `python3 -m http.server 4173 --bind 127.0.0.1 --directory docs` sirvió el tablero con HTTP 200 y abrió las dos ventanas. Un recorrido de Playwright con Chromium 156 verificó la señalización por puntero y teclado, los estados de cocción, la corrección por casilla, el reinicio y el ancho de 320 px. El recorrido registró cero errores de página y cero solicitudes externas. `npm run typecheck`, `npm run test:unit` (16 aprobadas) y `git diff --check` también pasaron.

**Ensayo completo de facilitación.** Con el mismo servidor local y `node --input-type=module` ejecutando Playwright, se operaron las dos ventanas desde portada hasta resultado. O1 se tomó con teclado, recibió jugo durante la cocción y conservó la comanda y el pastelito al intentar entregar la pareja incorrecta. El diagnóstico apareció junto a la bebida. Al retirar el jugo, el botón quedó inactivo y la razón cambió a «Falta la bebida». Después de servir café se completó O1, se atendió O2 y el resultado mostró 2 entregados y 0 abandonados. Los arranques libre y de corrección quedaron verificados por separado. El ensayo terminó sin errores de página. Fue una simulación guiada del guion con tiempo manual. Sigue pendiente observar si personas nuevas encuentran y usan los controles por su cuenta.

La revisión técnica identificó este orden de integración:

1. Inyectar reloj y scheduler. Verificar que el despacho estabiliza el tiempo antes del comando, conserva los eventos y da prioridad al desenlace en un empate (EC-10/12/20).
2. Probar pausa, visibilidad y reinicio con marcas de frontera y callbacks anteriores a la sesión o superficie vigente (EC-11b/14/19/20/24).
3. Probar un gesto iniciado sobre O1 a 23 999 ms y soltado tras su vencimiento, con puntero y Espacio. O2 debe seguir en la fila (EC-12).
4. Conectar el mismo tablero al fixture corto y al perfil oficial. Comprobar disponibilidad, diagnóstico por casilla y foco en el fixture. Comprobar el timbre de O3 a 26 s en el oficial (EC-06/09/15/23).
5. Verificar que los saltos de tiempo preservan la traza y que el resultado tiene prioridad en los avisos de un lote terminal (EC-09/10/13).

## SLICE-01 · Primer turno gris jugable

**Decisión del 28 de noviembre de 2026, hora de Caracas.** Johandry indicó que haría después las sesiones de R0 y pidió mejorar la legibilidad de la web y avanzar. Se adelantó el primer corte de SLICE-01, con UX-01 abierto. Los casos de lectura y corrección conservan su aceptación con personas en R0. R1 conserva la observación del turno oficial, la reestimación y la decisión de continuidad.

La entrada web usa el calendario oficial de seis pedidos. El fixture de dos pedidos monta la misma interfaz desde la entrada de pruebas. La web tiene una jerarquía visible para comanda, tiempo, productos y corrección por casilla. El botón de entrega incompleta tiene una razón legible. A 320 px el tablero se ordena en una columna y la bandeja muestra un resumen de la comanda activa. La interfaz usa botones nativos, foco visible y un aviso visual de recreo.

| Entorno y comando | Resultado |
|---|---|
| Codex Cloud. `npm run typecheck` y `npm run test:unit` | Tipos correctos, 21 pruebas aprobadas. Las fronteras de pausa por ocultación se comprobaron con reloj y visibilidad inyectados. |
| Chromium 156. `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e` | 8 pruebas aprobadas. Fixture con corrección, oficial con 6/6 y 0/6, pausa y reinicio, toque emulado a 320 px y gestos por puntero y Espacio que cruzan el vencimiento. |
| `npm run build`, `zip`, `unzip`, `diff -qr` y `python3 -m http.server` | El build extraído coincidió con el original. En Chromium se corrigió y entregó un pedido y se alcanzó resultado sin errores HTTP, errores de página ni peticiones externas de la página. La ruta del fixture devolvió HTTP 404 en el build. |
| Contraste calculado con colores del build extraído | Pareja 16,17:1, texto de error 8,61:1, botón principal 13,26:1 y botón inactivo 6,09:1. Inspección visual a 1280 y 320 px. |

El primer corte está listo para observación. Quedan pendientes los playtests R0 y R1, la comprobación con lector de pantalla y pestañas reales, el audio y acabado de producción y el ensayo del ZIP final. El build extraído de esta revisión acredita el turno gris en la nube.

### Iteración visual · Cafetería animada

El 29 de noviembre de 2026, Johandry cambió la dirección visual de REQ-04 y REQ-05 hacia un juego de restaurante con una escena 2D animada. SLICE-01 añade una cafetería ilustrada con clientes que llegan y dejan el mostrador, preparación visible, vapor, progreso del calentador y una señal al entregar. El calendario, el reloj y las condiciones de victoria siguen los oráculos del turno oficial. Las pruebas de lectura y juego con personas quedan pendientes en esta revisión.

| Comando y entorno | Resultado |
|---|---|
| `npm run typecheck`, `npm run test:unit`, `npm run build` en Codex Cloud | Tipos correctos, 21 pruebas unitarias aprobadas y build generado. Vite informa el tamaño del módulo de Phaser. |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e` | 9 pruebas aprobadas. La nueva prueba verifica que el lienzo cambia cuando llega el cliente y cuando se activa la cocción. |
| `zip`, `unzip`, `diff -qr` y `python3 -m http.server` con Chromium 156 | Animación, cocción y entrega verificadas desde el build extraído. Se obtuvo el resultado esperado sin errores de página ni peticiones externas. La pantalla de 320 px mantuvo el ancho del viewport. |

### Cafetería operable dentro de la escena · 30 de noviembre de 2026

Johandry autorizó integrar el recorrido completo dentro de la cafetería 2D. SLICE-01 lleva REQ-01/02/04/05 al mostrador y al papel de comanda, la plancha y las máquinas de bebida, y la bandeja con diagnóstico situado. Los productos se animan hacia la bandeja y la entrega se anima hacia el cliente. Los botones nativos están sobre los objetos. En móvil la cámara encuadra la zona activa y la comanda queda visible al alejarse del mostrador. Los cambios de vista conservan el tiempo y los controles fuera del encuadre quedan inactivos.

| Comando y entorno | Resultado |
|---|---|
| `npm run typecheck`, `npm run test:unit`, `npm run build` | Codex Cloud, tipos y build correctos, 21 pruebas unitarias aprobadas. |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e` | 9 casos en Chromium. EC-01/06/12/13/14/15/23 incluyen el turno oficial de 6/6, la corrección sobre la bandeja y el toque a 320 px con cambio de zona y reloj activo. |
| `zip`, `unzip`, `diff -qr`, `python3 -m http.server` y Chromium | Desde una extracción nueva, se tomó y corrigió un pedido, se entregó la bandeja y se recorrieron las zonas móviles. La página terminó sin errores HTTP ni solicitudes externas. |

Quedan pendientes R0 y R1 con personas en esta experiencia. La comprobación del build local corresponde a esta versión del juego.

### Pantallas independientes y preparación · 30 de noviembre de 2026

Johandry pidió pantallas separadas y acciones de preparación. SLICE-01 amplía REQ-01/02/04. Mostrador muestra la cola FIFO, la comanda activa y las entregas en orden. Cocina exige seleccionar la comida, dar dos cortes en la tabla y pasar los ingredientes a la plancha. El reloj del pedido y las duraciones de cocción se mantienen. Cambiar el ingrediente reinicia los cortes. Vencer o resolver la comanda limpia la tabla. Bandeja conserva la revisión y la entrega. En escritorio y móvil solo la estación seleccionada admite entradas.

La aceptación automatizada comprueba cortes insuficientes, preparación obsoleta, limpieza al vencer, animación del cuchillo y la plancha, y las colas de espera y entregados en la transición al siguiente pedido. La trayectoria de 6/6 verifica las tres pantallas y los nuevos pasos. El impacto de los pasos extra sobre el ritmo se observará en R1.

### Gestos sobre los utensilios y práctica · 30 de noviembre de 2026

Johandry aprobó adaptar las interacciones de las [notas de Scooperia](referencia-scooperia.md) a la cafetería propia en Phaser. El cambio amplía REQ-02/04/05 en SLICE-01. Arrastrar un ingrediente, cortar sobre las marcas y mover la preparación a la plancha o a la bandeja despacha las mismas acciones con las que funcionan los controles de toque y teclado. Una suelta fuera de destino cancela el gesto. Las capturas se invalidan al cambiar de estación o vencer la comanda. La práctica de un pedido usa una sesión aparte y guía con texto y resaltados. El turno oficial conserva sus seis pedidos, tiempos y resultado. El audio se genera en el navegador al activar «Sonido».

| Verificación | Evidencia |
|---|---|
| `npm run typecheck`, `npm run test:unit` y `npm run build` | Node 24.22.3 en Codex Cloud. Tipos y build correctos. 23 pruebas unitarias aprobadas. |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e` | 11 casos aprobados en Chromium 156. Incluyen la práctica completa con arrastres y cortes, arrastre táctil y dos toques consecutivos a 320 px, un gesto invalidado al vencer y una partida oficial de 6/6. |
| Extracción nueva con `zip`, `unzip`, `diff -qr`, `python3 -m http.server` y Chromium | Se activó el sonido y se completó la práctica, con entrada posterior al turno oficial. Sin errores de página, errores HTTP ni peticiones externas. |

El seguimiento con personas sigue pendiente. R0 puede comprobar si se descubren los gestos y sus controles alternativos. R1 debe medir el ritmo en el turno oficial.
