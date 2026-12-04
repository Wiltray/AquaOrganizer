/**
 * timer.js — Cuenta regresiva.
 *
 * Mide el tiempo real transcurrido (performance.now) para no atrasarse, y
 * permite pausar. Cuando llega a cero llama a onTimeUp().
 */
// element: donde se escribe el tiempo; onTimeUp: qué hacer al terminar.
export function createTimer(element, onTimeUp) {
  let duration = 0;
  let elapsed = 0; // milisegundos
  let last = 0;
  let id = null;

  // Escribe MM:SS y pone el marcador en rojo en los últimos 15 segundos.
  function show() {
    const left = Math.max(0, Math.ceil((duration - elapsed) / 1000));
    const minutes = String(Math.floor(left / 60)).padStart(2, '0');
    element.textContent = `${minutes}:${String(left % 60).padStart(2, '0')}`;
    element.closest('.hud').classList.toggle('hud--warning', left <= 15);
  }

  // Se ejecuta cada 200 ms mientras el reloj corre.
  function tick() {
    const now = performance.now();
    elapsed += now - last;
    last = now;
    show();
    if (elapsed >= duration) {
      stop();
      onTimeUp();
    }
  }

  // Inicia o continúa. Si ya estaba corriendo, no hace nada.
  function start() {
    if (id) return;
    last = performance.now();
    id = setInterval(tick, 200);
  }

  // Pausa, conservando el tiempo transcurrido.
  function stop() {
    if (!id) return;
    elapsed += performance.now() - last;
    clearInterval(id);
    id = null;
  }

  // Prepara una cuenta nueva sin iniciarla.
  function reset(seconds) {
    stop();
    duration = seconds * 1000;
    elapsed = 0;
    show();
  }

  // Lo único que el resto del juego puede usar.
  return { start, stop, reset, get elapsedSeconds() { return elapsed / 1000; } };
}
