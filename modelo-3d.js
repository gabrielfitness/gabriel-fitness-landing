import { createModelCache } from "./modelo-3d-models.js";
import { MORPH_GRID, createBodyMorphs, NEUTRAL, PRESETS_BY_SEX, sliderToParameter, parameterToSlider } from './modelo-3d-morphs.js';
// Isolated GFIT viewer. No imports or writes to the landing's scripts or styles.
const viewport = document.querySelector('#viewport');
const canvas = document.querySelector('#body-canvas');
const status = document.querySelector('#status');
const loading = document.querySelector('#loading');
const controlsField = document.querySelector('#viewer-controls');
const bodyField = document.querySelector('#body-controls');
const retry = document.querySelector('#retry');
retry.onclick = () => location.reload();

function fail(message, error) {
  console.error('[GFIT 3D]', error);
  viewport.dataset.state = 'error';
  viewport.setAttribute('aria-busy', 'false');
  loading.hidden = true;
  controlsField.disabled = true;
  bodyField.disabled = true;
  status.textContent = message;
  retry.hidden = false;
}

async function start() {
  // Dynamic imports ensure missing modules also produce an actionable error.
  const [THREE, { OrbitControls }, { GLTFLoader }] = await Promise.all([
    import('three'), import('three/addons/controls/OrbitControls.js'),
    import('three/addons/loaders/GLTFLoader.js')
  ]);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (error) {
    fail('No se pudo iniciar la vista 3D. Prueba un navegador con WebGL 2 activado.', error);
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0xffffff, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 40);
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enablePan = false;
  controls.enableDamping = false; // Render on demand: zero animation loop when idle.
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.8;
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.82;
  controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x858581, 2.5));
  const key = new THREE.DirectionalLight(0xffffff, 3);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 2);
  rim.position.set(3, 3, -3);
  scene.add(rim);
  let contextLost = false;
  let cancelBodyAnimation = () => {};
  function render() {
    if (!contextLost && !document.hidden) renderer.render(scene, camera);
  }
  controls.addEventListener('change', render);
  let fitDistance = 3;
  let bodySize;
  function fit() {
    if (!bodySize) return;
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    fitDistance = Math.max(bodySize.y / (2 * Math.tan(halfFov)),
      bodySize.x / (2 * Math.tan(halfFov) * camera.aspect)) * 1.18 + bodySize.z / 2;
    controls.minDistance = fitDistance * 0.55;
    controls.maxDistance = fitDistance * 1.6;
  }
  function setView(angle, resetDistance = false) {
    const distance = resetDistance ? fitDistance : camera.position.distanceTo(controls.target);
    camera.position.set(Math.sin(angle) * distance, controls.target.y, Math.cos(angle) * distance);
    controls.update();
    render();
  }
  function resize() {
    const { width, height } = viewport.getBoundingClientRect();
    if (!width || !height) return;
    const oldFit = fitDistance;
    const offset = camera.position.clone().sub(controls.target);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    fit();
    if (bodySize && offset.lengthSq()) camera.position.copy(controls.target).add(offset.multiplyScalar(fitDistance / oldFit));
    controls.update();
    render();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    selection++;
    cache.invalidate();
    choice.disabled = true;
    if (animation && active) selectPreset('custom');
    cancelBodyAnimation();
    controls.enabled = false;
    fail('La vista 3D se ha interrumpido. Pulsa «Volver a intentar» para recuperarla.', 'WebGL context lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    choice.disabled = false;
    choose(active?.sex ?? requested);
  });
  document.addEventListener('visibilitychange', render);
  resize();

  const choice = document.querySelector('#model-choice');
  const presetHelp = document.querySelector('#preset-help');
  const maleHelp = presetHelp.textContent;
  function reflectSelection(sex) {
    choice.querySelectorAll('input').forEach(input => input.checked = input.value === sex);
  }
  choice.addEventListener('change', event => choose(event.target.value));
  choice.disabled = false;
  let active, mesh, morphs;
  let requested = 'male';
  let selection = 0;
  const cache = createModelCache(loadModel);
  const approved = {
    male: 'ae410c8bfb40420041749297522a3e3737256e7d97cd6adc1f01c3f1f3e6d48b',
    female: '0eefd8659f42aabd7b6dd5fde2a01efb9d3987a155a3ec2dc998cb532e8a3621'
  };
  const names = [...MORPH_GRID.map(row => row[2]), 'shoulders_decr', 'shoulders_incr'];

  async function loadModel(sex) {
    const url = sex === 'male'
      ? new URL('./models/body-male-shoulders.glb', import.meta.url)
      : new URL('./models/body-female-shoulders.glb', import.meta.url);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    let data;
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error('Model HTTP ' + response.status);
      data = await response.arrayBuffer();
    } finally {
      clearTimeout(timeout);
    }
    const view = new DataView(data);
    if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2 ||
        view.getUint32(8, true) !== data.byteLength) throw new Error('Invalid GLB');
    if (globalThis.crypto?.subtle) {
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
      const hex = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
      if (hex !== approved[sex]) throw new Error('Unexpected GLB digest');
    }
    const { scene: body } = await new GLTFLoader().parseAsync(data, '');
    const meshes = [];
    body.traverse(object => { if (object.isMesh) meshes.push(object); });
    const candidate = meshes[0], geometry = candidate?.geometry;
    if (meshes.length !== 1 || geometry.index?.count !== 80268 ||
        names.some((name, i) => candidate.morphTargetDictionary?.[name] !== i) ||
        ['position', 'normal'].some(key => geometry.attributes[key]?.count !== 13380 ||
          geometry.morphAttributes[key]?.some(attr => attr.count !== 13380))) {
      throw new Error('Incompatible body mesh');
    }
    const driver = createBodyMorphs(candidate);
    driver.apply(NEUTRAL.fat, NEUTRAL.muscle, NEUTRAL.shoulders);
    const box = new THREE.Box3().setFromBufferAttribute(geometry.attributes.position);
    const center = box.getCenter(new THREE.Vector3());
    body.position.set(-center.x, -box.min.y, -center.z);
    return { sex, body, mesh: candidate, morphs: driver, size: box.getSize(new THREE.Vector3()), preset: 'neutral' };
  }

  function activate(next) {
    const previous = active;
    const offset = camera.position.clone().sub(controls.target);
    const oldFit = fitDistance;
    if (previous) scene.remove(previous.body);
    active = next;
    mesh = next.mesh;
    morphs = next.morphs;
    bodySize = next.size;
    scene.add(next.body);
    controls.target.set(0, bodySize.y / 2, 0);
    fit();
    if (previous) {
      const frame = renderer.info.render.frame;
      camera.position.copy(controls.target).add(offset.multiplyScalar(fitDistance / oldFit));
      controls.update();
      if (frame === renderer.info.render.frame) render();
    } else setView(0, true);
    controls.enabled = true;
    controlsField.disabled = false;
    presetHelp.textContent = next.sex === 'male' ? maleHelp :
      'Arquetipos femeninos provisionales. Pendientes de aprobación visual.';
    selectPreset(next.preset);
    showState();
    viewport.dataset.model = next.sex;
  }

  async function choose(sex) {
    if (contextLost) return;
    if (animation) selectPreset('custom');
    cancelBodyAnimation();
    const ticket = ++selection;
    requested = sex;
    reflectSelection(sex);
    const label = sex === 'male' ? 'Hombre' : 'Mujer';
    retry.hidden = true;
    bodyField.disabled = true;
    loading.hidden = Boolean(active);
    viewport.setAttribute('aria-busy', 'true');
    viewport.dataset.state = 'loading';
    status.textContent = 'Cargando modelo · ' + label;
    let next;
    try {
      next = await cache.request(sex);
    } catch (error) {
      if (ticket !== selection || contextLost) return;
      fail('No se pudo cargar el modelo · ' + label + '. Vuelve a intentarlo.', error);
      if (active) {
        reflectSelection(active.sex);
        controlsField.disabled = bodyField.disabled = false;
        viewport.dataset.state = 'ready';
      }
      return;
    }
    if (!next || contextLost || ticket !== selection) return;
    activate(next);
    loading.hidden = true;
    bodyField.disabled = false;
    viewport.setAttribute('aria-busy', 'false');
    viewport.dataset.state = 'ready';
    status.textContent = label + ' · ' + bodyLabel.textContent + ' · Listo para personalizar';
  }
  retry.onclick = () => contextLost ? location.reload() : choose(requested);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(0.48, 64),
    new THREE.MeshBasicMaterial({ color: 0xc8c8c4, transparent: true, opacity: 0.3, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.008;
  scene.add(ground);
  const fatInput = document.querySelector('#fat');
  const muscleInput = document.querySelector('#muscle');
  const shouldersInput = document.querySelector('#shoulders');
  const bodyLabel = document.querySelector('#body-label');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let animation = 0, animationId = 0;
  cancelBodyAnimation = () => {
    animationId++;
    cancelAnimationFrame(animation);
    animation = 0;
    viewport.dataset.animating = 'false';
  };
  function showState() {
    const state = morphs.state;
    fatInput.value = parameterToSlider(state.fat);
    muscleInput.value = parameterToSlider(state.muscle);
    shouldersInput.value = Math.round(state.shoulders * 100);
    for (const input of [fatInput, muscleInput, shouldersInput]) {
      const value = Number(input.value);
      input.setAttribute('aria-valuetext', input === shouldersInput && value === 50 ? 'Neutral' : value < 34 ? 'Menos' : value > 66 ? 'Más' : 'Intermedio');
      input.style.setProperty('--fill', value + '%');
    }
  }
  function selectPreset(id) {
    active.preset = id;
    document.querySelectorAll('[data-preset]').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.preset === id)));
    bodyLabel.textContent = { delgado: 'Delgado', atletico: 'Atlético', robusto: 'Robusto',
      neutral: 'Neutral', custom: 'Personalizado' }[id];
  }
  function transitionTo(target, id) {
    cancelBodyAnimation();
    selectPreset(id);
    const idAtStart = animationId;
    const from = morphs.state;
    target = { ...from, ...target }; // Presets retain independent shoulder customization.
    const start = performance.now();
    const duration = reducedMotion.matches ? 0 : 420;
    viewport.dataset.animating = 'true';
    function finish() {
      morphs.apply(target.fat, target.muscle, target.shoulders);
      showState();
      render();
      cancelBodyAnimation();
      status.textContent = bodyLabel.textContent + ' · Puedes seguir ajustándolo';
    }
    if (!duration) return finish();
    function frame(now) {
      if (idAtStart !== animationId) return;
      if (contextLost) return cancelBodyAnimation();
      const progress = Math.max(0, (now - start) / duration);
      if (progress >= 1) return finish();
      const ease = progress * progress * (3 - 2 * progress);
      morphs.apply(from.fat + (target.fat - from.fat) * ease,
        from.muscle + (target.muscle - from.muscle) * ease,
        from.shoulders + (target.shoulders - from.shoulders) * ease);
      showState();
      render();
      animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }
  function manualInput(event) {
    cancelBodyAnimation();
    const current = morphs.state;
    morphs.apply(event.target === fatInput ? sliderToParameter(fatInput.value) : current.fat,
      event.target === muscleInput ? sliderToParameter(muscleInput.value) : current.muscle,
      event.target === shouldersInput ? Number(shouldersInput.value) / 100 : current.shoulders);
    selectPreset('custom'); showState(); render();
    status.textContent = 'Personalizado · Cambios en tiempo real';
  }
  fatInput.addEventListener('input', manualInput);
  muscleInput.addEventListener('input', manualInput);
  shouldersInput.addEventListener('input', manualInput);
  document.querySelectorAll('[data-preset]').forEach(button => button.addEventListener('click', () =>
    transitionTo(PRESETS_BY_SEX[active.sex][button.dataset.preset], button.dataset.preset)));
  document.querySelector('#reset-body').addEventListener('click', () => transitionTo(NEUTRAL, 'neutral'));

  viewport.dataset.animating = 'false';

  // Read-only, opt-in diagnostics for geometry tests; no client data collected.
  if (new URLSearchParams(location.search).has('qa')) {
    window.__GFIT_QA__ = Object.freeze({ snapshot: (withPositions = true) => {
      if (!active) return null;
      const vertex = new THREE.Vector3();
      const positions = new Float32Array(withPositions ? mesh.geometry.attributes.position.count * 3 : 0);
      for (let i = 0; i < positions.length / 3; i++) {
        mesh.getVertexPosition(i, vertex); vertex.toArray(positions, i * 3);
      }
      return { sex: active.sex, preset: active.preset,
        roots: scene.children.filter(child => child.isGroup && child.visible).length,
        resources: { ...renderer.info.memory, programs: renderer.info.programs.length,
          visibleMaterials: new Set([mesh.material, ground.material]).size },
        fitDistance, height: bodySize.y, target: controls.target.toArray(),
        view: camera.position.clone().sub(controls.target).divideScalar(fitDistance).toArray(),
        state: morphs.state, positions: Array.from(positions),
        influences: [...mesh.morphTargetInfluences], scale: mesh.scale.toArray(),
        morphCount: mesh.geometry.morphAttributes.position.length,
        triangles: mesh.geometry.index.count / 3,
        frame: renderer.info.render.frame, camera: camera.position.toArray() };
    }});
  }

  const spherical = new THREE.Spherical();
  function rotate(horizontal, vertical = 0) {
    spherical.setFromVector3(camera.position.clone().sub(controls.target));
    spherical.theta += horizontal;
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + vertical, controls.minPolarAngle, controls.maxPolarAngle);
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
    controls.update();
  }
  function zoom(factor) {
    const offset = camera.position.clone().sub(controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance));
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }
  document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
    setView({ front: 0, side: Math.PI / 2, back: Math.PI }[button.dataset.view]);
  }));
  document.querySelector('#rotate-left').addEventListener('click', () => rotate(-Math.PI / 8));
  document.querySelector('#rotate-right').addEventListener('click', () => rotate(Math.PI / 8));
  document.querySelector('#zoom-in').addEventListener('click', () => zoom(0.85));
  document.querySelector('#zoom-out').addEventListener('click', () => zoom(1 / 0.85));
  document.querySelector('#reset').addEventListener('click', () => setView(0, true));
  canvas.addEventListener('keydown', event => {
    const actions = {
      ArrowLeft: () => rotate(-Math.PI / 16), ArrowRight: () => rotate(Math.PI / 16),
      ArrowUp: () => rotate(0, -Math.PI / 32), ArrowDown: () => rotate(0, Math.PI / 32),
      '+': () => zoom(0.9), '=': () => zoom(0.9), '-': () => zoom(1 / 0.9),
      Home: () => setView(0, true)
    };
    if (!controls.enabled || !actions[event.key]) return;
    event.preventDefault();
    actions[event.key]();
  });
  await choose('male');
}
start().catch(error => fail('No pudimos cargar el modelo. Comprueba tu conexión y vuelve a intentar.', error));
