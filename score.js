/**
 * score.js — Puntuación.
 *
 * Cada trío vale 100 puntos. Si el siguiente se forma antes de 8 segundos,
 * hay combo: +50, +100 y como máximo +150.
 */
// Valores que puedes ajustar.
const BASE = 100;
const BONUS = 50;
const COMBO_SECONDS = 8;
const MAX_COMBO = 3; // tope: +150 por trío

// "element" es donde se escribe la puntuación en pantalla.
export function createScore(element) {
  let total = 0;
  let combo = 0;
  let lastTime = null;

  const show = () => { element.textContent = total; };

  return {
    // Suma un trío y devuelve { points, combo }.
    // elapsed: segundos jugados, para que la pausa no rompa el combo.
    addMatch(elapsed) {
      combo = lastTime !== null && elapsed - lastTime <= COMBO_SECONDS ? Math.min(combo + 1, MAX_COMBO) : 0;
      lastTime = elapsed;
      const points = BASE + combo * BONUS;
      total += points;
      show();
      return { points, combo };
    },
    // Pone todo en cero al cargar un nivel.
    reset() {
      total = 0;
      combo = 0;
      lastTime = null;
      show();
    },
    // Permite leer score.total sin poder modificarlo desde fuera.
    get total() { return total; },
  };
}
