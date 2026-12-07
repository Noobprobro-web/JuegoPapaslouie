# Referencia de jugabilidad · Papa’s Scooperia

**Fuente.** Archivo adjunto `papasscooperia_102.zip`, SHA-256 `a40b6073b08ec6c5ad741299e74ccc75c57cd4ea65c86fa01ce922fe9443516a`. El paquete identifica a Flipline Studios, la versión 1.0.2 y un área de juego de 640 × 480. La observación se hizo ejecutando el SWF por HTTP local con Ruffle 0.8.0 y Chromium 156. Se jugó el tutorial con el ratón.

## Qué se observó

| Estación | Interacción comprobada | Qué hace que se sienta como preparar algo |
|---|---|---|
| Pedido | Pulsé sobre el primer cliente. La vista se acercó al mostrador y el pedido se llenó en una comanda ilustrada. El papel siguió visible al pasar a las demás estaciones. | El pedido nace de una interacción con el cliente. La comanda sirve de referencia mientras manipulas los productos. |
| Masa | Elegí una cubeta y arrastré la cuchara lentamente a través de la masa. Un medidor indicaba el ritmo del gesto. Después elegí un recipiente de ingredientes y se vieron las chispas incorporadas a la porción. | La herramienta y el producto responden al movimiento. Elegir, formar y añadir son acciones distintas con un resultado visible. |
| Horno | Arrastré la porción al horno. Un indicador junto a la galleta avanzó hasta una marca. Luego pasé la galleta al plato y confirmé que pasara a montaje. La galleta se oscureció al dejarla más tiempo. | El lugar donde sueltas el producto determina qué sucede. El progreso y el estado se leen junto a la comida. |
| Montaje | La galleta que saqué del horno apareció en el plato. Formé la porción de vainilla con un gesto circular guiado por un medidor y arrastré la cuchara para centrar el helado sobre la galleta. El sirope empezaba a salir al mover la botella sobre el postre, con una indicación para repartirlo de lado a lado. | Cada estación abre un espacio de trabajo propio. La pieza preparada llega de una estación a otra y la siguiente acción actúa sobre ella. La trayectoria del utensilio tiene un efecto visible en el producto. |
| Entrega | Tras colocar los últimos ingredientes, arrastré la comanda al soporte de entrega. El juego volvió al mostrador y mostró al cliente examinando el postre. Después anunció el final de la guía básica y pidió hacer el siguiente pedido por cuenta propia. | La entrega vincula la comanda con lo que se preparó y cierra la secuencia frente al cliente. |

Los botones de estación permanecen en la misma franja. El tutorial indica una acción por vez y señala el lugar de la pantalla donde se hace. La comanda sigue a la vista mientras se pasa de una estación a otra.

## Cómo adaptarlo a Entre Clases

Entre Clases ya tiene mostrador, cocina y bandeja. Cada pedido usa una pareja de comida y bebida. En cocina se elige la comida, se hacen dos cortes y se pulsa para pasarla a la plancha. El siguiente cambio de mayor impacto es que los gestos muevan los ingredientes que ya se ven en pantalla.

| Orden propuesto | Cambio | Cómo comprobarlo |
|---|---|---|
| 1 | Probar un pedido guiado de pastelito y café con la comanda ilustrada a la vista. Señalar la tabla, la plancha y la bandeja una por una. | Una persona nueva identifica el siguiente objeto sin que alguien se lo diga y puede consultar el pedido desde cualquier estación. |
| 2 | Permitir arrastrar un ingrediente desde su recipiente hasta la tabla y deslizar el cuchillo por dos marcas de corte. Conservar las acciones de toque y teclado. Mostrar las piezas separadas en la tabla. | Un arrastre fuera de la tabla devuelve el ingrediente. Cada marca cuenta una sola vez. Ratón, toque y teclado llegan al mismo estado de preparación. |
| 3 | Permitir arrastrar la preparación a la plancha y de ahí a la bandeja cuando esté lista. Mostrar el progreso en la plancha y mantenerlo al ir por la bebida o volver al mostrador. | El reloj arranca al soltar en la plancha. Cambiar de estación conserva el tiempo. Un gesto iniciado para un pedido vencido se descarta. |
| 4 | Usar la bandeja cercana para montar y revisar la pareja. Mostrar al cliente recibiéndola y trasladar su ficha a «Atendidos». | Una bebida equivocada se señala en su casilla y puede corregirse. La entrega correcta actualiza el mostrador una sola vez. |

El primer corte probaría todo el recorrido con una receta propia. Cuando los gestos sean legibles, se aplicaría al resto del menú. Para la primera prueba seguirían vigentes las duraciones del turno de seis pedidos. Medir cuánto tardan personas nuevas en cortar y colocar antes de ajustar el ritmo o introducir penalizaciones por cocción.

Como ampliación del gesto de servicio, el café o el jugo podrían llenar un recipiente visible hasta una marca. Primero conviene comprobar arrastre y corte con una sola receta para medir cuánto trabajo añade al turno.

Estas son notas de diseño. Los personajes, recetas, arte, pantallas y textos para Entre Clases se diseñarán para su cafetería.
