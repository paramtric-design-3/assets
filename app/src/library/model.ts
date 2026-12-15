import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { invoke, isTauri } from '@tauri-apps/api/core';

/** Reads a 3D file and draws it the way the template draws objects: black lines on white, hidden lines removed.
 * Rhino (.3dm), OBJ, STL, glTF binary (.glb) and FBX can be read; SketchUp and others show their preview image. */

export const READABLE_3D = ['3dm', 'obj', 'stl', 'glb', 'fbx'];
const INK = 0x161615;

export type ModelInfo = { object: THREE.Object3D; size: THREE.Vector3; vertices: number; triangles: number; unit: string; unitKnown: boolean; toCm: number };

async function bytes(path: string): Promise<ArrayBuffer> {
  if (!isTauri()) throw new Error('Modellen lezen werkt in de desktop-app.');
  return invoke<ArrayBuffer>('read_file', { path });
}

const RHINO_UNITS: Record<number, [string, number]> = { 2: ['mm', 0.1], 3: ['cm', 1], 4: ['m', 100], 8: ['inch', 2.54], 9: ['voet', 30.48] };

/** Loads the model, turned so that z is up, and measures it. */
export async function loadModel(path: string, ext: string): Promise<ModelInfo> {
  const data = await bytes(path);
  let object: THREE.Object3D;
  let zUp = true, unit = '', toCm = 0;
  if (ext === '3dm') {
    const { Rhino3dmLoader } = await import('three/examples/jsm/loaders/3DMLoader.js');
    const loader = new Rhino3dmLoader().setLibraryPath('./rhino3dm/');
    object = await new Promise<THREE.Object3D>((ok, fail) => loader.parse(data, ok, fail));
    const u = (object.userData?.settings?.modelUnitSystem?.value ?? object.userData?.settings?.modelUnitSystem) as number | undefined;
    if (u !== undefined && RHINO_UNITS[u]) [unit, toCm] = RHINO_UNITS[u];
    loader.dispose();
  } else if (ext === 'obj') {
    const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js');
    object = new OBJLoader().parse(new TextDecoder().decode(data));
    zUp = false;
  } else if (ext === 'stl') {
    const { STLLoader } = await import('three/examples/jsm/loaders/STLLoader.js');
    object = new THREE.Mesh(new STLLoader().parse(data));
  } else if (ext === 'glb') {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().parseAsync(data, '');
    object = gltf.scene; zUp = false; unit = 'm'; toCm = 100;
  } else if (ext === 'fbx') {
    const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
    object = new FBXLoader().parse(data, ''); zUp = false; unit = 'cm'; toCm = 1;
  } else {
    throw new Error('Dit formaat kan de app niet tonen.');
  }
  const root = new THREE.Group();
  if (!zUp) object.rotation.x = Math.PI / 2; // y-up formats stand up in a z-up world
  root.add(object);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  object.position.sub(centre);
  root.updateMatrixWorld(true);
  let vertices = 0, triangles = 0;
  root.traverse((o) => {
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    if (!g || !(o as THREE.Mesh).isMesh) return;
    const n = g.getAttribute('position')?.count || 0;
    vertices += n; triangles += g.index ? g.index.count / 3 : n / 3;
  });
  const unitKnown = !!unit;
  if (!unitKnown) {
    // No unit in the file: a piece of furniture or a building part is a few decimetres to some metres.
    const longest = Math.max(size.x, size.y, size.z);
    [unit, toCm] = longest > 60 ? ['mm', 0.1] : longest < 6 ? ['m', 100] : ['cm', 1];
  }
  return { object: root, size, vertices, triangles: Math.round(triangles), unit, unitKnown, toCm };
}

/** Puts white faces and black edges in a scene, so lines behind faces disappear. */
function lineScene(model: THREE.Object3D) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide });
  const ink = new THREE.LineBasicMaterial({ color: INK });
  const copy = model.clone(true);
  copy.updateMatrixWorld(true);
  const parts: THREE.Object3D[] = [];
  copy.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      const face = new THREE.Mesh(mesh.geometry, white);
      face.applyMatrix4(mesh.matrixWorld);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), ink);
      edges.applyMatrix4(mesh.matrixWorld);
      parts.push(face, edges);
    } else if ((o as THREE.Line).isLine) {
      const line = new THREE.Line((o as THREE.Line).geometry, ink);
      line.applyMatrix4(o.matrixWorld);
      parts.push(line);
    }
  });
  parts.forEach((p) => scene.add(p));
  return scene;
}

function orthoCamera(size: THREE.Vector3, dir: THREE.Vector3, up: THREE.Vector3, aspect: number) {
  const r = size.length() / 2 * 1.08;
  const cam = new THREE.OrthographicCamera(-r * aspect, r * aspect, r, -r, -r * 10, r * 10);
  cam.position.copy(dir.clone().multiplyScalar(r * 3));
  cam.up.copy(up);
  cam.lookAt(0, 0, 0);
  return cam;
}

/** Side, front and top views as PNG data URLs, square, for the three figures under the model. */
export function renderViews(info: ModelInfo, px = 360): { side: string; front: string; top: string } {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2);
  renderer.setSize(px, px);
  const scene = lineScene(info.object);
  const shot = (dir: THREE.Vector3, up: THREE.Vector3) => { renderer.render(scene, orthoCamera(info.size, dir, up, 1)); return renderer.domElement.toDataURL('image/png'); };
  const z = new THREE.Vector3(0, 0, 1), y = new THREE.Vector3(0, 1, 0);
  const out = { side: shot(new THREE.Vector3(1, 0, 0), z), front: shot(new THREE.Vector3(0, -1, 0), z), top: shot(z, y) };
  renderer.dispose();
  return out;
}

/** The turnable main view in a host element. Returns a function that stops it. */
export function mountViewer(host: HTMLElement, info: ModelInfo): () => void {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = lineScene(info.object);
  const w = () => Math.max(100, host.clientWidth), h = () => Math.max(100, host.clientHeight);
  const r = info.size.length() / 2;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -r * 20, r * 20);
  camera.up.set(0, 0, 1);
  camera.position.set(r * 2.2, -r * 2.6, r * 1.6); // axonometric from the front left
  camera.lookAt(0, 0, 0);
  const fit = () => {
    const a = w() / h(), half = r * 1.05;
    camera.left = -half * a; camera.right = half * a; camera.top = half; camera.bottom = -half;
    camera.updateProjectionMatrix();
    renderer.setSize(w(), h(), false);
  };
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.cursor = 'grab';
  host.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  fit();
  let frame = 0;
  const loop = () => { controls.update(); renderer.render(scene, camera); frame = requestAnimationFrame(loop); };
  loop();
  const ro = new ResizeObserver(fit);
  ro.observe(host);
  return () => { cancelAnimationFrame(frame); ro.disconnect(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); };
}
