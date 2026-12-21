# Escaque · Entrenador de ajedrez con Stockfish

Aplicación web para aprender ajedrez jugando: el motor Stockfish funciona dentro del navegador y un entrenador explica cada jugada.

## Qué incluye

- Seis niveles contra la máquina (Peón, Caballo, Alfil, Torre, Dama y Rey; de unos 500 a 2000 puntos Elo aproximados) que se desbloquean al ganar.
- Cuatro modos de entrenador: guiado, con pistas graduales, solo revisión y examen.
- Rutina para pensar antes de mover (jaques, capturas y peligros) y comentario de cada jugada, de «La mejor» a «Error grave».
- 12 ejercicios tácticos (mates, ataque doble, clavada, enfilada, coronación).
- Progreso: puntaje, precisión por partida e historial.
- Dos jugadores en el mismo dispositivo o en línea con un código de partida.
- 8 tableros y 5 juegos de piezas, incluido uno con las iniciales en español.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Página y estilos |
| `app.js` | Lógica de la aplicación y del entrenador |
| `chess.js` | Reglas del ajedrez ([chess.js](https://github.com/jhlywa/chess.js) 0.10.3) |
| `engine.js` | Motor [Stockfish.js](https://github.com/nmrugg/stockfish.js) 10 (versión asm.js) |
| `pieces.js` | Piezas «Clásico» en SVG |

## Cómo usarla

Sirve la carpeta con cualquier servidor web estático, por ejemplo:

```bash
python3 -m http.server 8000
```

y abre `http://localhost:8000`. El motor se carga como Web Worker, por eso no funciona abriendo `index.html` directamente desde el disco.

El juego en línea, el guardado del progreso en la cuenta y las explicaciones de Claude usan las capacidades de los artefactos de claude.ai. Fuera de claude.ai la app funciona igual, pero sin esas tres funciones (el progreso queda guardado en el navegador).

## Créditos y licencias

- Stockfish.js: GPL v3.
- chess.js: licencia BSD de 2 cláusulas (Jeff Hlywa).
- Piezas «Clásico»: Colin M. L. Burnett, CC BY-SA 3.0 (tomadas de chessground).
