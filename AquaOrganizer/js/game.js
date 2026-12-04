/**
 * game.js — El "director" del juego.
 *
 * Responsabilidad: coordinar a los demás módulos. Decide qué nivel se juega,
 * qué pasa después de cada movimiento y cuándo se gana o se pierde.
 *
 * Ciclo de un turno:
 *   1. dragDrop.js avisa que se soltó un producto  -> play()
 *   2. shelves.js intercambia los dos espacios      -> moveProduct()
 *   3. matching.js busca filas completas            -> resolve()
 *   4. score.js suma puntos y shelves.js rellena filas vacías
 *   5. Si no queda nada en tablero ni en reserva    -> end()
 */
import { createProductList, renderNext } from './products.js';
import {
  createBoard, fillBoard, moveProduct, clearRow, refillRow, renderBoard,
  animateRow, shuffle, rowOf, isRowEmpty, isBoardEmpty,
} from './shelves.js';
import { enableDragDrop } from './dragDrop.js';
import { findMatches } from './matching.js';
import { createTimer } from './timer.js';
import { createScore } from './score.js';

// ---------- CONFIGURACIÓN DE NIVELES ----------
// Para ajustar la dificultad solo cambia estos números.
//   trios   : grupos de 3 iguales del nivel (productos totales = trios x 3)
//   onBoard : productos visibles al empezar (máximo 36; usa múltiplos de 3).
//             Los demás quedan en reserva. Más visibles = menos espacio libre.
//   seconds : tiempo disponible
//   goal    : puntuación mínima para ganar
const LEVELS = [
  { trios: 12, onBoard: 27, seconds: 60, goal: 1200 }, // 1
  { trios: 18, onBoard: 30, seconds: 80, goal: 2000 }, // 2
  { trios: 24, onBoard: 30, seconds: 100, goal: 2800 }, // 3
  { trios: 27, onBoard: 30, seconds: 120, goal: 3300 }, // 4
  { trios: 30, onBoard: 30, seconds: 140, goal: 3800 }, // 5
  { trios: 33, onBoard: 33, seconds: 160, goal: 4300 }, // 6
  { trios: 36, onBoard: 33, seconds: 180, goal: 4900 }, // 7
  { trios: 39, onBoard: 33, seconds: 200, goal: 5500 }, // 8
  { trios: 42, onBoard: 33, seconds: 210, goal: 6100 }, // 9
  { trios: 45, onBoard: 33, seconds: 220, goal: 6700 }, // 10
];

// Nivel con el que empieza el botón "Jugar".
// Cámbialo temporalmente (por ejemplo a 10) para probar un nivel y regrésalo a 1.
const START_LEVEL = 1;

// Consejos sobre el agua que aparecen al formar un trío.
const TIPS = [
  '¡Cierra la llave al cepillarte los dientes!',
  '¡Riega las plantas temprano o al atardecer!',
  '¡Repara las fugas: cada gota cuenta!',
  '¡Reutiliza tu botella!',
  '¡Separa tus residuos para reciclarlos!',
];

// Pausa sin congelar la página: se usa con "await" para esperar animaciones.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Prepara el juego. "ui" contiene los elementos del HTML que reúne main.js.
export function startGame(ui) {
  // Módulos con estado propio. Al llegar el tiempo a cero se pierde.
  const score = createScore(ui.score);
  const timer = createTimer(ui.time, () => end(false, 'Se acabó el tiempo.'));

  // ---------- Estado de la partida ----------
  // board: los 36 espacios (ver shelves.js)
  let board = createBoard();
  // reserve: productos que todavía no entran al tablero
  let reserve = [];
  // levelIndex empieza en 0, así que el nivel 1 es el índice 0
  let levelIndex = 0;
  // total y removed sirven para calcular el porcentaje de orden
  let total = 0;
  let removed = 0;
  let state = 'menu'; // 'menu' | 'playing' | 'paused' | 'over'
  let busy = false;   // true mientras corre una animación
  let session = 0;    // cambia al reiniciar y cancela animaciones pendientes
  // tipIndex: cuál es el siguiente consejo
  let tipIndex = 0;
  // Temporizador que oculta el mensaje de la gotita
  let messageTimeout;
  // Función que ejecuta el botón principal de la ventana emergente
  let mainAction;

  // Solo se puede arrastrar mientras se juega y no hay animaciones.
  const drag = enableDragDrop(ui.board, play, () => state === 'playing' && !busy);

  // Devuelve los consejos en orden y vuelve a empezar al terminar la lista,
  // así no se repite el mismo dos veces seguidas.
  function nextTip() {
    const tip = TIPS[tipIndex];
    tipIndex = (tipIndex + 1) % TIPS.length;
    return tip;
  }

  // Muestra un mensaje de la gotita durante 3.5 segundos.
  function say(text) {
    clearTimeout(messageTimeout);
    ui.message.textContent = text;
    ui.message.hidden = false;
    messageTimeout = setTimeout(() => { ui.message.hidden = true; }, 3500);
  }

  // Ventana emergente reutilizada para inicio, pausa, victoria y derrota.
  // "action" es lo que hará el botón principal.
  function showOverlay(title, text, button, action, canRestart = false) {
    ui.title.textContent = title;
    ui.text.textContent = text;
    ui.mainButton.textContent = button;
    ui.restartButton.hidden = !canRestart;
    ui.overlay.hidden = false;
    mainAction = action;
    ui.mainButton.focus();
  }

  // Actualiza la barra de progreso y el panel "Siguiente".
  function updatePanels() {
    const percent = Math.round((removed / total) * 100);
    ui.progress.style.width = `${percent}%`;
    ui.percent.textContent = `${percent}% de orden`;
    renderNext(ui.next, ui.remaining, reserve);
  }

  // Reparte los productos de un nivel. Vuelve a mezclar si el tablero
  // empezaría con un trío ya formado o con una fila completamente vacía.
  function dealLevel(level) {
    const all = createProductList(level.trios);
    do {
      shuffle(all);
      board = createBoard();
      fillBoard(board, all.slice(0, level.onBoard));
    } while (findMatches(board).length
      || board.some((_, i) => i % 3 === 0 && isRowEmpty(board, rowOf(i))));
    reserve = all.slice(level.onBoard);
    total = all.length;
  }

  // Deja un nivel listo (sin arrancar el reloj) y limpia la partida anterior.
  function loadLevel(index) {
    const level = LEVELS[index];
    session++;
    levelIndex = index;
    removed = 0;
    busy = false;
    drag.cancel();
    clearTimeout(messageTimeout);
    ui.message.hidden = true;
    score.reset();
    timer.reset(level.seconds);
    dealLevel(level);
    ui.level.textContent = `Nivel ${index + 1} de ${LEVELS.length}`;
    ui.goal.textContent = level.goal;
    renderBoard(ui.board, board);
    updatePanels();
  }

  // Empieza o continúa la partida.
  function resume() {
    state = 'playing';
    ui.overlay.hidden = true;
    timer.start();
  }

  // Carga un nivel y lo comienza de inmediato.
  function beginLevel(index) {
    loadLevel(index);
    resume();
    say(`Nivel ${index + 1}: ¡junta tres iguales en una fila!`);
  }

  // Detiene el reloj y cancela el arrastre en curso.
  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    timer.stop();
    drag.cancel();
    showOverlay('Pausa', 'Tómate un vaso de agua.', 'Continuar', resume, true);
  }

  // Termina el nivel y ofrece reintentar, avanzar o volver al principio.
  function end(won, reason) {
    state = 'over';
    timer.stop();
    drag.cancel();
    const summary = `${reason}\nPuntuación: ${score.total}`;

    if (!won) {
      showOverlay('¡Inténtalo otra vez!', summary, 'Reintentar', () => beginLevel(levelIndex));
    } else if (levelIndex < LEVELS.length - 1) {
      showOverlay('¡Nivel completado!', summary, 'Siguiente nivel', () => beginLevel(levelIndex + 1));
    } else {
      showOverlay('¡Ganaste!', `${summary}\n¡Eres un guardián del agua!`, 'Jugar de nuevo', () => beginLevel(0));
    }
  }

  // Elimina tríos y rellena filas vacías, repitiendo mientras haya cambios
  // (los productos nuevos pueden formar otro trío).
  // "emptied" son las filas que el jugador acaba de vaciar.
  // Es "async" para poder esperar a que terminen las animaciones.
  async function resolve(emptied) {
    // Si el jugador reinicia durante una espera, session cambia y se abandona.
    const current = session;
    busy = true;

    let matches = findMatches(board);
    // Repetir mientras haya tríos por eliminar o filas por rellenar.
    while (matches.length || emptied.length) {
      if (matches.length) {
        matches.forEach((row) => {
          const { points, combo } = score.addMatch(timer.elapsedSeconds);
          removed += 3;
          // Cada trío muestra un consejo, haya combo o no.
          const title = combo ? `¡Combo x${combo + 1}! +${points}` : `+${points} puntos`;
          say(`${title}\n${nextTip()}`);
          animateRow(ui.board, row);
        });
        // Si fue el último trío, el reloj se detiene antes de la animación
        if (removed === total) timer.stop();
        await wait(350);
        if (current !== session) return;
        matches.forEach((row) => clearRow(board, row));
        emptied.push(...matches);
      }

      // Rellenar desde la reserva las filas que quedaron vacías.
      const effects = {};
      emptied.splice(0).forEach((row) => {
        if (!reserve.length || !isRowEmpty(board, row)) return;
        refillRow(board, row, reserve);
        [0, 1, 2].forEach((col) => { effects[row * 3 + col] = 'appear'; });
      });
      renderBoard(ui.board, board, effects);
      updatePanels();
      matches = findMatches(board);
      if (matches.length) {
        await wait(450);
        if (current !== session) return;
      }
    }

    busy = false;
    // Nivel terminado: se gana solo si además se alcanzó la meta de puntos.
    if (state !== 'over' && isBoardEmpty(board) && !reserve.length) {
      const won = score.total >= LEVELS[levelIndex].goal;
      end(won, won ? '¡Todo en orden!' : 'Faltaron puntos. Haz tríos seguidos para ganar combos.');
    }
  }

  // Un movimiento del jugador: del espacio "from" al espacio "to".
  function play(from, to) {
    if (state !== 'playing' || busy) return;
    moveProduct(board, from, to);
    renderBoard(ui.board, board, { [from]: 'drop', [to]: 'drop' });
    const emptied = [rowOf(from)].filter((row) => isRowEmpty(board, row));
    resolve(emptied);
  }

  // ---------- Controles ----------
  ui.mainButton.addEventListener('click', () => mainAction());
  ui.restartButton.addEventListener('click', () => beginLevel(levelIndex));
  ui.pause.addEventListener('click', pause);
  // La tecla Esc pausa y continúa.
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (state === 'playing') pause();
    else if (state === 'paused') resume();
  });
  // Pausa automática al girar un celular o tableta a vertical.
  // Es la misma condición que muestra el aviso en main.css.
  window.matchMedia('(orientation: portrait) and (pointer: coarse)')
    .addEventListener('change', (event) => { if (event.matches) pause(); });
  // Pausa automática si el jugador cambia de pestaña.
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // Pantalla inicial, con el tablero visible detrás.
  loadLevel(START_LEVEL - 1);
  showOverlay(
    'AquaOrganizer',
    'Arrastra los productos y junta tres iguales en una fila.\nElimina todos antes de que termine el tiempo y alcanza la meta de puntos.',
    'Jugar',
    () => beginLevel(START_LEVEL - 1),
  );
}
