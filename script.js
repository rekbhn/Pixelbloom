const container = document.getElementById('container');
const colors = ['#e74c3c', '#8e44ad', '#3498db', '#e67e22', '#2ecc71'];

const GAP = 2;

// Geometry mirrors the clip-paths in style.css so exports match the board.
const SHAPES = {
	square: { type: 'rect', radius: 0 },
	rounded: { type: 'rect', radius: 0.25 },
	dot: { type: 'circle' },
	diamond: { type: 'polygon', points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]] },
	triangle: { type: 'polygon', points: [[0.5, 0], [1, 1], [0, 1]] },
	hexagon: { type: 'polygon', points: [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]] },
	star: {
		type: 'polygon',
		points: [[0.5, 0], [0.61, 0.35], [0.98, 0.35], [0.68, 0.57], [0.79, 0.91], [0.5, 0.7], [0.21, 0.91], [0.32, 0.57], [0.02, 0.35], [0.39, 0.35]]
	},
	plus: {
		type: 'polygon',
		points: [[0.35, 0], [0.65, 0], [0.65, 0.35], [1, 0.35], [1, 0.65], [0.65, 0.65], [0.65, 1], [0.35, 1], [0.35, 0.65], [0, 0.65], [0, 0.35], [0.35, 0.35]]
	}
};

const BACKGROUND = '#111';

let squareSize = 16;
let inkColor = 'random';
let tool = 'draw'; // what the left mouse button does
let eraserSize = 1; // erased block, in cells per side
let mode = null; // the action running while a button is held

function cellSize() {
	return squareSize + GAP * 2;
}

function getSquaresNeeded() {
	const columns = Math.ceil(window.innerWidth / cellSize());
	const rows = Math.ceil(window.innerHeight / cellSize());
	return columns * rows;
}

function buildBoard() {
	const total = getSquaresNeeded();
	const current = container.childElementCount;
	if (total === current) return;

	if (total > current) {
		const fragment = document.createDocumentFragment();
		for (let i = current; i < total; i++) {
			const square = document.createElement('div');
			square.classList.add('square');
			fragment.appendChild(square);
		}
		container.appendChild(fragment);
	} else {
		for (let i = current; i > total; i--) {
			container.lastElementChild.remove();
		}
	}
}

function getRandomColor() {
	return colors[Math.floor(Math.random() * colors.length)];
}

function applyColor(element, color) {
	element.style.setProperty('--sq-color', color);
	element.style.setProperty('--sq-shadow', `0 0 2px ${color}, 0 0 10px ${color}`);
}

function resetColor(element) {
	element.style.removeProperty('--sq-color');
	element.style.removeProperty('--sq-shadow');
}

function pickInk() {
	return inkColor === 'random' ? getRandomColor() : inkColor;
}

function imprint(element) {
	element.classList.add('painted');
	applyColor(element, pickInk());
}

function erase(element) {
	element.classList.remove('painted');
	resetColor(element);
}

// Walks outward one cell at a time and hit-tests, which avoids tracking grid indices.
function eraseArea(element) {
	erase(element);
	if (eraserSize < 2) return;

	const reach = Math.floor(eraserSize / 2);
	const rect = element.getBoundingClientRect();
	const centerX = rect.left + rect.width / 2;
	const centerY = rect.top + rect.height / 2;
	const step = cellSize();

	for (let dy = -reach; dy <= reach; dy++) {
		for (let dx = -reach; dx <= reach; dx++) {
			if (dx === 0 && dy === 0) continue;
			const x = centerX + dx * step;
			const y = centerY + dy * step;
			if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) continue;
			const neighbor = document.elementFromPoint(x, y);
			if (neighbor && neighbor.classList.contains('square')) erase(neighbor);
		}
	}
}

function squareFrom(event) {
	const target = event.target;
	return target.classList.contains('square') ? target : null;
}

function touch(element) {
	if (mode === 'draw') {
		imprint(element);
	} else if (mode === 'erase') {
		eraseArea(element);
	} else if (!element.classList.contains('painted')) {
		applyColor(element, pickInk());
	}
}

container.addEventListener('mouseover', (e) => {
	const square = squareFrom(e);
	if (square) touch(square);
});

container.addEventListener('mouseout', (e) => {
	const square = squareFrom(e);
	if (square && !square.classList.contains('painted')) resetColor(square);
});

container.addEventListener('mousedown', (e) => {
	const square = squareFrom(e);
	if (!square) return;
	if (e.button === 0) {
		mode = tool;
	} else if (e.button === 2) {
		mode = 'erase';
	} else {
		return;
	}
	e.preventDefault();
	touch(square);
});

container.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('mouseup', () => {
	mode = null;
});

window.addEventListener('blur', () => {
	mode = null;
});

let resizeTimer;
window.addEventListener('resize', () => {
	clearTimeout(resizeTimer);
	resizeTimer = setTimeout(buildBoard, 150);
});

// MENU
const menu = document.getElementById('menu');
const menuToggle = document.getElementById('menu-toggle');
const shapeSelect = document.getElementById('shape-select');
const sizeRange = document.getElementById('size-range');
const sizeValue = document.getElementById('size-value');
const palette = document.getElementById('palette');
const clearBtn = document.getElementById('clear-btn');

menuToggle.addEventListener('click', () => {
	const collapsed = menu.classList.toggle('is-collapsed');
	menuToggle.textContent = collapsed ? '+' : '\u2212';
	menuToggle.setAttribute('aria-expanded', String(!collapsed));
});

function syncBoardClasses() {
	container.className = `shape-${shapeSelect.value}${tool === 'erase' ? ' tool-erase' : ''}`;
}

shapeSelect.addEventListener('change', syncBoardClasses);

const toolButtons = [document.getElementById('tool-draw'), document.getElementById('tool-erase')];
const eraserSelect = document.getElementById('eraser-size');

toolButtons.forEach((button) => {
	button.addEventListener('click', () => {
		tool = button.dataset.tool;
		toolButtons.forEach((el) => el.classList.toggle('is-active', el === button));
		syncBoardClasses();
	});
});

eraserSelect.addEventListener('change', () => {
	eraserSize = Number(eraserSelect.value);
});

sizeRange.addEventListener('input', () => {
	squareSize = Number(sizeRange.value);
	sizeValue.textContent = `${squareSize}px`;
	container.style.setProperty('--square-size', `${squareSize}px`);
	buildBoard();
});

const customColor = document.getElementById('custom-color');

function selectSwatch(swatch, color) {
	inkColor = color;
	palette.querySelectorAll('.swatch').forEach((el) => el.classList.toggle('is-active', el === swatch));
}

palette.addEventListener('click', (e) => {
	const swatch = e.target.closest('.swatch');
	if (!swatch) return;
	selectSwatch(swatch, swatch === customColor ? customColor.value : swatch.dataset.color);
});

// Firefox only fires change when the picker dialog closes; Chrome streams input events.
['input', 'change'].forEach((type) => {
	customColor.addEventListener(type, () => selectSwatch(customColor, customColor.value));
});

clearBtn.addEventListener('click', () => {
	container.querySelectorAll('.painted').forEach(erase);
});

// EXPORT
const exportPngBtn = document.getElementById('export-png');
const exportSvgBtn = document.getElementById('export-svg');
const PNG_SCALE = 2;

// Reads the drawing straight off the laid-out cells, cropped to what was painted.
function collectArtwork() {
	const painted = [...container.querySelectorAll('.painted')];
	if (!painted.length) return null;

	const origin = container.getBoundingClientRect();
	const cell = cellSize();
	const cells = painted.map((el) => {
		const rect = el.getBoundingClientRect();
		return {
			x: rect.left - origin.left,
			y: rect.top - origin.top,
			color: el.style.getPropertyValue('--sq-color').trim() || '#ffffff'
		};
	});

	const bounds = cells.reduce(
		(acc, c) => ({
			minX: Math.min(acc.minX, c.x),
			minY: Math.min(acc.minY, c.y),
			maxX: Math.max(acc.maxX, c.x),
			maxY: Math.max(acc.maxY, c.y)
		}),
		{ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
	);
	const { minX, minY } = bounds;
	const maxX = bounds.maxX + cell;
	const maxY = bounds.maxY + cell;

	return {
		cells: cells.map((c) => ({ ...c, x: c.x - minX, y: c.y - minY })),
		width: maxX - minX,
		height: maxY - minY,
		size: squareSize,
		shape: SHAPES[shapeSelect.value] || SHAPES.square
	};
}

function traceShape(ctx, shape, x, y, s) {
	ctx.beginPath();
	if (shape.type === 'circle') {
		ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
	} else if (shape.type === 'rect') {
		if (shape.radius && ctx.roundRect) {
			ctx.roundRect(x, y, s, s, s * shape.radius);
		} else {
			ctx.rect(x, y, s, s);
		}
	} else {
		shape.points.forEach(([px, py], i) => {
			const pointX = x + px * s;
			const pointY = y + py * s;
			if (i === 0) ctx.moveTo(pointX, pointY);
			else ctx.lineTo(pointX, pointY);
		});
		ctx.closePath();
	}
	ctx.fill();
}

function shapeToSvg(shape, x, y, s, color) {
	if (shape.type === 'circle') {
		return `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${s / 2}" fill="${color}"/>`;
	}
	if (shape.type === 'rect') {
		const rx = shape.radius ? ` rx="${(s * shape.radius).toFixed(2)}"` : '';
		return `<rect x="${x}" y="${y}" width="${s}" height="${s}"${rx} fill="${color}"/>`;
	}
	const points = shape.points.map(([px, py]) => `${(x + px * s).toFixed(2)},${(y + py * s).toFixed(2)}`).join(' ');
	return `<polygon points="${points}" fill="${color}"/>`;
}

function download(blob, extension) {
	const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = `pixelbloom-${stamp}.${extension}`;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function warnEmpty(button) {
	const original = button.textContent;
	button.textContent = 'Nothing drawn';
	button.disabled = true;
	setTimeout(() => {
		button.textContent = original;
		button.disabled = false;
	}, 1200);
}

exportPngBtn.addEventListener('click', () => {
	const art = collectArtwork();
	if (!art) return warnEmpty(exportPngBtn);

	const canvas = document.createElement('canvas');
	canvas.width = art.width * PNG_SCALE;
	canvas.height = art.height * PNG_SCALE;

	const ctx = canvas.getContext('2d');
	ctx.scale(PNG_SCALE, PNG_SCALE);
	ctx.fillStyle = BACKGROUND;
	ctx.fillRect(0, 0, art.width, art.height);

	art.cells.forEach((cell) => {
		ctx.fillStyle = cell.color;
		ctx.shadowColor = cell.color;
		ctx.shadowBlur = 6;
		traceShape(ctx, art.shape, cell.x + GAP, cell.y + GAP, art.size);
	});

	canvas.toBlob((blob) => download(blob, 'png'));
});

exportSvgBtn.addEventListener('click', () => {
	const art = collectArtwork();
	if (!art) return warnEmpty(exportSvgBtn);

	const shapes = art.cells
		.map((cell) => shapeToSvg(art.shape, cell.x + GAP, cell.y + GAP, art.size, cell.color))
		.join('\n\t\t');

	// Blurring SourceGraphic gives every shape a glow in its own color from one filter.
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${art.width}" height="${art.height}" viewBox="0 0 ${art.width} ${art.height}">
	<defs>
		<filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
			<feGaussianBlur stdDeviation="2" result="blur"/>
			<feMerge>
				<feMergeNode in="blur"/>
				<feMergeNode in="SourceGraphic"/>
			</feMerge>
		</filter>
	</defs>
	<rect width="${art.width}" height="${art.height}" fill="${BACKGROUND}"/>
	<g filter="url(#glow)">
		${shapes}
	</g>
</svg>
`;

	download(new Blob([svg], { type: 'image/svg+xml' }), 'svg');
});

buildBoard();
