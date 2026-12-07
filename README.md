# Entre Clases

## Desarrollo

Usa Node.js **24.22.3**, fijado en `.node-version`, y npm **11.19.1**. Las versiones de TypeScript, Vite, Vitest y Playwright están fijadas en `package.json`. Instala con el lockfile del repositorio.

```bash
npm ci
npm run dev
```

Para verificar la página de arranque y generar `dist/`:

```bash
npm run typecheck
npm run test:unit
npm run build
```

En PowerShell, usa `npm.cmd` si la política de ejecución bloquea `npm.ps1`.

La pantalla de desarrollo inicia el **turno oficial de seis pedidos**. Las pruebas de navegador cargan también un fixture de dos pedidos para comprobar el recorrido corto, con la misma interfaz. En la nube, donde está disponible Chromium del sistema:

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
```

En un equipo con el Chromium de Playwright instalado basta `npm run test:e2e`. El comando abre y cierra su servidor en el puerto 4173.

La escena 2D usa Phaser 3.90.0 para mostrar clientes, preparaciones y entregas. Las ilustraciones de la cafetería, los personajes y los productos se dibujan localmente. Los controles de cocina y bandeja admiten ratón, teclado y toque. Los tiempos y resultados se calculan en el motor de reglas de TypeScript.

## Cómo jugar

«Practicar un pedido» guía un pastelito con café y luego permite pasar al turno oficial.

1. En «Mostrador», toma el primer pedido de la fila. Ahí ves quién espera, la comanda activa y las entregas completadas.
2. En «Cocina», arrastra un ingrediente a la tabla o selecciónalo. Desliza por las marcas de corte o pulsa «Picar ingredientes» dos veces.
3. Lleva la preparación a la plancha. Mientras se cocina, toca la cafetera o la jarra. Cuando esté lista, llévala a la bandeja o pulsa «Recoger comida».
4. Revisa las dos casillas de la bandeja y pulsa «Entregar». Si un producto no coincide, la casilla indica qué retirar.

Usa «Mostrador», «Cocina» o «Bandeja» para cambiar de pantalla, tanto en escritorio como en móvil. El reloj sigue durante el cambio. Usa «Pausa» para detenerlo.

Activa «Sonido» desde la portada o la pausa para oír los cortes, el aviso de la plancha y la entrega. Los botones de cada estación permiten hacer el recorrido con teclado o toque.

## Evidencia de ENG-01

Verificación del 28 de noviembre de 2026 en Codex Cloud, Debian 13 (x86-64). Navegador Chromium **156.0.8078.79** en modo headless, lanzado por Playwright **1.65.1** con `executablePath: '/usr/bin/chromium'`. Servidor Python **3.12.14**.

| Comprobación | Comando o recorrido | Resultado |
|---|---|---|
| Instalación limpia | `npm ci --no-audit --no-fund` | 42 paquetes y SHA-256 del lockfile idéntico antes y después. |
| Tipos y prueba unitaria | `npm run typecheck`, `npm run test:unit` | Tipos correctos y 1 prueba aprobada. |
| Build | `npm run build` | Vite 8.4.0 generó la entrada HTML y el módulo local con rutas relativas. |
| Build extraído | `zip`, `unzip` y `sha256sum -c`, con el procedimiento de abajo | Coincidieron los hashes de los dos archivos servidos. |
| Arranque por HTTP | `python3 -m http.server` y recorrido automatizado en Chromium | Portada visible, estado actualizado a «Prueba de arranque lista.» y módulo JavaScript con HTTP 200. Cero errores de página o consola y cero solicitudes externas de la página durante la comprobación. |

El identificador del build es el SHA-256 de la lista ordenada de hashes de `dist/`: `1d118439c01aee947cc75f182605f55116f79580f13b579897729764827a7f59`.

Para repetir el ensayo en Bash desde la raíz del repositorio con `dist/` recién construido:

```bash
eng_dir=$(mktemp -d)
(cd dist && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$eng_dir/SHA256SUMS.txt"
sha256sum "$eng_dir/SHA256SUMS.txt"
zip -qr "$eng_dir/dist.zip" dist
unzip -q "$eng_dir/dist.zip" -d "$eng_dir/extraido"
(cd "$eng_dir/extraido/dist" && sha256sum -c "$eng_dir/SHA256SUMS.txt")
python3 -m http.server 4173 --bind 127.0.0.1 --directory "$eng_dir/extraido/dist"
```

Abre el servidor local en el navegador y comprueba el estado de arranque y la respuesta HTTP 200 del módulo JavaScript en la pestaña de red. Detén el servidor al terminar.

El ensayo acredita la extracción de la página mínima en la nube. El playtest con personas y el ensayo del ZIP final del juego quedan pendientes.
