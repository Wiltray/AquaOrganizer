/**
 * products.js — Catálogo de productos.
 *
 * Responsabilidad: saber qué productos existen, crear sus imágenes y mostrar
 * los siguientes. Para añadir un producto, agrega una línea a PRODUCTS y su
 * PNG a la carpeta; revisa después la dificultad, porque habrá más tipos.
 */
// Carpeta de imágenes (la ruta se cuenta desde index.html).
const FOLDER = 'assets/images/products';

// Cada clave (id) es lo que se guarda en el tablero.
export const PRODUCTS = {
  botella:    { name: 'Botella',                 image: `${FOLDER}/Item1.png` },
  reciclaje:  { name: 'Contenedor de reciclaje', image: `${FOLDER}/Item2.png` },
  carton:     { name: 'Cartón',                  image: `${FOLDER}/Item3.png` },
  garrafon:   { name: 'Garrafón',                image: `${FOLDER}/Item4.png` },
  regadera:   { name: 'Regadera',                image: `${FOLDER}/Item5.png` },
  atomizador: { name: 'Atomizador',              image: `${FOLDER}/Item6.png` },
};

// Crea la lista de un nivel, de tres en tres, para que siempre se pueda
// eliminar todo. Recorre los tipos en orden: con 8 tríos y 6 productos,
// los dos primeros se repiten. El resultado se mezcla en game.js.
export function createProductList(trios) {
  const ids = Object.keys(PRODUCTS);
  return Array.from({ length: trios }, (_, i) => ids[i % ids.length])
    .flatMap((id) => [id, id, id]);
}

// Devuelve un elemento <img> del producto indicado.
export function createProductImage(id) {
  const img = document.createElement('img');
  img.className = 'product';
  img.src = PRODUCTS[id].image;
  img.alt = PRODUCTS[id].name;
  img.draggable = false;
  return img;
}

// Muestra los tres productos que entrarán cuando se vacíe una fila.
export function renderNext(container, counter, reserve) {
  container.replaceChildren(...reserve.slice(0, 3).map(createProductImage));
  counter.textContent = reserve.length ? `En reserva: ${reserve.length}` : 'Sin reserva';
}
