'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - pale blue
  '#ffb74d', // L - orange
  '#f06292', // + - pink
  '#4db6ac', // U - teal
  '#a1887f', // Y - brown
  '#fff176', // single 1x1 - light yellow
  '#b0bec5', // hueca 3x3 - grey
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[0,8,0],[8,8,8],[0,8,0]],                  // + (extra)
  [[9,0,9],[9,0,9],[9,9,9]],                  // U (extra)
  [[10,0,10],[0,10,0],[0,10,0]],              // Y (extra)
  [[11]],                                      // single 1x1 (recompensa tras Tetris)
  [[12,12,12],[12,0,12],[12,12,12]],          // 3x3 hueca (reto)
];

const SINGLE = 11;
// Piezas extra que salen al azar (la single solo sale como recompensa).
// Peso 1 = pieza normal; las extra pesan algo menos.
const EXTRA_TYPES = [8, 9, 10, 12];
const EXTRA_WEIGHT = 0.6;

const LINE_SCORES = [0, 100, 300, 500, 800];
const MAX_START_LEVEL = 10;
const TSPIN_SCORES = [400, 800, 1200, 1600]; // T-spin con 0..3 líneas
const COMBO_BONUS = 50;
const PERFECT_CLEAR_BONUS = 2000;
const T_TYPE = 3;

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const fxEl = document.getElementById('fx');
const comboEl = document.getElementById('combo');
const muteBtn = document.getElementById('mute-toggle');
const pauseMenu = document.getElementById('pause-menu');
const resumeBtn = document.getElementById('resume-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const pauseControlsBtn = document.getElementById('pause-controls-btn');
const pauseControls = document.getElementById('pause-controls');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let startLevel = 1; // nivel elegido para la próxima partida
let gameStartLevel; // nivel inicial de la partida en curso
let started = false; // false hasta que se pulsa Jugar en la pantalla de inicio
let comboRun, maxComboRun; // piezas seguidas que limpian líneas: actual y máximo de la partida
let combo = -1, backToBack = false, lastMoveRotation = false, muted = false, audioCtx = null;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomType() {
  const total = 7 + EXTRA_TYPES.length * EXTRA_WEIGHT;
  let roll = Math.random() * total;
  if (roll < 7) return Math.floor(roll) + 1;
  roll -= 7;
  return EXTRA_TYPES[Math.min(EXTRA_TYPES.length - 1, Math.floor(roll / EXTRA_WEIGHT))];
}

function randomPiece(forcedType) {
  const type = forcedType || randomType();
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      lastMoveRotation = true;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function dropIntervalFor(lvl) {
  return Math.max(100, 1000 - (lvl - 1) * 90);
}

// T-spin: pieza T, último movimiento una rotación y >= 3 de las 4 esquinas del 3x3 ocupadas
function isTSpin() {
  if (current.type !== T_TYPE || !lastMoveRotation) return false;
  let filled = 0;
  for (const [dr, dc] of [[0, 0], [0, 2], [2, 0], [2, 2]]) {
    const x = current.x + dc, y = current.y + dr;
    if (x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x])) filled++;
  }
  return filled >= 3;
}

function clearLines(tspin) {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared || tspin) {
    const difficult = tspin || cleared === 4;
    let pts = tspin ? TSPIN_SCORES[cleared] : LINE_SCORES[cleared];
    const b2b = cleared > 0 && difficult && backToBack;
    if (b2b) pts = Math.floor(pts * 1.5);
    if (cleared) {
      backToBack = difficult;
      combo++;
      pts += Math.max(0, combo) * COMBO_BONUS;
    } else {
      combo = -1; // T-spin sin líneas: puntúa pero rompe el combo
    }
    const perfect = cleared > 0 && board.every(row => row.every(v => v === 0));
    if (perfect) pts += PERFECT_CLEAR_BONUS;
    score += pts * level;
    triggerEffects({ combo, tspin, b2b, cleared, perfect });
  } else {
    combo = -1;
    updateComboHUD();
  }
  if (cleared) {
    lines += cleared;
    level = gameStartLevel + Math.floor(lines / 10);
    dropInterval = dropIntervalFor(level);
    updateHUD();
  }
  return cleared;
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  if (gy !== current.y) lastMoveRotation = false;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    lastMoveRotation = false;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  const tspin = isTSpin();
  merge();
  const cleared = clearLines(tspin);
  comboRun = cleared ? comboRun + 1 : 0;
  maxComboRun = Math.max(maxComboRun, comboRun);
  lastMoveRotation = false;
  // Recompensa: tras un Tetris la siguiente ficha es la single 1x1
  if (cleared === 4) next = randomPiece(SINGLE);
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

// ---- Efectos visuales y sonoros ----
function beep(freq, start, dur, type = 'square', vol = 0.06) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + start;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch (e) {}
}

function playEffectSound({ combo, tspin, b2b, cleared, perfect }) {
  const base = 440 * Math.pow(2, Math.min(Math.max(combo, 0), 12) / 12);
  beep(base, 0, 0.12);
  beep(base * 1.25, 0.08, 0.12);
  if (cleared >= 4 || tspin) beep(base * 1.5, 0.16, 0.18);
  if (b2b) beep(base * 2, 0.24, 0.18, 'triangle');
  if (perfect) [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.3 + i * 0.1, 0.2, 'triangle'));
}

function showPopup(text, cls) {
  const el = document.createElement('div');
  el.className = 'fx-popup ' + (cls || '');
  el.textContent = text;
  fxEl.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}

function triggerEffects(info) {
  const names = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];
  if (info.tspin) showPopup(`T-SPIN${info.cleared ? ' ' + names[info.cleared] : ''}`, 'fx-tspin');
  else if (info.cleared === 4) showPopup('TETRIS', 'fx-tetris');
  if (info.b2b) showPopup('BACK-TO-BACK', 'fx-b2b');
  if (info.combo >= 1) showPopup(`COMBO x${info.combo + 1}`, 'fx-combo');
  if (info.perfect) showPopup('PERFECT CLEAR!', 'fx-perfect');
  if (info.cleared) {
    canvas.classList.remove('flash');
    void canvas.offsetWidth;
    canvas.classList.add('flash');
  }
  updateComboHUD();
  playEffectSound(info);
}

function updateComboHUD() {
  comboEl.textContent = combo >= 1 ? `x${combo + 1}` : '-';
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const skin = SKINS[currentSkin];
  const color = skin.colors[colorIndex] || COLORS[colorIndex];
  context.globalAlpha = alpha ?? 1;
  skin.draw(context, x * size, y * size, size, color);
  context.globalAlpha = 1;
}

function drawGrid() {
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // sin partida no hay ficha; al terminar solo se muestra el tablero: la ficha nueva no cabe
  if (!started || gameOver) return;

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  if (!next) return;
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  draw(); // tablero final, incluida la última ficha fijada
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
  Records.gameOver({ score, lines, level, combo: maxComboRun }); // tras mostrar el overlay, para poder dar el foco
}

// teclas pulsadas durante la partida desde la última pausa: solo estas pueden autorrepetirse
const freshKeys = new Set();

function showControls(visible) {
  pauseControls.hidden = !visible;
  pauseControlsBtn.setAttribute('aria-expanded', String(visible));
}

function openPauseMenu() {
  freshKeys.clear();
  showControls(false);
  pauseMenu.classList.remove('hidden');
  resumeBtn.focus();
}

function closePauseMenu() {
  if (pauseMenu.contains(document.activeElement)) document.activeElement.blur();
  pauseMenu.classList.add('hidden');
}

function togglePause() {
  if (!started || gameOver) return;
  paused = !paused;
  if (paused) {
    cancelAnimationFrame(animId);
    openPauseMenu();
  } else {
    closePauseMenu();
    lastTime = performance.now();
    loop(lastTime);
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      lastMoveRotation = false;
    } else {
      lockPiece();
    }
  }
  if (gameOver) return; // endGame() no puede cancelar el fotograma que se está ejecutando
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  started = true;
  Records.newGame();
  comboRun = 0;
  maxComboRun = 0;
  board = createBoard();
  score = 0;
  lines = 0;
  gameStartLevel = startLevel;
  level = gameStartLevel;
  paused = false;
  gameOver = false;
  dropInterval = dropIntervalFor(level);
  combo = -1;
  backToBack = false;
  lastMoveRotation = false;
  fxEl.textContent = '';
  updateComboHUD();
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  closePauseMenu();
  freshKeys.clear();
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.target.closest?.('input, select, textarea')) return;
  if (!started) return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (!e.repeat) togglePause();
    return;
  }
  if (paused) {
    // una tecla mantenida desde la partida no debe activar el botón enfocado
    if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) e.preventDefault();
    return;
  }
  if (gameOver) return;
  if (!e.repeat) freshKeys.add(e.code);
  else if (!freshKeys.has(e.code)) {
    if (e.code === 'Space') e.preventDefault();
    return;
  }
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) { current.x--; lastMoveRotation = false; }
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) { current.x++; lastMoveRotation = false; }
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);
resumeBtn.addEventListener('click', togglePause);
pauseRestartBtn.addEventListener('click', init);
pauseControlsBtn.addEventListener('click', () => showControls(pauseControls.hidden));

muteBtn.addEventListener('click', () => {
  muted = !muted;
  muteBtn.setAttribute('aria-pressed', String(muted));
  muteBtn.textContent = muted ? '🔇' : '🔊';
  muteBtn.blur(); // evita que Space active el botón
});

// ---- Nivel inicial ----
// Rellena cada hueco [data-start-level] con un selector; todos comparten startLevel.
const startLevelSelects = Array.from(document.querySelectorAll('[data-start-level]'), slot => {
  const label = document.createElement('label');
  label.className = 'start-level';
  const select = document.createElement('select');
  for (let n = 1; n <= MAX_START_LEVEL; n++) select.add(new Option(n, n));
  select.value = startLevel;
  let usingKeyboard = false;
  select.addEventListener('pointerdown', () => { usingKeyboard = false; });
  select.addEventListener('change', () => {
    startLevel = Number(select.value);
    for (const other of startLevelSelects) other.value = startLevel;
    // con ratón devuelve ya el teclado al juego; con flechas se sigue eligiendo
    if (!usingKeyboard) select.blur();
  });
  select.addEventListener('keydown', e => {
    usingKeyboard = true;
    if (['Enter', 'Space', 'Escape', 'KeyP'].includes(e.code)) {
      e.preventDefault(); // Space no debe desplegar la lista
      select.blur();
    }
  });
  label.append('Nivel inicial', select);
  slot.append(label);
  return select;
});

// ---- Pantalla de inicio ----
const startScreen = document.getElementById('start-screen');
const playBtn = document.getElementById('play-btn');

playBtn.addEventListener('click', () => {
  startScreen.classList.add('hidden');
  playBtn.blur(); // evita que Space active el botón
  init();
});

// ---- Tema claro/oscuro y skins ----
const themeBtn = document.getElementById('theme-toggle');
const skinSelect = document.getElementById('skin-select');
let gridColor = '#22222e';

function updateGridColor() {
  gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim() || gridColor;
}

// Redibuja con el aspecto actual, haya o no una partida empezada
function redraw() {
  if (board && current) {
    draw();
  } else {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();
  }
  if (next) drawNext();
}

function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  themeBtn.setAttribute('aria-pressed', String(t === 'light'));
  themeBtn.textContent = t === 'light' ? '☀️' : '🌙';
  updateGridColor();
  try { localStorage.setItem('theme', t); } catch (e) {}
}

themeBtn.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  redraw(); // actualiza la rejilla si el juego está en pausa
  themeBtn.blur(); // evita que Space active el botón
  if (paused) resumeBtn.focus(); // el menú de pausa conserva el foco
});

function applySkin(name) {
  currentSkin = Object.hasOwn(SKINS, name) ? name : 'retro';
  document.documentElement.dataset.skin = currentSkin;
  skinSelect.value = currentSkin;
  // Neon es siempre oscuro: se bloquea el botón sin tocar el tema elegido
  themeBtn.disabled = currentSkin === 'neon';
  updateGridColor();
  redraw();
}

for (const [id, skin] of Object.entries(SKINS)) {
  skinSelect.add(new Option(skin.label, id));
}

skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value);
  try { localStorage.setItem('skin', currentSkin); } catch (e) {}
  skinSelect.blur(); // evita que las flechas cambien la skin durante la partida
});

// Si el selector conserva el foco (se cerró sin elegir), una tecla de juego lo suelta
skinSelect.addEventListener('keydown', e => {
  if (!['KeyP', 'KeyX', 'Space', 'Escape'].includes(e.code)) return;
  e.preventDefault(); // evita que la tecla abra la lista o elija otra skin
  skinSelect.blur();
});

let savedTheme = 'dark';
try { savedTheme = localStorage.getItem('theme') === 'light' ? 'light' : 'dark'; } catch (e) {}
applyTheme(savedTheme);

let savedSkin = 'retro';
try { savedSkin = localStorage.getItem('skin'); } catch (e) {}
applySkin(savedSkin);

// tablero vacío de fondo: la partida no empieza hasta pulsar Jugar
board = createBoard();
started = false;
draw();
