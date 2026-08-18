import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { point, segment, square, cube, tesseract, rotate, project, extrude, type Shape } from './ndim';
import { extractOutline } from './imageOutline';

const AXIS_LABELS = ['x', 'y', 'z', 'w'];
const AXIS_COLORS = [0xff4444, 0x44ff44, 0x4488ff, 0xffcc00];
const AXIS_LENGTH = 1.6;

const SHAPES: Record<string, Shape> = { point, segment, square, cube, tesseract };
const SHAPE_LABELS: Record<string, string> = {
  point: '0D point',
  segment: '1D segment',
  square: '2D square',
  cube: '3D cube',
  tesseract: '4D tesseract',
};

function planesFor(dimension: number): [number, number][] {
  const planes: [number, number][] = [];
  for (let i = 0; i < dimension; i++) {
    for (let j = i + 1; j < dimension; j++) planes.push([i, j]);
  }
  return planes;
}

function planeLabel([i, j]: [number, number]): string {
  return `${AXIS_LABELS[i]}${AXIS_LABELS[j]}`;
}

function pad3(v: number[]): [number, number, number] {
  return [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0];
}

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div id="controls">
    <label>Shape:
      <select id="shape">
        ${Object.keys(SHAPES)
          .map((key) => `<option value="${key}"${key === 'tesseract' ? ' selected' : ''}>${SHAPE_LABELS[key]}</option>`)
          .join('')}
      </select>
    </label>
    <label>Rotation plane:
      <select id="plane"></select>
    </label>
    <label><input type="checkbox" id="auto-rotate" checked /> Auto-rotate</label>
    <label>Angle: <span id="angle-value">0&deg;</span>
      <input type="range" id="angle-slider" min="0" max="359" value="0" disabled />
    </label>
    <hr />
    <label>View angle:
      <select id="view-angle">
        <option value="front">Front</option>
        <option value="side">Side</option>
        <option value="back">Back</option>
        <option value="three-quarter">3/4</option>
        <option value="top">Top</option>
        <option value="other">Other</option>
      </select>
    </label>
    <label>From image:
      <input type="file" id="image-upload" accept="image/*" />
    </label>
    <div id="image-status"></div>
    <div id="custom-actions" style="display:none">
      <span>View as:</span>
      <button id="dim-1" type="button">1D</button>
      <button id="dim-2" type="button">2D</button>
      <button id="dim-3" type="button">3D</button>
      <button id="dim-4" type="button">4D</button>
    </div>
  </div>
  <div id="canvas-holder"></div>
`;

const holder = document.querySelector<HTMLDivElement>('#canvas-holder')!;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 4);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
holder.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

let lineSegments: THREE.LineSegments;
let axesGroup = new THREE.Group();
scene.add(axesGroup);

function createTextSprite(text: string, color: number): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 32, 32);
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.25, 0.25, 0.25);
  return sprite;
}

const labelSprites = AXIS_LABELS.map((label, i) => {
  const sprite = createTextSprite(label.toUpperCase(), AXIS_COLORS[i]);
  sprite.visible = false;
  scene.add(sprite);
  return sprite;
});

const NEAR_COLOR = new THREE.Color(0xff5566); // higher hidden-axis value (closer)
const FAR_COLOR = new THREE.Color(0x00ffcc); // lower hidden-axis value (farther)

function buildLineSegments(shape: Shape, hiddenValues: number[] | null): THREE.LineSegments {
  const positions: number[] = [];
  const colors: number[] = [];

  let min = 0;
  let max = 1;
  if (hiddenValues) {
    min = Math.min(...hiddenValues);
    max = Math.max(...hiddenValues);
  }

  const colorFor = (vertexIndex: number): THREE.Color => {
    if (!hiddenValues) return FAR_COLOR;
    const t = max > min ? (hiddenValues[vertexIndex] - min) / (max - min) : 0.5;
    return FAR_COLOR.clone().lerp(NEAR_COLOR, t);
  };

  for (const [a, b] of shape.edges) {
    positions.push(...pad3(shape.vertices[a]), ...pad3(shape.vertices[b]));
    const ca = colorFor(a);
    const cb = colorFor(b);
    colors.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.LineBasicMaterial({ vertexColors: true });
  return new THREE.LineSegments(geometry, material);
}

function toUnitScale(shape: Shape): Shape {
  return { ...shape, vertices: shape.vertices.map((v) => v.map((c) => c * 1.2)) };
}

const shapeSelect = document.querySelector<HTMLSelectElement>('#shape')!;
const planeSelect = document.querySelector<HTMLSelectElement>('#plane')!;
const autoRotateCheckbox = document.querySelector<HTMLInputElement>('#auto-rotate')!;
const angleSlider = document.querySelector<HTMLInputElement>('#angle-slider')!;
const angleValue = document.querySelector<HTMLSpanElement>('#angle-value')!;

let source = toUnitScale(tesseract);
let plane: [number, number] | null = [2, 3];
let angleDeg = 0;

function populatePlaneOptions() {
  const planes = planesFor(source.dimension);
  if (planes.length === 0) {
    planeSelect.innerHTML = '<option>-</option>';
    planeSelect.disabled = true;
    plane = null;
    return;
  }
  planeSelect.disabled = false;
  planeSelect.innerHTML = planes
    .map(([i, j]) => `<option value="${i},${j}">${planeLabel([i, j])}</option>`)
    .join('');
  plane = planes[planes.length - 1];
  planeSelect.value = `${plane[0]},${plane[1]}`;
}

function projectToDisplay(shape: Shape, angleRad: number): Shape {
  let current = plane ? rotate(shape, plane[0], plane[1], angleRad) : shape;
  if (current.dimension === 4) current = project(current, 'perspective', 3);
  return current;
}

function rotatedWithHiddenValues(shape: Shape, angleRad: number): { displayed: Shape; hidden: number[] | null } {
  const rotated = plane ? rotate(shape, plane[0], plane[1], angleRad) : shape;
  if (rotated.dimension === 4) {
    const hidden = rotated.vertices.map((v) => v[3]);
    return { displayed: project(rotated, 'perspective', 3), hidden };
  }
  return { displayed: rotated, hidden: null };
}

function rebuildAxes(angleRad: number) {
  axesGroup.clear();
  const dimension = source.dimension;
  for (let k = 0; k < AXIS_LABELS.length; k++) {
    labelSprites[k].visible = k < dimension;
    if (k >= dimension) continue;

    const origin = new Array(dimension).fill(0);
    const tip = new Array(dimension).fill(0);
    tip[k] = AXIS_LENGTH;
    const axisShape: Shape = { dimension, vertices: [origin, tip], edges: [[0, 1]] };
    const displayed = projectToDisplay(axisShape, angleRad);

    const from = pad3(displayed.vertices[0]);
    const to = pad3(displayed.vertices[1]);

    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...from),
      new THREE.Vector3(...to),
    ]);
    const material = new THREE.LineBasicMaterial({ color: AXIS_COLORS[k] });
    axesGroup.add(new THREE.Line(geometry, material));

    labelSprites[k].position.set(...to);
  }
}

function rebuild() {
  if (lineSegments) scene.remove(lineSegments);

  const angleRad = (angleDeg * Math.PI) / 180;
  const { displayed, hidden } = rotatedWithHiddenValues(source, angleRad);

  lineSegments = buildLineSegments(displayed, hidden);
  scene.add(lineSegments);

  rebuildAxes(angleRad);
}

shapeSelect.addEventListener('change', () => {
  if (shapeSelect.value === 'custom') {
    if (customLastShape) selectCustom(customLastShape);
    return;
  }
  source = toUnitScale(SHAPES[shapeSelect.value]);
  populatePlaneOptions();
});

planeSelect.addEventListener('change', () => {
  if (planeSelect.disabled) return;
  const [i, j] = planeSelect.value.split(',').map(Number);
  plane = [i, j];
});

autoRotateCheckbox.addEventListener('change', () => {
  angleSlider.disabled = autoRotateCheckbox.checked;
});

angleSlider.addEventListener('input', () => {
  angleDeg = Number(angleSlider.value);
  angleValue.textContent = `${angleDeg}°`;
});

populatePlaneOptions();

const imageUpload = document.querySelector<HTMLInputElement>('#image-upload')!;
const imageStatus = document.querySelector<HTMLDivElement>('#image-status')!;
const customActions = document.querySelector<HTMLDivElement>('#custom-actions')!;
const viewAngleSelect = document.querySelector<HTMLSelectElement>('#view-angle')!;
const dimButtons: Record<number, HTMLButtonElement> = {
  1: document.querySelector<HTMLButtonElement>('#dim-1')!,
  2: document.querySelector<HTMLButtonElement>('#dim-2')!,
  3: document.querySelector<HTMLButtonElement>('#dim-3')!,
  4: document.querySelector<HTMLButtonElement>('#dim-4')!,
};

let customOutline: Shape | null = null; // always the original extracted 2D outline
let customLastShape: Shape | null = null; // most recently viewed dimension of the custom shape
let customViewAngle = '';

function selectCustom(shape: Shape) {
  source = shape;
  customLastShape = shape;
  if (!shapeSelect.querySelector('option[value="custom"]')) {
    const option = document.createElement('option');
    option.value = 'custom';
    shapeSelect.appendChild(option);
  }
  const option = shapeSelect.querySelector<HTMLOptionElement>('option[value="custom"]')!;
  const angleSuffix = customViewAngle ? `, ${customViewAngle}` : '';
  option.textContent = `Custom (${shape.dimension}D${angleSuffix})`;
  shapeSelect.value = 'custom';
  populatePlaneOptions();

  for (const [dim, btn] of Object.entries(dimButtons)) {
    btn.disabled = Number(dim) === shape.dimension;
  }
}

function setCustomDimension(targetDim: number) {
  if (!customOutline) return;
  let shape: Shape = customOutline; // dimension 2, the source of truth
  if (targetDim > 2) {
    for (let d = 2; d < targetDim; d++) shape = extrude(shape, 1);
  } else if (targetDim === 1) {
    shape = project(shape, 'orthographic');
  }
  selectCustom(toUnitScale(shape));
}

imageUpload.addEventListener('change', () => {
  const file = imageUpload.files?.[0];
  if (!file) return;

  imageStatus.textContent = 'Processing image...';
  const img = new Image();
  img.onload = () => {
    try {
      const outline = extractOutline(img);
      customOutline = outline;
      customViewAngle = viewAngleSelect.options[viewAngleSelect.selectedIndex].text;
      selectCustom(toUnitScale(outline));
      customActions.style.display = 'block';
      imageStatus.textContent = `Extracted ${outline.vertices.length} node points (${customViewAngle} view).`;
    } catch (err) {
      imageStatus.textContent = err instanceof Error ? err.message : 'Could not extract an outline.';
    }
    URL.revokeObjectURL(img.src);
  };
  img.onerror = () => {
    imageStatus.textContent = 'Could not load that image.';
  };
  img.src = URL.createObjectURL(file);
});

for (const [dim, btn] of Object.entries(dimButtons)) {
  btn.addEventListener('click', () => setCustomDimension(Number(dim)));
}

function animate() {
  requestAnimationFrame(animate);

  if (autoRotateCheckbox.checked && plane) {
    angleDeg = (angleDeg + 0.3) % 360;
    angleSlider.value = String(Math.round(angleDeg));
    angleValue.textContent = `${Math.round(angleDeg)}°`;
  }

  rebuild();
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
