# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Comandos

Tetris en JavaScript vanilla con Canvas. No hay `package.json`, build, linter ni tests, y el proyecto no usa dependencias.

```bash
start index.html              # abrir el juego (Windows)
npx serve .                   # o servirlo en local
node --check game.js          # comprobar la sintaxis (igual con skins.js y records.js)
```

Los cambios se verifican jugando en el navegador.

## Arquitectura

Scripts clásicos (sin módulos) con estado global, cargados al final de `<body>` en este orden: `skins.js` (apariencia de los bloques), `records.js` (objeto `Records`: top 5 en `localStorage`) y `game.js` (todo lo demás). `index.html` define el DOM y `style.css` los temas y skins.

- **Índice de tipo de pieza:** el mismo número identifica la entrada en `PIECES`, el color en `COLORS` y el valor de cada celda de `board` (`0` = vacía). 1–7 son las clásicas; el resto, extra: `randomType` las sortea según `EXTRA_TYPES`/`EXTRA_WEIGHT`, y `SINGLE` solo sale como premio tras un Tetris.
- **Ciclo de partida:** al cargar no hay partida (`started = false`); `init()` es lo único que la empieza. `loop` → `lockPiece` → `isTSpin`, `merge`, `clearLines` (puntúa y devuelve las líneas), `spawn` → `endGame`, que avisa a `Records.gameOver`. `endGame` puede ejecutarse dentro del propio fotograma.
- **Dos contadores de combo:** `combo` (puntuación y panel) y `comboRun`/`maxComboRun` (records).
- **Overlays:** `#start-screen`, `#pause-menu` y `#overlay` (game over). Los elementos `[data-start-level]` y `[data-records]` se rellenan por JS en todos los que existan.
- **Nivel:** `startLevel` es la elección para la próxima partida; `init()` la copia a `gameStartLevel`.
- **Apariencia:** `drawBlock` delega en `SKINS[currentSkin]`; `[data-theme]` y `[data-skin]` redefinen variables CSS (usar `--accent`, `--btn-fg`, etc.). El canvas no hereda CSS: `updateGridColor` copia `--grid`.
- **Tamaños:** `COLS`, `ROWS` y `BLOCK` deben coincidir con `width`/`height` de `#board`. La vista previa asume 4×4 celdas de 30 px.
- **Teclado:** el manejador está en `document`; ignora campos de formulario y las teclas que seguían pulsadas al salir de la pausa. Los controles visibles durante la partida deben soltar el foco (`blur()`).
- **Claves de `localStorage`:** `theme`, `skin`, `records`.

## Convenciones

- Los textos de la interfaz, los comentarios y el README están en español.
- Los mensajes de commit usan Conventional Commits en inglés (`feat:`, `fix:`, `ci:`).
- El README describe controles, mecánicas y constantes ajustables: actualizarlo si cambian.

## GitHub Actions

En `.github/workflows/`:

- `claude-code-review.yml`: revisión automática de cada PR.
- `claude.yml`: responde a menciones `@claude` en issues y PRs.
- `claude-issue-triage.yml`: etiqueta y diagnostica issues. Solo actúa si el autor del evento tiene permiso de escritura, y separa el análisis (solo lectura) de la publicación (`issues: write`). El texto del issue se pasa a Claude como archivo, nunca interpolado en el prompt ni en el shell; mantener esa separación al modificarlo.
