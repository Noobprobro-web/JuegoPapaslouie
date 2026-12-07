# ADR-001 · Stack y TAD cola

**Decisión técnica adoptada el 28 de noviembre de 2026.** Johandry confirmó el alcance personal, la ruta y su responsabilidad. La ruta web se adopta para el prototipo con base en el plan y la prueba previa de herramientas. Véase la [decisión de alcance](matriz-requisitos.md).

## Contexto y elección

El juego necesita una cola FIFO, una estación, un motor de transiciones y un reloj activo que admita pruebas deterministas. La ruta web usa TypeScript estricto, Vite, HTML/CSS con controles nativos, Vitest y Playwright. El dominio trabaja con estados, eventos y milisegundos enteros. Aplicación inyecta el reloj y coordina el despacho. DOM, visibilidad y audio quedan fuera del dominio. El plan §§4–7 define los contratos y §9 fija sus pruebas.

La preparación previa validó Node 24.22.3, npm 11.19.1 y una prueba de navegador con Chromium de la nube en un proyecto separado. ENG-01 fijará las versiones del repositorio, conservará el lockfile y verificará el build mínimo desde una extracción por HTTP local. La prueba previa acredita disponibilidad de herramientas en la nube.

## Alcance de la cola

El contrato propone `enqueue`, `dequeue`, `peek`, `size` y lectura ordenada. El dominio filtra vencimientos rotando el tamaño inicial y reinsertando los pedidos vigentes. Así se conserva la subsecuencia FIFO y se mantiene el equipo cuando vence un pedido en espera. Un buffer circular o una cola enlazada son opciones si su costo y complejidad encajan. Con extremos O(1), la rotación cuesta O(N). DOM-01 documentará la implementación elegida y su costo efectivo.

## Alternativas y costo de adaptación

| Ruta | Condición | Trabajo que cambia |
|---|---|---|
| Web · TypeScript y Vite | Ruta elegida. Verificar el arranque desde una extracción por HTTP local. | Referencia del plan de 65–102 h más 10–16 h de reserva, previo a medir capacidad y espera. |
| Java · interfaz de escritorio y JUnit | Una necesidad futura del proyecto exige Java y la máquina admite la interfaz elegida. | Sustituir toolchain, interfaz y pruebas de integración, portar los oráculos y repetir el preflight y empaquetado. |
| C++ · cadena nativa | Una necesidad futura exige un binario nativo con plataforma definida. | Sustituir compilación, runner e interfaz, portar los oráculos y verificar el binario en el equipo objetivo. |

Si cambia la ruta, reestimar ENG-01, DOM-01, la integración de interfaz, QA y REL-01 tras verificar herramienta y máquina. Las alternativas carecen de una estimación numérica hasta que exista una plataforma alternativa concreta. Conservar el calendario oficial, los casos discriminantes y la semántica FIFO al portar.

## Responsabilidad y reapertura

Johandry es responsable del proyecto en `/workspace/JuegoPapaslouie`. Las contribuciones se rigen por sus indicaciones y por `AGENTS.md`. Reabrir el ADR si cambia la plataforma objetivo o si una prueba reproducible muestra que el stack incumple un requisito del proyecto.

## Escena 2D · 29 de noviembre de 2026

Johandry pidió una cafetería animada inspirada en los juegos de gestión de restaurantes. Se incorpora Phaser 3.90.0 (MIT) para presentar la escena y animar personajes y productos usando Canvas. El dominio de TypeScript y el controlador siguen siendo la fuente del estado y del reloj activo. La escena recibe instantáneas y los comandos se originan en los controles nativos. Esta división permite conservar las pruebas con reloj controlado y las interacciones de teclado y toque.

Las ilustraciones se dibujan en `src/ui/scene/art.ts`. El paquete se carga aparte del código de interacción. El módulo de escena y Phaser ocupan cerca de 1,2 MB minificados, 321 kB con gzip. Registrar ese tamaño al volver a comprobar el presupuesto del build.
