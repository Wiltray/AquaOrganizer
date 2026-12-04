/**
 * shelves.js — Los organizadores.
 *
 * Responsabilidad: guardar el estado de los 36 espacios y dibujarlos.
 *
 * El tablero es un arreglo plano de 36 elementos. Cada 3 elementos seguidos
 * forman una fila:
 *   fila 0 = espacios 0,1,2    fila 1 = espacios 3,4,5    ...
 *   Las filas 0-3 son del organizador azul, 4-7 del morado y 8-11 del turquesa.
 * Cada elemento es { shelf, row, col, product }; product es un id o null.
 */
import { createProductImage } from './products.js';

// Tamaño del tablero: 3 organizadores x 4 filas x 3 columnas.
const SHELVES = 3;
const ROWS = 4;
export const COLS = 3;

// Medidas en píxeles de la imagen del escenario.
// Si cambias el fondo, ajusta estos tres valores.
const BG = { width: 1672, height: 941 };
// Centro horizontal de cada columna, por organizador.
const COLUMN_X = [[405, 502, 600], [791, 888, 985], [1185, 1282, 1380]];
// Altura donde se apoyan los productos en cada estante.
const ROW_Y = [350, 505, 655, 797]; // base de cada estante

// Crea los 36 espacios vacíos.
export function createBoard() {
  const board = [];
  for (let shelf = 0; shelf < SHELVES; shelf++) {
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        board.push({ shelf, row, col, product: null });
      }
    }
  }
  return board;
}

// Funciones de consulta:
// rowOf: a qué fila pertenece un espacio
// rowSlots: los 3 índices de una fila
// isRowEmpty / isBoardEmpty: ¿está vacía la fila / todo el tablero?
export const rowOf = (index) => Math.floor(index / COLS);
export const rowSlots = (row) => Array.from({ length: COLS }, (_, i) => row * COLS + i);
export const isRowEmpty = (board, row) => rowSlots(row).every((i) => !board[i].product);
export const isBoardEmpty = (board) => board.every((slot) => !slot.product);

// Mezcla una lista (algoritmo Fisher-Yates). Modifica la lista original.
export function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Reparte al azar los productos y los espacios libres.
export function fillBoard(board, products) {
  const cells = shuffle([...products, ...Array(board.length - products.length).fill(null)]);
  board.forEach((slot, i) => { slot.product = cells[i]; });
}

// Intercambia dos espacios. Si el destino está vacío, equivale a mover.
export function moveProduct(board, from, to) {
  [board[from].product, board[to].product] = [board[to].product, board[from].product];
}

// Vacía los 3 espacios de una fila.
export function clearRow(board, row) {
  rowSlots(row).forEach((i) => { board[i].product = null; });
}

// Pasa hasta tres productos de la reserva a una fila.
// splice los quita de la reserva, así no se repiten.
export function refillRow(board, row, reserve) {
  const incoming = reserve.splice(0, COLS);
  rowSlots(row).forEach((slot, i) => { board[slot].product = incoming[i] ?? null; });
}

// Redibuja todo el tablero a partir del estado.
// effects indica qué animación usar: { índice: "drop" | "appear" }
export function renderBoard(container, board, effects = {}) {
  container.replaceChildren(...board.map((slot, index) => {
    const element = document.createElement('div');
    element.className = 'slot';
    element.dataset.index = index;
    // Convierte píxeles del fondo a porcentajes para que se adapte a la pantalla.
    // 2.7 y 13 son la mitad del ancho y el alto total de .slot (game.css).
    element.style.left = `${(COLUMN_X[slot.shelf][slot.col] / BG.width) * 100 - 2.7}%`;
    element.style.top = `${(ROW_Y[slot.row] / BG.height) * 100 - 13}%`;

    if (slot.product) {
      const img = createProductImage(slot.product);
      if (effects[index]) img.classList.add(`product--${effects[index]}`);
      element.append(img);
    }
    return element;
  }));
}

// Aplica la animación de eliminación (animations.css) a una fila.
export function animateRow(container, row) {
  rowSlots(row).forEach((i) => {
    container.children[i].firstElementChild?.classList.add('product--match');
  });
}
