const STORAGE_KEY = "unfolder:v1";
const SVG_NS = "http://www.w3.org/2000/svg";
const COLOR_ORDER = ["black", "red", "blue"];
const COLOR_HEX = {
  black: "#1F1F1C",
  red: "#B94A42",
  blue: "#356E9B"
};

const els = {
  canvasList: document.getElementById("canvasList"),
  newCanvasButton: document.getElementById("newCanvasButton"),
  duplicateCanvasButton: document.getElementById("duplicateCanvasButton"),
  deleteCanvasButton: document.getElementById("deleteCanvasButton"),
  modeButtons: Array.from(document.querySelectorAll("[data-mode]")),
  swatches: Array.from(document.querySelectorAll("[data-color]")),
  toggleBlackInput: document.getElementById("toggleBlackInput"),
  canvasNameInput: document.getElementById("canvasNameInput"),
  exportButton: document.getElementById("exportButton"),
  paperSvg: document.getElementById("paperSvg"),
  svgWrap: document.getElementById("svgWrap"),
  rowsInput: document.getElementById("rowsInput"),
  colsInput: document.getElementById("colsInput"),
  paperColorInput: document.getElementById("paperColorInput"),
  bgColorInput: document.getElementById("bgColorInput"),
  modeNote: document.getElementById("modeNote"),
  stageTitle: document.getElementById("stageTitle"),
  stageDetails: document.getElementById("stageDetails"),
  horizontalCount: document.getElementById("horizontalCount"),
  verticalCount: document.getElementById("verticalCount"),
  diagonalCount: document.getElementById("diagonalCount")
};

let state = loadState();
let mode = "brush";
let brushColor = "black";
let showBlackLines = true;

function createDefaultState() {
  const first = createCanvas("Practice fold", 8, 8);
  first.segments["d1:0:0"] = "red";
  first.segments["d2:0:1"] = "blue";
  first.segments["h:2:2"] = "red";
  first.segments["v:1:4"] = "blue";
  first.segments["d1:3:3"] = "blue";
  first.segments["d2:4:4"] = "red";

  return {
    version: 1,
    activeCanvasId: first.id,
    canvases: [first]
  };
}

function createCanvas(name = "Untitled", rows = 8, cols = 8, source) {
  return {
    id: globalThis.crypto?.randomUUID?.() || String(Date.now() + Math.random()),
    name,
    rows,
    cols,
    paperColor: source?.paperColor || "#F7F1E4",
    bgColor: source?.bgColor || "#ECE3D3",
    segments: source?.segments ? { ...source.segments } : {}
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.canvases) || parsed.canvases.length === 0) {
      return createDefaultState();
    }
    return parsed;
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function activeCanvas() {
  return state.canvases.find((canvas) => canvas.id === state.activeCanvasId) || state.canvases[0];
}

function setActiveCanvas(id) {
  state.activeCanvasId = id;
  saveState();
  render();
}

function segmentColor(canvas, id) {
  return canvas.segments[id] || "black";
}

function setSegmentColor(canvas, id, color) {
  if (color === "black") {
    delete canvas.segments[id];
  } else {
    canvas.segments[id] = color;
  }
}

function cycleColor(current, direction) {
  const index = COLOR_ORDER.indexOf(current);
  const next = (index + direction + COLOR_ORDER.length) % COLOR_ORDER.length;
  return COLOR_ORDER[next];
}

function clampInt(value, min, max, fallback) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function allSegmentIds(rows, cols) {
  const ids = new Set();
  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c < cols; c += 1) ids.add(`h:${r}:${c}`);
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c <= cols; c += 1) ids.add(`v:${r}:${c}`);
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ids.add(`d1:${r}:${c}`);
      ids.add(`d2:${r}:${c}`);
    }
  }
  return ids;
}

function pruneSegments(canvas) {
  const validIds = allSegmentIds(canvas.rows, canvas.cols);
  Object.keys(canvas.segments).forEach((id) => {
    if (!validIds.has(id)) delete canvas.segments[id];
  });
}

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, String(value)));
  return el;
}

function segmentCoords(type, r, c, size, margin) {
  const x = margin + c * size;
  const y = margin + r * size;
  if (type === "h") return [x, y, x + size, y];
  if (type === "v") return [x, y, x, y + size];
  if (type === "d1") return [x, y, x + size, y + size];
  return [x, y + size, x + size, y];
}

function appendSegment(group, canvas, id, coords) {
  const color = segmentColor(canvas, id);
  const hit = createSvgElement("line", {
    x1: coords[0],
    y1: coords[1],
    x2: coords[2],
    y2: coords[3],
    class: "segment-hit",
    tabindex: "0",
    "data-id": id
  });
  const visible = createSvgElement("line", {
    x1: coords[0],
    y1: coords[1],
    x2: coords[2],
    y2: coords[3],
    class: `segment-visible ${color}`
  });
  group.append(hit, visible);
}

function buildSvg(canvas) {
  const rows = canvas.rows;
  const cols = canvas.cols;
  const cell = 56;
  const margin = 16;
  const width = cols * cell + margin * 2;
  const height = rows * cell + margin * 2;
  const svg = els.paperSvg;

  svg.innerHTML = "";
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", width);
  svg.setAttribute("height", height);
  svg.classList.toggle("hide-black", !showBlackLines);
  svg.style.setProperty("--aspect", String(width / height));
  svg.style.setProperty("--live-paper", canvas.paperColor);
  els.svgWrap.style.setProperty("--canvas-bg", canvas.bgColor);

  svg.append(createSvgElement("rect", {
    x: margin,
    y: margin,
    width: cols * cell,
    height: rows * cell,
    class: "paper-rect"
  }));

  const group = createSvgElement("g");

  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const id = `h:${r}:${c}`;
      appendSegment(group, canvas, id, segmentCoords("h", r, c, cell, margin));
    }
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c <= cols; c += 1) {
      const id = `v:${r}:${c}`;
      appendSegment(group, canvas, id, segmentCoords("v", r, c, cell, margin));
    }
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const d1 = `d1:${r}:${c}`;
      const d2 = `d2:${r}:${c}`;
      appendSegment(group, canvas, d1, segmentCoords("d1", r, c, cell, margin));
      appendSegment(group, canvas, d2, segmentCoords("d2", r, c, cell, margin));
    }
  }

  svg.append(group);
}

function renderCanvasList() {
  els.canvasList.innerHTML = "";
  state.canvases.forEach((canvas) => {
    const button = document.createElement("button");
    button.className = `canvas-item${canvas.id === state.activeCanvasId ? " active" : ""}`;
    button.type = "button";
    button.dataset.id = canvas.id;
    button.innerHTML = `
      <span class="thumb" aria-hidden="true"></span>
      <span class="canvas-copy">
        <strong></strong>
        <span>${canvas.rows} x ${canvas.cols}</span>
      </span>
    `;
    button.querySelector("strong").textContent = canvas.name;
    button.addEventListener("click", () => setActiveCanvas(canvas.id));
    els.canvasList.append(button);
  });
}

function renderControls(canvas) {
  els.canvasNameInput.value = canvas.name;
  els.rowsInput.value = canvas.rows;
  els.colsInput.value = canvas.cols;
  els.paperColorInput.value = canvas.paperColor;
  els.bgColorInput.value = canvas.bgColor;
  els.stageTitle.textContent = canvas.name;
  els.stageDetails.textContent = `${canvas.rows} x ${canvas.cols} grid`;
  els.modeNote.textContent = mode === "brush"
    ? "Brush mode paints the selected color onto clicked segments."
    : "Cycle mode uses left click for black to red to blue, and right click to reverse.";
  els.horizontalCount.textContent = (canvas.rows + 1) * canvas.cols;
  els.verticalCount.textContent = canvas.rows * (canvas.cols + 1);
  els.diagonalCount.textContent = canvas.rows * canvas.cols * 2;

  els.modeButtons.forEach((button) => button.classList.toggle("active", button.dataset.mode === mode));
  els.swatches.forEach((button) => button.classList.toggle("active", button.dataset.color === brushColor));
  els.toggleBlackInput.checked = showBlackLines;
}

function render() {
  const canvas = activeCanvas();
  if (!canvas) return;
  renderCanvasList();
  renderControls(canvas);
  buildSvg(canvas);
}

function applySegmentAction(id, direction = 1) {
  const canvas = activeCanvas();
  if (!canvas) return;
  const current = segmentColor(canvas, id);
  const next = mode === "brush" ? brushColor : cycleColor(current, direction);
  setSegmentColor(canvas, id, next);
  saveState();
  render();
}

function createNewCanvas() {
  const name = `Canvas ${state.canvases.length + 1}`;
  const canvas = createCanvas(name, 8, 8);
  state.canvases.unshift(canvas);
  state.activeCanvasId = canvas.id;
  saveState();
  render();
  els.canvasNameInput.focus();
  els.canvasNameInput.select();
}

function duplicateActiveCanvas() {
  const source = activeCanvas();
  const clone = createCanvas(`${source.name} copy`, source.rows, source.cols, source);
  state.canvases.unshift(clone);
  state.activeCanvasId = clone.id;
  saveState();
  render();
}

function deleteActiveCanvas() {
  if (state.canvases.length === 1) {
    state = createDefaultState();
    saveState();
    render();
    return;
  }
  const canvas = activeCanvas();
  const confirmed = window.confirm(`Delete "${canvas.name}"?`);
  if (!confirmed) return;
  state.canvases = state.canvases.filter((item) => item.id !== canvas.id);
  state.activeCanvasId = state.canvases[0].id;
  saveState();
  render();
}

function exportPng() {
  const canvas = activeCanvas();
  const clone = els.paperSvg.cloneNode(true);
  clone.querySelectorAll(".segment-hit").forEach((node) => node.remove());
  clone.querySelectorAll(".segment-visible").forEach((node) => {
    const color = COLOR_ORDER.find((candidate) => node.classList.contains(candidate)) || "black";
    if (color === "black" && !showBlackLines) {
      node.remove();
      return;
    }
    node.setAttribute("stroke", COLOR_HEX[color]);
    node.setAttribute("stroke-width", color === "black" ? "1" : "2");
    node.setAttribute("opacity", color === "black" ? "0.72" : "1");
  });
  const paperRect = clone.querySelector(".paper-rect");
  if (paperRect) {
    paperRect.setAttribute("fill", canvas.paperColor);
    paperRect.setAttribute("stroke", "#CFC3AE");
  }
  clone.removeAttribute("class");

  const serializer = new XMLSerializer();
  const svgText = serializer.serializeToString(clone);
  const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const img = new Image();

  img.onload = () => {
    const scale = 2;
    const output = document.createElement("canvas");
    output.width = img.naturalWidth * scale;
    output.height = img.naturalHeight * scale;
    const ctx = output.getContext("2d");
    ctx.fillStyle = canvas.paperColor;
    ctx.fillRect(0, 0, output.width, output.height);
    ctx.drawImage(img, 0, 0, output.width, output.height);
    URL.revokeObjectURL(url);

    const pngUrl = output.toDataURL("image/png");
    const link = document.createElement("a");
    const safeName = canvas.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "origami-grid";
    link.href = pngUrl;
    link.download = `${safeName}.png`;
    link.click();
  };

  img.src = url;
}

els.newCanvasButton.addEventListener("click", createNewCanvas);
els.duplicateCanvasButton.addEventListener("click", duplicateActiveCanvas);
els.deleteCanvasButton.addEventListener("click", deleteActiveCanvas);
els.exportButton.addEventListener("click", exportPng);
els.toggleBlackInput.addEventListener("change", () => {
  showBlackLines = els.toggleBlackInput.checked;
  renderControls(activeCanvas());
  els.paperSvg.classList.toggle("hide-black", !showBlackLines);
});

els.modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    mode = button.dataset.mode;
    renderControls(activeCanvas());
  });
});

els.swatches.forEach((button) => {
  button.addEventListener("click", () => {
    brushColor = button.dataset.color;
    mode = "brush";
    renderControls(activeCanvas());
  });
});

els.canvasNameInput.addEventListener("input", () => {
  const canvas = activeCanvas();
  canvas.name = els.canvasNameInput.value.trim() || "Untitled";
  saveState();
  renderCanvasList();
  els.stageTitle.textContent = canvas.name;
});

function updateGrid() {
  const canvas = activeCanvas();
  canvas.rows = clampInt(els.rowsInput.value, 1, 40, canvas.rows);
  canvas.cols = clampInt(els.colsInput.value, 1, 40, canvas.cols);
  pruneSegments(canvas);
  saveState();
  render();
}

els.rowsInput.addEventListener("change", updateGrid);
els.colsInput.addEventListener("change", updateGrid);

els.paperColorInput.addEventListener("input", () => {
  const canvas = activeCanvas();
  canvas.paperColor = els.paperColorInput.value;
  saveState();
  buildSvg(canvas);
});

els.bgColorInput.addEventListener("input", () => {
  const canvas = activeCanvas();
  canvas.bgColor = els.bgColorInput.value;
  saveState();
  els.svgWrap.style.setProperty("--canvas-bg", canvas.bgColor);
});

els.paperSvg.addEventListener("click", (event) => {
  const target = event.target.closest(".segment-hit");
  if (!target) return;
  applySegmentAction(target.dataset.id, 1);
});

els.paperSvg.addEventListener("contextmenu", (event) => {
  const target = event.target.closest(".segment-hit");
  if (!target) return;
  event.preventDefault();
  if (mode === "cycle") applySegmentAction(target.dataset.id, -1);
});

els.paperSvg.addEventListener("keydown", (event) => {
  const target = event.target.closest(".segment-hit");
  if (!target || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  applySegmentAction(target.dataset.id, event.shiftKey ? -1 : 1);
});

render();
