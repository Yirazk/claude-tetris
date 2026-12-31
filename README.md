# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Skins](#skins)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Menú de pausa** (reanudar, reiniciar y ver controles) y **Game Over** con opción de reinicio.
- **Tema claro/oscuro** y **skins** seleccionables, con la preferencia guardada en el navegador.
- **Nivel inicial** seleccionable (1 a 10) para la próxima partida.
- **Pantalla de inicio** con botón **Jugar**: la partida no empieza hasta pulsarlo.
- **Tabla de records** local: top 5 con nombre, mejor combo y líneas máximas.

---

## Records

Se guardan en el navegador (`localStorage`, clave `records`) y se muestran en un panel a la izquierda del tablero, visible en la pantalla de inicio, durante la partida y en Game Over (en ventanas estrechas pasa debajo del juego).

- **Top 5** ordenado por puntuación, con nombre, puntos, líneas y nivel. Si tu puntuación (mayor que 0) entra en la tabla, escribe tu nombre (máximo 12 caracteres) y pulsa `Enter` o **Guardar**. Si reinicias, recargas o cierras la página sin guardar, se guarda con lo escrito o como `Anónimo`.
- **Mejor combo**: máximo de piezas consecutivas fijadas que limpian al menos una línea.
- **Líneas máximas** en una sola partida.
- **Borrar records** elimina todo, previa confirmación.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

Al abrir la página se muestra la pantalla de inicio; pulsa **Jugar** para empezar. Hasta entonces las teclas del juego no hacen nada.

| Tecla        | Acción                            |
| ------------ | --------------------------------- |
| `←` / `→`    | Mover la pieza horizontalmente    |
| `↑` o `X`    | Rotar la pieza en sentido horario |
| `↓`          | Soft drop (bajar más rápido)      |
| `Espacio`    | Hard drop (caída instantánea)     |
| `P` o `Esc`  | Abrir / cerrar el menú de pausa   |

### Menú de pausa

Al pausar se abre un menú con:

- **Reanudar**: vuelve a la partida (recibe el foco al abrir el menú).
- **Reiniciar**: empieza una partida nueva sin recargar la página.
- **Ver controles**: despliega la lista de teclas dentro del menú.

Mientras el menú está abierto, ninguna tecla mueve la pieza. Al volver a la partida, las teclas que ya estaban pulsadas no se repiten hasta soltarlas.

---

## Skins

El selector de la esquina superior derecha cambia la apariencia completa (piezas, tablero, página, panel y botones) sin recargar, incluso en mitad de una partida. La elección se guarda en `localStorage` (clave `skin`).

| Skin      | Aspecto                                       | Tema claro/oscuro         |
| --------- | --------------------------------------------- | ------------------------- |
| Retro     | Bloques cuadrados y colores planos (original) | Ambos                     |
| Neon      | Fondo negro y piezas con resplandor           | Siempre oscuro (bloquea el botón de tema) |
| Pastel    | Colores suaves y bordes redondeados           | Ambos                     |
| Pixel art | Textura pixelada sobre cada bloque            | Ambos                     |

En los overlays de pausa y **Game Over** hay un selector de **Nivel inicial** (1 a 10). El cambio se aplica a la próxima partida, no a la que está en curso. Al elegir un valor con el ratón, el selector suelta el foco; con el teclado se elige con las flechas y se sale con `Enter`, `Espacio`, `Escape` o `Tab`.

---

## Cómo funciona

El juego se compone de cuatro archivos que cooperan:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel lateral con `SCORE`, `LINES`, `LEVEL`, vista de la siguiente pieza y la lista de controles.
- Una pantalla de inicio (`#start-screen`) con el título y el botón **Jugar**.
- Un menú de pausa (`#pause-menu`) y un overlay para el **GAME OVER** (`#overlay`).

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays.

### 3. `game.js`

Contiene toda la lógica del juego. A grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color (1–7) que identifica la pieza.
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición + reverso de filas (`rotateCW`).
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía en la cima.
- **Puntuación**: usa la tabla clásica `[0, 100, 300, 500, 800]` multiplicada por el nivel actual; el hard drop suma 2 puntos por celda recorrida y el soft drop 1 punto por fila.
- **Nivel y velocidad**: el nivel es el nivel inicial de la partida + `floor(lines / 10)`; la velocidad de caída (`dropIntervalFor`) es `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja con `globalAlpha = 0.2`.

### 4. `skins.js`

Define `SKINS` (etiqueta, colores y función de dibujo de cada skin) y la skin activa, `currentSkin`. Se carga antes que `game.js`, cuyo `drawBlock` delega en ella; si una skin no define un color se usa el de `COLORS`. Los colores de la página se cambian en `style.css` con los selectores `[data-skin="…"]`.

### 5. `records.js`

Gestiona la tabla de records: lee y escribe en `localStorage` (tolerando datos corruptos), pinta la tabla en cada elemento `[data-records]` y controla el formulario del nombre. Se carga antes que `game.js`, que lo avisa al terminar (`Records.gameOver`) y al empezar (`Records.newGame`) cada partida.

### Flujo del juego

```
carga de la página
  └─ tablero vacío y pantalla de inicio (started = false)
        ↓ botón Jugar
init()
  ├─ started = true
  ├─ createBoard()                  → matriz vacía
  ├─ next = randomPiece()
  ├─ spawn()                        → mueve next a current y genera nueva next
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ acumula dt
     ├─ si dt ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop)

   keydown → mover / rotar / soft-drop / hard-drop / menú de pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), se dispara `endGame()` y se muestra el overlay de **Game Over**.

---

## Tecnologías

- **HTML5** — marcado y dos elementos `<canvas>` (tablero y vista previa).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html      # Estructura del DOM y canvas
├── style.css       # Estilos del juego, temas y skins
├── skins.js        # Colores y dibujo de cada skin
├── game.js         # Toda la lógica del Tetris
├── records.js      # Tabla de records en localStorage
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear en `game.js`:

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `COLORS`       | Paleta base (skin Retro y respaldo)      | 7 colores             |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `MAX_START_LEVEL` | Nivel inicial más alto seleccionable  | `10`                  |
| `dropIntervalFor` | Velocidad de caída en ms según nivel  | `1000` en el nivel 1  |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
