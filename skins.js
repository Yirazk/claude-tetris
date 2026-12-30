'use strict';

// Skins: cada una define etiqueta, colores por tipo de pieza y cómo dibujar un bloque.
// Si una skin no define el color de un índice, drawBlock usa COLORS[i] (game.js).
// draw(context, x, y, size, color) recibe x, y en píxeles; el alpha ya viene aplicado.

// Textura de la skin Pixel art: 'l' aclara, 'd' oscurece, '.' deja el color base
const PIXEL_PATTERN = [
  'llllll.',
  'l.....d',
  'l.ll..d',
  'l.l..dd',
  'l....dd',
  'l..ddd.',
  '.dddddd',
];

// Rectángulo redondeado; en navegadores sin roundRect queda con esquinas rectas
function roundedPath(context, x, y, w, h, radius) {
  if (context.roundRect) context.roundRect(x, y, w, h, radius);
  else context.rect(x, y, w, h);
}

const SKINS = {
  retro: {
    label: 'Retro',
    colors: [],
    draw(context, x, y, size, color) {
      context.fillStyle = color;
      context.fillRect(x + 1, y + 1, size - 2, size - 2);
      // highlight
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x + 1, y + 1, size - 2, 4);
    },
  },

  neon: {
    label: 'Neon',
    colors: [null, '#00f0ff', '#fff200', '#d400ff', '#00ff66', '#ff1f4f', '#2f7bff', '#ff8a00'],
    draw(context, x, y, size, color) {
      context.save(); // restore() deja shadowBlur como estaba
      context.shadowColor = color;
      context.shadowBlur = size * 0.6;
      context.fillStyle = color;
      context.fillRect(x + 3, y + 3, size - 6, size - 6);
      context.shadowBlur = 0;
      context.fillStyle = 'rgba(0,0,0,0.55)';
      context.fillRect(x + 6, y + 6, size - 12, size - 12);
      context.restore();
    },
  },

  pastel: {
    label: 'Pastel',
    colors: [null, '#a8e6ef', '#ffe9a8', '#d9bbf0', '#bfe8c2', '#f7b7b7', '#bcd4f6', '#ffd3a8'],
    draw(context, x, y, size, color) {
      context.fillStyle = color;
      context.beginPath();
      roundedPath(context, x + 1.5, y + 1.5, size - 3, size - 3, size * 0.3);
      context.fill();
      // brillo suave en la parte superior
      context.fillStyle = 'rgba(255,255,255,0.4)';
      context.beginPath();
      roundedPath(context, x + 6, y + 4, size - 12, size * 0.2, size * 0.1);
      context.fill();
    },
  },

  pixel: {
    label: 'Pixel art',
    colors: [null, '#29adff', '#ffcc27', '#a356c4', '#00b843', '#e8384f', '#6f86d6', '#ff8f1f'],
    draw(context, x, y, size, color) {
      context.fillStyle = color;
      context.fillRect(x + 1, y + 1, size - 2, size - 2);
      const px = (size - 2) / PIXEL_PATTERN.length;
      PIXEL_PATTERN.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '.') continue;
          context.fillStyle = row[c] === 'l' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.3)';
          context.fillRect(x + 1 + c * px, y + 1 + r * px, px, px);
        }
      });
    },
  },
};

let currentSkin = 'retro';
