/**
 * matching.js — Detección de tríos.
 *
 * Responsabilidad: decir qué filas tienen tres productos iguales.
 * No modifica el tablero. Como cada fila pertenece a un solo organizador,
 * nunca se combinan productos de organizadores distintos.
 */
import { COLS, rowSlots } from './shelves.js';

// true si la fila tiene un producto y los otros dos son iguales a él.
export function isMatch(board, row) {
  const [first, ...others] = rowSlots(row).map((i) => board[i].product);
  return Boolean(first) && others.every((product) => product === first);
}

// Devuelve los números de todas las filas completas, por ejemplo [2, 7].
export function findMatches(board) {
  const rows = Array.from({ length: board.length / COLS }, (_, row) => row);
  return rows.filter((row) => isMatch(board, row));
}
