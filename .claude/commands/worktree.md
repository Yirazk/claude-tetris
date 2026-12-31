---
description: Crea un git worktree en .trees/[nombre] y ejecuta ahí la tarea, aislada del código principal
argument-hint: <tarea a realizar> (opcional: nombre del worktree)
---

Vas a realizar una tarea dentro de un worktree propio, sin tocar el código principal.

Petición del usuario:

$ARGUMENTS

Si la petición está vacía, pregunta qué hay que hacer y no crees nada todavía.

## 1. Elegir el nombre

- Si el usuario indica un nombre, úsalo (si git no lo admite como nombre de rama, ajústalo lo mínimo y avisa).
- Si no, dedúcelo de la tarea: corto, descriptivo, en minúsculas y con guiones (por ejemplo, `pieza-fantasma`).

## 2. Crear el worktree

Desde la raíz del repositorio principal:

```bash
git worktree add .trees/[nombre]
```

Esto crea además la rama `[nombre]` a partir del `HEAD` actual.

- Antes, revisa `git worktree list` y `git branch --list [nombre]`.
- Si el nombre lo elegiste tú y ya existe el worktree o la rama, usa otro.
- Si el nombre lo pidió el usuario y ya existe, pregúntale si quiere continuar en él o usar otro. No borres ni sobrescribas nada.
- Los cambios sin commit del código principal no pasan al worktree. Si los hay y afectan a la tarea, avisa.

## 3. Ejecutar la tarea de forma aislada

- Lee y modifica archivos solo dentro de `.trees/[nombre]/`, usando rutas que incluyan esa carpeta.
- Ejecuta los comandos ahí (`git -C .trees/[nombre] ...`, `node --check .trees/[nombre]/game.js`).
- No modifiques, añadas ni hagas commit de nada en el código principal ni en otros worktrees.
- Respeta las instrucciones de `CLAUDE.md`.
- No hagas commit, push, merge ni elimines el worktree salvo que el usuario lo pida.

## 4. Informar

Al terminar, indica el nombre y la ruta del worktree, la rama, qué cambiaste, cómo probarlo (abrir `.trees/[nombre]/index.html`) y qué queda pendiente.
