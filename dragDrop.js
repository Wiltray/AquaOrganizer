/**
 * dragDrop.js — Arrastrar y soltar.
 *
 * Usa Pointer Events, que sirven igual para mouse y pantalla táctil.
 * Solo avisa "de qué espacio a qué espacio"; no modifica el tablero.
 *
 * Pasos: pointerdown (tomar) -> pointermove (seguir) -> pointerup (soltar).
 * Mientras se arrastra se mueve una copia del producto, llamada "ghost".
 *
 * Con el dedo hay dos ayudas: la copia se dibuja un poco arriba para que se
 * vea, y si se suelta entre dos espacios se elige el más cercano.
 */
// container: el tablero
// onMove(from, to): se llama al soltar en otro espacio
// canDrag(): indica si se permite mover en este momento
export function enableDragDrop(container, onMove, canDrag) {
  // Información del arrastre en curso (null si no hay ninguno).
  let drag = null;

  // Espacio que está en un punto de la pantalla. Si el punto cae en un hueco,
  // devuelve el más cercano; si está lejos de todos, null.
  function slotAt({ x, y }) {
    let best = null;
    let bestDistance = Infinity;
    for (const slot of container.querySelectorAll('.slot')) {
      const box = slot.getBoundingClientRect();
      // Tolerancia: un cuarto del ancho de un espacio
      const margin = box.width * 0.25;
      if (x < box.left - margin || x > box.right + margin
        || y < box.top - margin || y > box.bottom + margin) continue;
      const distance = Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2));
      if (distance < bestDistance) {
        best = slot;
        bestDistance = distance;
      }
    }
    return best;
  }

  // Dónde queda el centro del producto arrastrado.
  // Con el dedo se sube un poco para que la mano no lo tape.
  function dropPoint(event) {
    const lift = event.pointerType === 'touch' ? drag.height * 0.6 : 0;
    return { x: event.clientX, y: event.clientY - lift };
  }

  // Mueve la copia a su posición.
  function follow(event) {
    const { x, y } = dropPoint(event);
    drag.ghost.style.left = `${x - drag.width / 2}px`;
    drag.ghost.style.top = `${y - drag.height / 2}px`;
  }

  // Resalta el espacio sobre el que está el producto.
  function setTarget(slot) {
    drag.target?.classList.remove('slot--target');
    drag.target = slot;
    slot?.classList.add('slot--target');
  }

  // Limpia el arrastre. También se usa para cancelarlo desde game.js.
  function finish() {
    if (!drag) return;
    setTarget(null);
    drag.ghost.remove();
    drag.source.classList.remove('product--origin');
    drag = null;
  }

  // Tomar un producto (solo botón principal y un arrastre a la vez).
  container.addEventListener('pointerdown', (event) => {
    // Basta tocar el espacio: es más fácil que acertar justo en el dibujo
    const source = event.target.closest('.slot')?.querySelector('.product');
    if (!source || drag || event.button !== 0 || !canDrag()) return;
    event.preventDefault();

    const { width, height } = source.getBoundingClientRect();
    // Crear la copia que seguirá al puntero.
    const ghost = source.cloneNode();
    ghost.className = 'product product--ghost';
    ghost.style.width = `${width}px`;
    ghost.style.height = `${height}px`;
    document.body.append(ghost);
    source.classList.add('product--origin');

    drag = {
      id: event.pointerId,
      from: Number(source.parentElement.dataset.index),
      source, ghost, width, height, target: null,
      startX: event.clientX, startY: event.clientY,
    };
    follow(event);
  });

  // Se escucha en window para no perder el puntero fuera del tablero.
  window.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return;
    follow(event);
    setTarget(slotAt(dropPoint(event)));
  });

  // Soltar el producto.
  window.addEventListener('pointerup', (event) => {
    if (event.pointerId !== drag?.id) return;
    // Un toque sin arrastrar no mueve nada
    const moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 8;
    const target = moved ? slotAt(dropPoint(event)) : null;
    const { from } = drag;
    finish();
    // Soltar fuera de un espacio permitido: el producto regresa a su lugar
    if (target && Number(target.dataset.index) !== from) {
      onMove(from, Number(target.dataset.index));
    }
  });

  // El sistema canceló el toque (por ejemplo, por una notificación).
  window.addEventListener('pointercancel', (event) => {
    if (event.pointerId === drag?.id) finish();
  });

  // Mantener el dedo presionado no debe abrir el menú del navegador
  container.addEventListener('contextmenu', (event) => event.preventDefault());

  return { cancel: finish };
}
