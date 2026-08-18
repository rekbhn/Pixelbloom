# Pixelbloom

A full-screen grid of squares that light up in random colors as the mouse passes over them, then slowly fade back to dark.

## Running it

No build step or dependencies to install. Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Using it

- Move the mouse across the board and cells light up in random colors, then fade back over two seconds.
- Hold the left mouse button and drag to draw. Painted cells keep their color and stop reacting to hover, so the design stays put.
- Switch the tool to **Erase** to rub out cells with the left button. The right mouse button always erases regardless of the selected tool, and **Clear drawing** wipes everything at once.
- The eraser dropdown sets how much a single pass removes: one cell, or a 3x3, 5x5, or 7x7 block centered on the cursor.
- **Export PNG** and **Export SVG** save the drawing, cropped to the painted cells. The PNG is rendered at 2x for a crisp raster; the SVG is real vector geometry you can scale or edit later.
- The menu in the top-left corner switches the cell shape (square, rounded square, dot, diamond, triangle, hexagon, star, plus), changes the cell size, and picks the ink color (a preset, any color from the custom picker, or random per cell). The ink color drives both the drawing and the hover trail. The `−` button collapses the menu.

## Files

- `index.html` — board container and control menu markup
- `style.css` — board, shape, and menu styles
- `script.js` — board generation, hover coloring, drawing, and menu wiring

## How it works

The board fills the viewport instead of using a fixed square count. `script.js` divides the window width and height by the cell size (the square size plus 2px of padding on each side) to work out how many cells are needed, then adds or removes cells when the window is resized or the size slider moves, so an existing drawing survives.

Each cell is a gapless hit area with the visible shape drawn by a `::before` pseudo-element. Non-square shapes are made with `clip-path`, which also clips pointer hit-testing, so keeping the hit area separate from the shape means a fast drag never slips through the gaps between stars or diamonds.

Exports are rebuilt from the painted cells rather than screenshotted: `script.js` keeps a normalized description of each shape that mirrors the CSS `clip-path` values, then redraws it into a canvas for PNG or emits `<rect>`, `<circle>`, and `<polygon>` elements for SVG. The SVG glow comes from a single filter that blurs `SourceGraphic`, so each shape glows in its own color without needing a filter per color.

Hover and drawing use delegated listeners on the container rather than a set per cell, which keeps things responsive with thousands of cells on screen.
