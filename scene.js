import * as THREE from 'three';
import paint from './textures/paint.webp';
import surface from './textures/surface.png';
import lights from './textures/lights.png';
import mist from './textures/mist.webp';
import normals from './normals.png';
import backdrop from './backdrop.glsl';
import canal from './canal.glsl';
import { environmentControls } from './controls.js';

const canvas = document.querySelector('canvas');
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10000);
camera.position.z = 5000;
const model = new THREE.Group();
const uniforms = {
  time: { value: 0 }, dusk: { value: 0 }, night: { value: 0 },
  center: { value: new THREE.Vector2() },
  resolution: { value: new THREE.Vector2() }, scale: { value: 1 },
};
const home = { yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0 };
const view = { ...home }, target = { ...home };
const clamp = THREE.MathUtils.clamp;
let fit, lift, drifting = true, needsRender = true;

async function loadMaps() {
  const loader = new THREE.TextureLoader();
  await Promise.all(Object.entries({ paint, surface, lights, mist, normals }).map(async ([key, url]) => {
    const texture = await loader.loadAsync(url);
    if (key === 'mist') texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    uniforms[key] = { value: texture };
  }));
}

function makeScene() {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    vertexShader: `varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`,
    fragmentShader: backdrop,
  }));
  sky.frustumCulled = false;
  scene.add(sky, model);

  // The main view projects one world unit per source pixel. The second atlas
  // panel extends the alley behind both buildings for off-axis views.
  const relief = new THREE.ShaderMaterial({
    uniforms, transparent: true, side: THREE.DoubleSide, forceSinglePass: true,
    depthFunc: THREE.AlwaysDepth,
    vertexShader: `
      uniform sampler2D surface;
      varying vec2 vUv, pixel;
      void main() {
        vUv = uv;
        pixel = vec2(position.x + 512., 396. - position.y);
        float z = (texture2D(surface, uv).r * 255. - 161.) * 2.38;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, z, 1.);
      }`,
    fragmentShader: canal,
  });
  for (const rear of [true, false]) {
    const width = rear ? 512 : 1024;
    const geo = new THREE.PlaneGeometry(width, 768, width / 4, 192);
    geo.translate(rear ? 32 : 0, 12, 0);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; ++i) {
      uv.setX(i, (uv.getX(i) * width + (rear ? 1024 : 0)) / 1536);
    }
    const layer = new THREE.Mesh(geo, relief);
    layer.renderOrder = rear ? 1 : 2;
    model.add(layer);
  }

  const dust = new THREE.BufferGeometry();
  const points = Array.from({ length: 145 }, () => [
    (Math.random() - .5) * 1740, (Math.random() - .5) * 760, Math.random() * 650 - 315,
  ]);
  dust.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  const motes = new THREE.Points(dust, new THREE.ShaderMaterial({
    uniforms, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `
      uniform float time, scale, dusk, night;
      varying float glow;
      void main() {
        vec3 pos = position;
        float phase = time * .56 + pos.x;
        pos.xy += vec2(17. * sin(phase * .44), 25. * cos(phase * .59));
        glow = (.52 + .42 * sin(phase)) * (.81 + .39 * (dusk + night));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.);
        gl_PointSize = (6. + 5. * sin(pos.z)) * scale * ${Math.min(devicePixelRatio, 2).toFixed(2)};
      }`,
    fragmentShader: `
      varying float glow;
      void main() {
        float d = length(gl_PointCoord - .5);
        gl_FragColor = vec4(1., .73, .36, glow * (exp(-90.*d*d) + .24*exp(-15.*d*d)));
      }`,
  }));
  motes.renderOrder = 3;
  model.add(motes);
}

function orbit(dx, dy) {
  drifting = false;
  target.yaw = clamp(target.yaw + dx * .00125, -.195, .195);
  target.pitch = clamp(target.pitch + dy * .001, -.105, .105);
}

function zoom(factor, x = innerWidth / 2, y = innerHeight / 2) {
  const old = target.zoom;
  target.zoom = clamp(old * factor, .72, 2.5);
  const limit = Math.max(0, target.zoom - 1) * fit;
  const offset = (prev, cursor, size) =>
    clamp(cursor + (prev - cursor) * target.zoom / old, -size * limit, size * limit);
  target.x = offset(target.x, x - innerWidth / 2, 418);
  target.y = offset(target.y, innerHeight / 2 - lift - y, 310);
}

function reset() {
  Object.assign(target, home);
  drifting = false;
  needsRender = true;
}

function controls() {
  const pointers = new Map();
  const distance = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  };
  canvas.onlostpointercapture = e => pointers.delete(e.pointerId);
  canvas.onpointermove = e => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const span = pointers.size === 2 && distance();
    pointers.set(e.pointerId, e);
    if (span) {
      const [a, b] = pointers.values();
      zoom(distance() / span, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
    } else if (pointers.size === 1) {
      orbit(e.clientX - prev.clientX, e.clientY - prev.clientY);
    }
  };
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * (e.deltaMode ? .03 : .0015)), e.clientX, e.clientY);
  }, { passive: false });
  document.querySelector('#reset').onclick = reset;
  canvas.ondblclick = reset;
  window.onkeydown = e => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    switch (e.key) {
      case 'ArrowLeft': orbit(-24, 0); break;
      case 'ArrowRight': orbit(24, 0); break;
      case 'ArrowUp': orbit(0, -20); break;
      case 'ArrowDown': orbit(0, 20); break;
      case '=': case '+': zoom(1.15); break;
      case '-': zoom(1/1.15); break;
      case 'Home': reset(); break;
      default: return;
    }
    e.preventDefault();
  };
}

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  await loadMaps();
  makeScene();
  controls();
  const state = environmentControls();
  window.onresize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    uniforms.resolution.value.set(innerWidth, innerHeight);
    camera.left = -innerWidth / 2;
    camera.right = innerWidth / 2;
    camera.top = innerHeight / 2;
    camera.bottom = -innerHeight / 2;
    camera.updateProjectionMatrix();
    const top = .058 * innerHeight;
    const bottom = document.querySelector('.modes').getBoundingClientRect().top - .043 * innerHeight;
    fit = Math.min(Math.max(1, bottom - top) / 624, innerWidth / 890);
    lift = (innerHeight - bottom - top) / 2;
    needsRender = true;
  };
  window.onresize();
  let last = performance.now();
  renderer.setAnimationLoop(now => {
    const { paused, reduced, mode } = state;
    const dt = clamp((now - last) / 1000, 0, .08);
    last = now;
    if (paused && !needsRender &&
        Object.keys(view).every(k => Math.abs(view[k] - target[k]) < .00001) &&
        Math.abs(uniforms.dusk.value - Number(mode === 1)) < .0001 &&
        Math.abs(uniforms.night.value - Number(mode === 2)) < .0001) return;
    needsRender = false;
    if (!paused) uniforms.time.value += dt;
    const t = uniforms.time.value;
    const smooth = 1 - Math.exp(-dt * 12);
    for (const k in view) view[k] += (target[k] - view[k]) * smooth;
    for (const [key, id] of [['dusk', 1], ['night', 2]]) {
      const u = uniforms[key];
      u.value += (Number(mode === id) - u.value) * (reduced ? 1 : 1 - Math.exp(-dt * 4));
    }
    const scale = uniforms.scale.value = fit * view.zoom;
    model.scale.setScalar(scale);
    model.rotation.set(view.pitch + (drifting ? .01 * Math.sin(t * .34) : 0),
                       view.yaw + (drifting ? .024 * Math.sin(t * .28) : 0), 0);
    model.position.set(view.x, view.y + lift, 0);
    uniforms.center.value.set(model.position.x, model.position.y);
    renderer.render(scene, camera);
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
  });
}

start().catch(error => {
  console.error(error);
  document.querySelector('#error').hidden = false;
});
