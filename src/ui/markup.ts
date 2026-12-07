export const gameMarkup = `
  <main class="arcade">
    <div class="scene-shell">
      <header class="scene-hud">
        <span class="brand">Entre Clases</span>
        <div class="turn-tools" id="turn-tools" hidden>
          <span id="score"></span>
          <button class="pause-key" data-control="pause">Pausa</button>
        </div>
      </header>
      <div class="scene-toolbar" id="scene-toolbar" hidden>
        <nav id="scene-nav" aria-label="Zonas de la cafetería" class="scene-nav" hidden>
          <button type="button" data-zone="counter">Mostrador</button>
          <button type="button" data-zone="kitchen">Cocina</button>
          <button type="button" data-zone="tray" data-drop="plate">Bandeja</button>
        </nav>
        <p id="quick-ticket" class="quick-ticket" hidden></p>
      </div>
      <p id="practice-guide" class="practice-guide" role="status" hidden></p>
      <div class="scene-camera" id="camera">
        <div class="scene-plane" id="plane">
          <div id="world" class="world" aria-hidden="true"></div>
          <div id="game" aria-label="Turno de cafetería" hidden>
            <section id="counter-zone" class="zone counter" aria-labelledby="queue-title">
              <button class="customer-target" data-command="take">
                <span class="action-label">Tomar pedido</span>
              </button>
              <div class="ticket-rail">
                <div class="queue-ticket">
                  <h2 id="queue-title" tabindex="-1">Por atender</h2>
                  <div id="next">
                    <p id="head-id" class="order-id"></p>
                    <p id="head-pair" class="pair"></p>
                    <p id="head-time" class="remaining"></p>
                  </div>
                  <p id="queue-empty" class="detail">Espera al siguiente pedido.</p>
                  <ul id="queue-list" class="queue-list"></ul>
                </div>
                <div class="active-ticket">
                  <h2 id="active-title" tabindex="-1">Comanda activa</h2>
                  <p id="active-id" class="order-id"></p>
                  <p id="active-pair" class="pair"></p>
                  <p id="active-time" class="remaining"></p>
                  <p id="active-empty" class="detail"></p>
                </div>
              </div>
              <div class="served-rail">
                <h2>Atendidos</h2>
                <p id="served-empty">Aún no hay entregas.</p>
                <ol id="served-list"></ol>
              </div>
            </section>

            <section id="kitchen-zone" class="zone kitchen" aria-labelledby="station-title">
              <h2 id="station-title" class="station-label" tabindex="-1">Cocina</h2>
              <div id="cutting-board" class="cutting-board" data-drop="ingredient">
                <span class="cut-mark" data-mark="0" aria-hidden="true"></span>
                <span class="cut-mark" data-mark="1" aria-hidden="true"></span>
                <button class="chop-target" data-command="chopIngredient" data-gesture="slice" aria-describedby="prep-state">
                  <span class="action-label">Picar ingredientes</span>
                </button>
                <button class="carry-prep" data-command="cook" data-gesture="griddle" hidden>
                  <span class="action-label">Llevar a la plancha</span>
                </button>
              </div>
              <p id="prep-state" class="prep-state"></p>
              <button class="cook-target" data-command="cook" data-drop="griddle" aria-label="Echar a la plancha"><span class="action-label">Echar a la plancha</span></button>
              <button class="collect-target" data-command="collect" data-gesture="plate" aria-label="Recoger comida"><span class="action-label">Recoger comida</span></button>
              <p id="heater" class="equipment-state" tabindex="-1"></p>
              <div class="food-buttons">
                <button class="product" data-command="selectIngredient" data-gesture="ingredient" data-product="pastelito"><span class="visually-hidden">Elegir </span>pastelito</button>
                <button class="product" data-command="selectIngredient" data-gesture="ingredient" data-product="empanada"><span class="visually-hidden">Elegir </span>empanada</button>
                <button class="product" data-command="selectIngredient" data-gesture="ingredient" data-product="arepa"><span class="visually-hidden">Elegir </span>arepa</button>
              </div>
              <div id="plate-dock" class="plate-dock" data-drop="plate" aria-hidden="true" hidden>Arrastra a la bandeja</div>
              <button class="discard-heat" data-command="discard" data-slot="heater">Descartar calentador</button>
              <h3 id="drink-actions" class="drink-label" tabindex="-1">Bebidas</h3>
              <p id="drink-hint" class="drink-hint"></p>
              <div class="drink-buttons">
                <button class="machine" data-command="serve" data-product="cafe"><span class="visually-hidden">Servir </span><span class="action-label">café</span></button>
                <button class="machine" data-command="serve" data-product="jugo"><span class="visually-hidden">Servir </span><span class="action-label">jugo</span></button>
              </div>
            </section>

            <section id="tray-zone" class="zone tray" aria-labelledby="tray-title" aria-describedby="delivery-hint">
              <h2 id="tray-title" class="station-label">Bandeja</h2>
              <div class="tray-slot food-slot">
                <h3 id="food-slot" tabindex="-1">Comida</h3>
                <p id="tray-food" class="slot-product"></p>
                <p id="food-error" class="slot-error"></p>
                <button class="slot-target" data-command="discard" data-slot="food" aria-label="Descartar comida" aria-describedby="food-error">
                  <span class="action-label" aria-hidden="true">Descartar</span>
                </button>
              </div>
              <div class="tray-slot drink-slot">
                <h3 id="drink-slot" tabindex="-1">Bebida</h3>
                <p id="tray-drink" class="slot-product"></p>
                <p id="drink-error" class="slot-error"></p>
                <button class="slot-target" data-command="discard" data-slot="drink" aria-label="Descartar bebida" aria-describedby="drink-error">
                  <span class="action-label" aria-hidden="true">Descartar</span>
                </button>
              </div>
              <div class="delivery-bench">
                <button class="primary" data-command="deliver" aria-describedby="delivery-hint">Entregar</button>
                <p id="delivery-hint"></p>
              </div>
            </section>
          </div>
        </div>
        <p id="bell" class="bell" hidden>Recreo · Revisa la fila</p>
      </div>
      <section class="scene-card intro" id="intro">
        <h1>Entre Clases</h1>
        <p class="lead" id="objective"></p>
        <p>Toma una comanda, prepara la pareja y entrégala antes de que se agote su tiempo.</p>
        <div class="actions">
          <button class="primary" data-control="start">Empezar turno</button>
          <button data-control="practice" hidden>Practicar un pedido</button>
          <button class="sound-key" data-sound>Sonido</button>
        </div>
        <p class="error" id="clock-error" role="alert" hidden>El reloj no pudo arrancar. Intenta empezar de nuevo.</p>
      </section>
      <section class="scene-card result" id="result" hidden>
        <h1 id="result-title" tabindex="-1"></h1>
        <p id="totals" class="lead"></p>
        <ol id="outcomes" class="outcomes"></ol>
        <div class="actions">
          <button class="primary" data-control="again">Volver a jugar</button>
          <button data-control="official" hidden>Jugar turno oficial</button>
        </div>
      </section>
    </div>
    <p id="announcement" class="visually-hidden" role="status" aria-atomic="true"></p>
  </main>

  <dialog id="pause-dialog" aria-labelledby="pause-title">
    <section id="pause-panel">
      <h2 id="pause-title">Turno en pausa</h2>
      <p id="pause-reason"></p>
      <div class="actions">
        <button class="primary" data-control="resume">Reanudar</button>
        <button data-control="confirm">Reiniciar turno</button>
        <button class="sound-key" data-sound>Sonido</button>
      </div>
    </section>
    <section id="confirm-panel" hidden>
      <h2 id="confirm-title">¿Reiniciar el turno?</h2>
      <p>El turno actual y sus pedidos empezarán de nuevo.</p>
      <p class="error" id="restart-error" role="alert" hidden>El reloj no pudo arrancar. Intenta reiniciar de nuevo.</p>
      <div class="actions">
        <button class="primary" data-control="cancel">Cancelar</button>
        <button data-control="restart">Reiniciar</button>
      </div>
    </section>
  </dialog>
`
