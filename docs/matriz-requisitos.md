# PROD-01 · Matriz de requisitos

Abierto el 28 de noviembre de 2026 con la confirmación de Johandry. Revisión base del repositorio `aa17ae8`. La especificación de producto es el adjunto **Entre Clases plan definitivo.md**, SHA-256 `185f7f684a7ce193a9f4986decfcc21d0cedfcd999000e41976e271cd348da17`.

## Decisión de alcance · 28 de noviembre de 2026

Johandry confirmó en este chat que Entre Clases es un proyecto personal, que Programación 3 era un ejemplo y que él es el responsable. La ruta confirmada es `/workspace/JuegoPapaslouie`.

| Requisito afectado | Ticket | Cambio de criterio y verificación |
|---|---|---|
| DOC-01 y DOC-02 · Lenguaje y estructuras | PROD-01 / ENG-01 / DOM-01 | Se adopta la ruta web como decisión técnica del proyecto. La cola se elige por sus operaciones y costo. Se verificará con el build de humo y EC-02/08/26. |
| DOC-03 y DOC-04 · Asistencia y rúbrica | PROD-01 | La política docente y los criterios de una rúbrica quedan como no aplicables. Las decisiones de trabajo se rigen por las instrucciones de Johandry y los casos del plan. |
| DOC-05 · Entrega académica | ENG-01 / REL-01 / DEMO-01 | El aula, el plazo académico y el tiempo de defensa quedan como no aplicables. Se conserva el ensayo técnico del ZIP extraído en el entorno que se documente, con EC-17/18. Una demostración personal queda a criterio de Johandry. |
| REQ-08 · Aplicación académica | PROD-01 / DEMO-01 | Se retira el criterio de defensa académica. Puede reutilizarse la traza de vencimiento para explicar el juego en una demostración técnica. |

## Referencia de producto para el primer corte

| Requisito | Fuente | Ticket y prueba previstos | Oráculo inicial |
|---|---|---|---|
| REQ-01 · Calendario y FIFO | Plan §§2, 4 y 9 | DOM-01 · EC-01/02/08/09/26 | O1 llega una vez a t=0. O3 llega a 26 000 ms antes del timbre. Una expiración en cola preserva el orden de los sobrevivientes y el equipo activo. |
| REQ-02 · Estación y resolución | Plan §§2, 4 y 9 | DOM-01 / SLICE-01 · EC-04/06/07/08/21 | El pastelito de O1 iniciado en t=0 se puede recoger a 6 000 ms y se rechaza a 5 999 ms. Entregar la pareja correcta a 23 999 ms es válido. A 24 000 ms vence primero y se limpia la estación. |
| REQ-03 · Reloj y ciclo de vida | Plan §§5, 6 y 9 | DOM-01 / SLICE-01 · EC-10/11a/11b/12 | Los avances partidos preservan la traza. La pausa conserva el tiempo activo. Un gesto iniciado para O1 antes de vencer no toma O2 al soltarse después. |

La cobertura completa y los IDs estables están en el §9 del plan. Estos oráculos son preparación documental. Su ejecución corresponde a los tickets indicados.

Para cada decisión nueva, registrar fecha, fuente, requisito afectado, ticket, prueba y cambio esperado.
