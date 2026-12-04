/**
 * main.js — Punto de entrada.
 *
 * Es el único script que carga index.html. Busca los elementos de la página
 * y se los entrega a game.js. Aquí no hay reglas del juego.
 */
import { startGame } from './game.js';

// Atajo para buscar un elemento por su selector CSS.
const $ = (selector) => document.querySelector(selector);

// Si cambias un id en index.html, cámbialo también aquí.
startGame({
  board: $('#board'),
  time: $('#time'),
  score: $('#score'),
  pause: $('#pause'),
  level: $('#level'),
  goal: $('#goal'),
  progress: $('#progress'),
  percent: $('#percent'),
  next: $('#next'),
  remaining: $('#remaining'),
  message: $('#message'),
  overlay: $('#overlay'),
  title: $('#overlay-title'),
  text: $('#overlay-text'),
  mainButton: $('#overlay-main'),
  restartButton: $('#overlay-restart'),
});

// En pantallas táctiles, el primer toque a un botón pide pantalla completa y
// orientación horizontal. Si el navegador no lo permite (como en iPhone),
// el juego sigue funcionando normalmente.
$('#overlay-main').addEventListener('click', async () => {
  if (!window.matchMedia('(pointer: coarse)').matches || document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen();
    await screen.orientation.lock('landscape');
  } catch {
    // No disponible en este dispositivo: no pasa nada.
  }
});
